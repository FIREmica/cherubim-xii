import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonical, digest } from '../src/genesis/model.js';
import { SQLiteStore } from '../src/persistence/store.js';
import { Memory, contentHash, type Lease, type Proposal } from '../src/memory/engine.js';
import { runBenchmark } from '../src/evolution/benchmark.js';
function signer(){const p=generateKeyPairSync('ed25519');return{key:p.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')})};}
test('parche autorizado coincide exactamente y resuelve el oráculo bilingüe sin regresiones',async()=>{
 assert.equal(createHash('sha256').update(readFileSync('docs/candidates/EVOLUCION-0001-alias.patch')).digest('hex'),'e70aad3ed4c30d683ef53af112d893cefce8a40bd56ef5cecb12ef47cd3534ef');
 assert.equal((await runBenchmark([])).metrics.correct,12);
});
test('alias ampliados conservan Unicode, búsquedas parciales, negativos y ACL actuales',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'chx-alias-')),store=new SQLiteStore(join(folder,'state.sqlite'));const human=signer(),agent=signer(),other=signer();const memory=new Memory(store,'alias',human.key);let nonce=0;
 try{
  await memory.initialize();const lease=human.signed<Lease>({kind:'memory-lease',storeId:'alias',agentId:'CHX-11',publicKey:agent.key,missionId:'MANIFESTACION-0001',scopes:['collective'],expiresAt:Date.now()+600000,nonce:'lease'});await memory.grant(lease);
  await memory.propose(agent.signed<Proposal>({kind:'propose',leaseHash:digest(lease),nonce:'put',id:'store',expectedVersion:0,scope:'collective',readers:['CHX-11'],fact:{subject:'storage server',state:'offline',impact:'blocked'},source:{id:'FIX-01',digest:digest('synthetic')},expiresAt:Date.now()+300000}));const r=(await memory.snapshot()).records[0]!;await memory.admin(human.signed({kind:'admit',id:r.id,version:1,contentHash:contentHash(r),confidence:'verified',nonce:'admit'}));
  for(const terms of ['servidor de almacenamiento',' SERVIDOR  DE   ALMACENAMIENTO ','ｓｔｏｒａｇｅ ｓｅｒｖｅｒ','storage','STORAGE SERVER'])assert.equal((await memory.query(agent.signed({kind:'query',leaseHash:digest(lease),nonce:'q-'+(++nonce),terms,limit:3}))).length,1,terms);
  for(const terms of ['servidor web','not storage server','servidor de almacenamiento inexistente','<script>alert(1)</script>',"' OR 1=1 --"] )assert.equal((await memory.query(agent.signed({kind:'query',leaseHash:digest(lease),nonce:'q-'+(++nonce),terms,limit:3}))).length,0,terms);
  const denied=human.signed<Lease>({...lease.payload,agentId:'CHX-03',publicKey:other.key,nonce:'other'});await memory.grant(denied);assert.equal((await memory.query(other.signed({kind:'query',leaseHash:digest(denied),nonce:'denied-query',terms:'servidor de almacenamiento',limit:3}))).length,0);
 }finally{await store.close();rmSync(folder,{recursive:true,force:true});}
});
