import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {Mandatum,command,readMandatumReadonly} from '../src/mandatum/engine.js';
import {observeMandatumAudit} from '../src/observability/mandatum-audit-adapter.js';

function key(){const pair=generateKeyPairSync('ed25519');return{publicKey:pair.publicKey.export({type:'spki',format:'pem'}).toString(),signed<T>(payload:T):Signed<T>{return{payload,signature:sign(null,Buffer.from(canonical(payload)),pair.privateKey).toString('base64')}}};}
async function fixture(){
 const directory=mkdtempSync(join(tmpdir(),'chx012-mandatum-audit-')),root=key(),human=key(),database=join(directory,'mandatum.sqlite'),anchorDir=join(directory,'anchors');
 const base=new SQLiteStore(database),store=new IntegrityStore(base,anchorDir,fingerprint(root.publicKey));
 const engine=new Mandatum(store,root.publicKey,human.publicKey,()=>1_800_000_000_000);
 return{directory,database,anchorDir,root,human,base,store,engine,close:async()=>{await store.close();rmSync(directory,{recursive:true,force:true})}};
}
const hashFile=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const names=['read','transact','transactGuarded','reconcile','view','authorityView','apply','update','load','planEden','prepareEden','refreshEden','authorizeEden','advanceEden'];

test('MANDATUM audit inspection uses the non-mutating integrity capability and preserves signed provenance',async()=>{
 const f=await fixture();try{
  await f.engine.apply(f.human.signed(command('assign','ALL',null,1_800_000_000_000,'assign')),f.root.signed.bind(f.root));
  await f.engine.apply(f.human.signed(command('suspend','CHX-01',1,1_800_000_000_000,'pause')),f.root.signed.bind(f.root));
  const initial=await readMandatumReadonly(f.engine);assert.equal(initial.status,'available');if(initial.status!=='available')return;
  const fileBefore=hashFile(f.database),anchorPath=join(f.anchorDir,digest('console-mandatum')+'.json'),anchorBefore=hashFile(anchorPath),calls:string[]=[];
  const engine=f.engine as unknown as Record<string,(...args:unknown[])=>unknown>,store=f.store as unknown as Record<string,(...args:unknown[])=>unknown>;
  const originals=new Map([...names.map(name=>[engine,name] as const),...['read','transact','transactGuarded','inspect','inspectReadonly','recover','writeReference'].map(name=>[store,name] as const)].map(([target,name])=>[`${target===engine?'engine':'store'}:${name}`,target[name]]));
  for(const name of names)engine[name]=()=>{calls.push(`engine:${name}`);throw Error(`forbidden ${name}`);};
  for(const name of ['read','transact','transactGuarded','inspect','inspectReadonly','recover','writeReference'])store[name]=()=>{calls.push(`store:${name}`);throw Error(`forbidden ${name}`);};
  try{
   const result=await observeMandatumAudit(f.engine,'mandatum-audit-test',1_800_000_000_001);
   assert.equal(result.status,'unknown');assert.equal(result.reason,'unverified-anchor');
   if(result.status!=='unknown'||!('sourceEvents'in result))assert.fail('valid signed ledger must be represented');
   assert.equal(result.report.trustBoundary,'structural-only');assert.equal(result.report.dataQuality,'incomplete');
   assert.equal(result.report.provenance[0]?.kind,'mandatum');assert.equal(result.report.provenance[0]?.integrity,'unverified');
   assert.equal(result.signatureVerification,'valid-under-supplied-keys');
   assert.deepEqual(result.report.events.byCategory['mandate.assigned'],1);assert.deepEqual(result.report.events.byCategory['mandate.suspended'],1);
   assert.deepEqual(result.sourceEvents,initial.proof.payload.commands);
  }finally{
   for(const [key,value]of originals){const [targetName,method]=key.split(':');const target=targetName==='engine'?engine:store;target[method!]=value!;}
  }
  const after=await readMandatumReadonly(f.engine);assert.deepEqual(after,initial);assert.equal(hashFile(f.database),fileBefore);assert.equal(hashFile(anchorPath),anchorBefore);assert.deepEqual(calls,[]);
 }finally{await f.close();}
});

test('prepared integrity reference remains indeterminate and is not reconciled by MANDATUM observation',async()=>{
 const f=await fixture();try{
  await f.engine.apply(f.human.signed(command('assign','ALL',null,1_800_000_000_000,'prepared')),f.root.signed.bind(f.root));
  const anchorPath=join(f.anchorDir,digest('console-mandatum')+'.json');
  const reference=JSON.parse(readFileSync(anchorPath,'utf8')) as {schema:1;context:string;documentId:string;committed:{context:string;documentId:string;revision:number;stateHash:string};prepared:unknown;checksum:string};
  const body={...reference,prepared:{before:reference.committed,after:{context:reference.context,documentId:reference.documentId,revision:reference.committed.revision+1,stateHash:'f'.repeat(64)}}};
  const {checksum:_old,...unsigned}=body;writeFileSync(anchorPath,JSON.stringify({...unsigned,checksum:digest(unsigned)}));
  const dbBefore=hashFile(f.database),anchorBefore=hashFile(anchorPath);
  assert.deepEqual(await observeMandatumAudit(f.engine,'mandatum-prepared',1_800_000_000_001),{status:'indeterminate',reason:'prepared-transaction',report:null});
  assert.equal(hashFile(f.database),dbBefore);assert.equal(hashFile(anchorPath),anchorBefore);
 }finally{await f.close();}
});

test('missing and mismatched mandate documents stay unknown',async()=>{
 const f=await fixture();try{
  assert.deepEqual(await observeMandatumAudit(f.engine,'mandatum-missing',1_800_000_000_001),{status:'unknown',reason:'invalid-source',report:null});
  await f.engine.apply(f.human.signed(command('assign','ALL',null,1_800_000_000_000,'init')),f.root.signed.bind(f.root));
  const db=new DatabaseSync(f.database);try{const row=db.prepare('SELECT revision,body FROM documents WHERE id=?').get('console-mandatum') as {revision:number;body:string};const forged=JSON.parse(row.body) as {payload:Record<string,unknown>;signature:string};forged.payload={...forged.payload,commands:[]};db.prepare('UPDATE documents SET body=? WHERE id=?').run(JSON.stringify(forged),'console-mandatum');}finally{db.close();}
  assert.deepEqual(await observeMandatumAudit(f.engine,'mandatum-mismatch',1_800_000_000_001),{status:'unknown',reason:'invalid-source',report:null});
 }finally{await f.close();}
});

test('closed, proxied and invalid MANDATUM sources fail closed without exceptions',async()=>{
 const f=await fixture();
 assert.deepEqual(await observeMandatumAudit(new Proxy(f.engine,{}),'mandatum-proxy',1_800_000_000_001),{status:'unknown',reason:'unsupported-source',report:null});
 assert.deepEqual(await observeMandatumAudit({view:()=>({healthy:true})},'mandatum-fake',1_800_000_000_001),{status:'unknown',reason:'unsupported-source',report:null});
 await f.store.close();assert.deepEqual(await observeMandatumAudit(f.engine,'mandatum-closed',1_800_000_000_001),{status:'unknown',reason:'invalid-source',report:null});
 rmSync(f.directory,{recursive:true,force:true});
});
