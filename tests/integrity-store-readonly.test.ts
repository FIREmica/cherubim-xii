import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest } from '../src/genesis/model.js';
import { IntegrityStore, inspectIntegrityDocument } from '../src/persistence/integrity.js';
import { SQLiteStore } from '../src/persistence/store.js';
import { observeOperationDocument } from '../src/observability/operation-adapter.js';

const hashFile=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const temp=()=>mkdtempSync(join(tmpdir(),'chx012-integrity-readonly-'));
function bodyFor(context:string,id:string,committed:unknown,prepared:unknown=null){const body={schema:1,context,documentId:id,committed,prepared};return{...body,checksum:digest(body)};}
async function fixture(){
 const directory=temp(),database=join(directory,'store.sqlite'),references=join(directory,'refs'),id='readonly-ledger',context=digest('readonly-context'),base=new SQLiteStore(database),store=new IntegrityStore(base,references,context);
 await store.transact(id,()=>({state:{count:7},result:undefined}));
 return{directory,database,references,id,context,base,store,reference:join(references,digest(id)+'.json')};
}
function refHashes(directory:string){return Object.fromEntries(readdirSync(directory).sort().map(name=>[name,hashFile(join(directory,name))]));}

test('inspection matches an anchored row without changing SQLite or reference bytes or invoking recovery/writes',async()=>{
 const f=await fixture();try{
  const before=await f.base.read<{count:number}>(f.id),dbHash=hashFile(f.database),refs=refHashes(f.references),writes={recover:0,reference:0,transact:0};
  const internals=f.store as unknown as {recover:()=>never;writeReference:()=>never};
  internals.recover=()=>{writes.recover++;throw Error('recover called');};internals.writeReference=()=>{writes.reference++;throw Error('writeReference called');};
  const original=f.base.transact.bind(f.base);f.base.transact=(async(...args:Parameters<typeof f.base.transact>)=>{writes.transact++;return original(...args);}) as typeof f.base.transact;
  const result=await f.store.inspectReadonly<{count:number}>(f.id),after=await f.base.read<{count:number}>(f.id);
  assert.deepEqual(result,{status:'consistent',trustBoundary:'structural-only',integrity:'unverified',revision:before!.revision,state:before!.state,stateHash:digest(before!.state),reference:{context:f.context,documentId:f.id,revision:before!.revision,stateHash:digest(before!.state)}});
  assert.deepEqual(after,before);assert.equal(hashFile(f.database),dbHash);assert.deepEqual(refHashes(f.references),refs);assert.deepEqual(writes,{recover:0,reference:0,transact:0});
 }finally{await f.store.close();rmSync(f.directory,{recursive:true,force:true});}
});

test('prepared reference returns indeterminate and is byte-for-byte preserved',async()=>{
 const f=await fixture();try{
  const row=await f.base.read<{count:number}>(f.id),before={context:f.context,documentId:f.id,revision:row!.revision,stateHash:digest(row!.state)},after={context:f.context,documentId:f.id,revision:row!.revision+1,stateHash:digest({count:8})};
  writeFileSync(f.reference,JSON.stringify(bodyFor(f.context,f.id,before,{before,after}))+'\n');
  const referenceHash=hashFile(f.reference),databaseHash=hashFile(f.database),result=await f.store.inspectReadonly(f.id);
  assert.equal(result.status,'indeterminate');if(result.status==='indeterminate')assert.equal(result.reason,'prepared-transaction');
  assert.equal(hashFile(f.reference),referenceHash);assert.equal(hashFile(f.database),databaseHash);assert.deepEqual(await f.base.read(f.id),row);
 }finally{await f.store.close();rmSync(f.directory,{recursive:true,force:true});}
});

test('missing reference, bad checksum, invalid schema, wrong context and wrong identifier remain unknown',async()=>{
 for(const mode of ['missing','checksum','schema','context','identifier'] as const){
  const f=await fixture();try{
   const original=JSON.parse(readFileSync(f.reference,'utf8')) as Record<string,unknown>;
   if(mode==='missing')rmSync(f.reference);
   else if(mode==='checksum'){original.checksum='0'.repeat(64);writeFileSync(f.reference,JSON.stringify(original)+'\n');}
   else if(mode==='schema'){const altered={schema:2,context:f.context,documentId:f.id,committed:original.committed,prepared:null};writeFileSync(f.reference,JSON.stringify({...altered,checksum:digest(altered)})+'\n');}
   else if(mode==='context'){const body={schema:1,context:'f'.repeat(64),documentId:f.id,committed:original.committed,prepared:null};writeFileSync(f.reference,JSON.stringify({...body,checksum:digest(body)})+'\n');}
   else{const body={schema:1,context:f.context,documentId:'other-id',committed:original.committed,prepared:null};writeFileSync(f.reference,JSON.stringify({...body,checksum:digest(body)})+'\n');}
   const result=await f.store.inspectReadonly(f.id);assert.equal(result.status,'unknown');
   if(result.status==='unknown')assert.equal(result.reason,mode==='missing'?'missing-reference':'invalid-reference');
  }finally{await f.store.close();rmSync(f.directory,{recursive:true,force:true});}
 }
});

