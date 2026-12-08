import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync,copyFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {SQLiteStore,PostgresStore} from '../src/persistence/store.js';
import {IntegrityStore,type Boundary} from '../src/persistence/integrity.js';
import {digest} from '../src/genesis/model.js';
test('rollback SQL, sustitución y ausencia de referencia independiente fallan cerrados',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-integrity-')),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'references'),digest('test-context'));
 try{
  await store.transact('ledger',()=>({state:{budget:40,revoked:false},result:undefined}));const old=await raw.read('ledger');
  await store.transact('ledger',()=>({state:{budget:0,revoked:true},result:undefined}));
  await raw.transact('ledger',()=>({state:old!.state,result:undefined}));await assert.rejects(store.read('ledger'),/Rollback/);
  const reference=readdirSync(join(dir,'references')).find(f=>f.endsWith('.json'))!;rmSync(join(dir,'references',reference));await assert.rejects(store.read('ledger'),/ausente/);
 }finally{await raw.close();rmSync(dir,{recursive:true,force:true});}
});
test('fronteras preparado/SQL/referencia se recuperan sin duplicar la mutación',async()=>{
 for(const boundary of ['prepared','database-committed','reference-committed'] as Boundary[]){
  const dir=mkdtempSync(join(tmpdir(),'chx-boundary-')),raw=new SQLiteStore(join(dir,'state.sqlite'));let inject=false;
  const store=new IntegrityStore(raw,join(dir,'references'),digest(boundary),at=>{if(inject&&at===boundary)throw new Error('fault boundary');});
  try{
   await store.transact('ledger',()=>({state:{count:0},result:undefined}));inject=true;
   await assert.rejects(store.transact('ledger',()=>({state:{count:1},result:undefined})));inject=false;
   const reopened=new IntegrityStore(raw,join(dir,'references'),digest(boundary));assert.equal((await reopened.read<{count:number}>('ledger'))!.state.count,boundary==='prepared'?0:1);
   assert.equal((await reopened.reference('ledger')).revision,boundary==='prepared'?1:2);
  }finally{await raw.close();rmSync(dir,{recursive:true,force:true});}
 }
});
test('copiar una base antigua no revierte el mínimo externo ni revive revocaciones',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-old-db-')),db=join(dir,'data.sqlite');let raw=new SQLiteStore(db);const context=digest('old-copy'),ref=join(dir,'references');let store=new IntegrityStore(raw,ref,context);
 try{
  await store.transact('ledger',()=>({state:{revoked:false},result:undefined}));await raw.close();copyFileSync(db,join(dir,'old.sqlite'));raw=new SQLiteStore(db);store=new IntegrityStore(raw,ref,context);
  await store.transact('ledger',()=>({state:{revoked:true},result:undefined}));await raw.close();
  const source=new DatabaseSync(join(dir,'old.sqlite'));source.close();copyFileSync(join(dir,'old.sqlite'),db);raw=new SQLiteStore(db);store=new IntegrityStore(raw,ref,context);await assert.rejects(store.read('ledger'),/Rollback/);
 }finally{await raw.close();rmSync(dir,{recursive:true,force:true});}
});
test('referencia alterada no se adopta automáticamente',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-pin-')),raw=new SQLiteStore(join(dir,'data.sqlite')),ref=join(dir,'references'),store=new IntegrityStore(raw,ref,digest('pin'));
 try{await store.transact('ledger',()=>({state:{units:1},result:undefined}));writeFileSync(join(ref,readdirSync(ref)[0]!),'{}');await assert.rejects(store.read('ledger'),/alterada/);}finally{await raw.close();rmSync(dir,{recursive:true,force:true});}
});

test('snapshot incompleto por eliminación SQL rechaza un documento aún anclado',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-snapshot-delete-')),db=join(dir,'data.sqlite'),raw=new SQLiteStore(db),store=new IntegrityStore(raw,join(dir,'references'),digest('deleted-row'));
 try{await store.transact('ledger',()=>({state:{revoked:true},result:undefined}));const sql=new DatabaseSync(db);try{sql.exec("DELETE FROM documents WHERE id='ledger'");}finally{sql.close();}await assert.rejects(raw.snapshotDocuments(rows=>store.checkSnapshotRows(rows)),/Rollback/);}finally{await raw.close();rmSync(dir,{recursive:true,force:true});}
});
test('PostgreSQL usa la misma protección y bloqueo por documento',{skip:!process.env['CHX_TEST_PG_URL']},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-pin-pg-')),raw=await PostgresStore.open(process.env['CHX_TEST_PG_URL']!),id='ledger-'+Date.now(),store=new IntegrityStore(raw,dir,digest(id));
 try{await store.transact(id,()=>({state:{units:0},result:undefined}));await Promise.all([store.transact<{units:number},void>(id,r=>({state:{units:r!.state.units+1},result:undefined})),store.transact<{units:number},void>(id,r=>({state:{units:r!.state.units+1},result:undefined}))]);assert.equal((await store.read<{units:number}>(id))!.state.units,2);}finally{await raw.close();rmSync(dir,{recursive:true,force:true});}
});