test('revision mismatch and state-hash mismatch do not pass inspection',async()=>{
 for(const mode of ['revision','state'] as const){
  const f=await fixture();try{
   const db=new DatabaseSync(f.database);try{if(mode==='revision')db.prepare('UPDATE documents SET revision=revision+1 WHERE id=?').run(f.id);else db.prepare('UPDATE documents SET body=? WHERE id=?').run(JSON.stringify({count:99}),f.id);}finally{db.close();}
   const result=await f.store.inspectReadonly(f.id);assert.equal(result.status,'unknown');if(result.status==='unknown')assert.equal(result.reason,'reference-mismatch');
  }finally{await f.store.close();rmSync(f.directory,{recursive:true,force:true});}
 }
});

test('reference symlink is rejected without following it',async t=>{
 const f=await fixture();let linked:IntegrityStore|undefined;try{
  const other=join(f.references,'other.json');writeFileSync(other,readFileSync(f.reference));rmSync(f.reference);
  try{symlinkSync(other,f.reference,'file');}catch(error){
   const code=(error as NodeJS.ErrnoException).code;
   if(['EPERM','EACCES','ENOTSUP'].includes(code??'')){
    const alias=join(f.directory,'refs-link');
    try{symlinkSync(f.references,alias,'junction');linked=new IntegrityStore(f.base,alias,f.context);}catch(junctionError){const junctionCode=(junctionError as NodeJS.ErrnoException).code;if(['EPERM','EACCES','ENOTSUP'].includes(junctionCode??'')){t.skip('Windows no permite crear enlaces o junctions en este entorno');return;}throw junctionError;}
   }else throw error;
  }
  const before=hashFile(other),result=await (linked??f.store).inspectReadonly(f.id);assert.equal(result.status,'unknown');if(result.status==='unknown')assert.equal(result.reason,'unsafe-reference');assert.equal(hashFile(other),before);
 }finally{await linked?.close();await f.store.close();rmSync(f.directory,{recursive:true,force:true});}
});

test('inspection racing a second IntegrityStore writer is either indeterminate or the exact committed version',async()=>{
 const f=await fixture();let otherBase:SQLiteStore|undefined,other:IntegrityStore|undefined;try{
  otherBase=new SQLiteStore(f.database);other=new IntegrityStore(otherBase,f.references,f.context);
  let entered!:()=>void,release!:()=>void;const inChange=new Promise<void>(resolve=>{entered=resolve;}),gate=new Promise<void>(resolve=>{release=resolve;});
  const writing=other.transact<{count:number},void>(f.id,async row=>{entered();await gate;return{state:{count:row!.state.count+1},result:undefined};});await inChange;
  const inspecting=f.store.inspectReadonly<{count:number}>(f.id);release();await writing;const result=await inspecting;
  assert.ok(result.status==='consistent'?result.revision===2&&result.state.count===8:result.status==='indeterminate');
 }finally{await other?.close();await f.store.close();rmSync(f.directory,{recursive:true,force:true});}
});

test('closed base, errors, proxy, and fake store never become a healthy result',async()=>{
 const f=await fixture();try{
  await f.base.close();const closed=await f.store.inspectReadonly(f.id);assert.equal(closed.status,'unknown');if(closed.status==='unknown')assert.equal(closed.reason,'read-failed');
  assert.equal((await inspectIntegrityDocument({},f.id)).status,'unknown');
  const proxy=new Proxy(f.store,{get(target,key,receiver){if(key==='inspectReadonly')throw Error('hostile proxy');return Reflect.get(target,key,receiver);}});
  const observed=await observeOperationDocument(proxy,f.id,'snapshot-proxy',1);assert.equal(observed.status,'unknown');
 }finally{await f.store.close().catch(()=>{});rmSync(f.directory,{recursive:true,force:true});}
});
