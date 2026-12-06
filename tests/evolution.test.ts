import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonical, digest } from '../src/genesis/model.js';
import { SQLiteStore, PostgresStore, type DocumentStore } from '../src/persistence/store.js';
import { Evolution, priority, type Mandate, type Proposal, type Evaluation, type Ledger } from '../src/evolution/engine.js';
import { Memory, contentHash, type Lease, type Proposal as MemoryProposal } from '../src/memory/engine.js';
function signer(){const p=generateKeyPairSync('ed25519');return{key:p.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')})};}
async function fixture(store:DocumentStore,id='evolution'){
 const human=signer(),proposer=signer(),reviewer=signer();const engine=new Evolution(store,id,human.key);
 const mandate:Mandate={kind:'evolution-mandate',id:'EVOLUCION-0001',storeId:id,baseSha:'b'.repeat(40),proposerId:'CHX-12',proposerKey:proposer.key,reviewerId:'CHX-10',reviewerKey:reviewer.key,allowedFiles:['src/memory/engine.ts','tests/fixtures/evolution-regression.json'],maxExperiments:2,maxTokens:3000,expiresAt:Date.now()+600000,nonce:'authorize'};
 await engine.initialize(human.signed(mandate));
 const proposal:Proposal={kind:'improvement',id:'alias-query',missionId:mandate.id,baseSha:mandate.baseSha,patchHash:digest('patch'),files:['src/memory/engine.ts'],deficiency:'query-alias-miss',impact:4,risk:2,effort:1,nonce:'propose'};
 const evaluation:Evaluation={kind:'evaluation',candidateId:proposal.id,attempt:1,baseSha:mandate.baseSha,patchHash:proposal.patchHash,files:proposal.files,before:{correct:3,total:6,errors:0,latencyMs:3,tokens:0},after:{correct:6,total:6,errors:0,latencyMs:4,tokens:0},regressions:[],suitePassed:true,restored:true,worktreeClean:true,nonce:'evaluate'};
 return{engine,human,proposer,reviewer,mandate,proposal,evaluation};
}
async function local(){const folder=mkdtempSync(join(tmpdir(),'chx-evolution-')),store=new SQLiteStore(join(folder,'state.sqlite'));return{...await fixture(store),store,cleanup:async()=>{await store.close();rmSync(folder,{recursive:true,force:true});}};}
test('evolución prioriza y exige autorización humana antes del experimento y de incorporación',async()=>{
 const f=await local();try{
  assert.ok(priority({impact:4,risk:2,effort:1})>priority({impact:1,risk:5,effort:5}));
  await f.engine.propose(f.proposer.signed(f.proposal));
  await assert.rejects(f.engine.start(f.proposal.id));
  await assert.rejects(f.engine.control(f.proposer.signed({kind:'approve-experiment',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'self'})));
  await f.engine.control(f.human.signed({kind:'approve-experiment',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'approve'}));
  assert.equal(await f.engine.start(f.proposal.id),1);await assert.rejects(f.engine.start(f.proposal.id));
  await assert.rejects(f.engine.evaluate(f.proposer.signed(f.evaluation)));
  await f.engine.evaluate(f.reviewer.signed(f.evaluation));const c=(await f.engine.snapshot()).candidates[f.proposal.id]!;assert.equal(c.status,'recommended');assert.equal(c.incorporation,null);
  await assert.rejects(f.engine.control(f.reviewer.signed({kind:'approve-incorporation',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'self-incorporate'})));
  await f.engine.control(f.human.signed({kind:'approve-incorporation',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'human-incorporate'}));assert.ok((await f.engine.snapshot()).candidates[f.proposal.id]!.incorporation);
 }finally{await f.cleanup();}
});
test('regresión, restauración incompleta y replay rechazan candidatos',async()=>{
 for(const change of [{after:{correct:2,total:6,errors:0,latencyMs:1,tokens:0},regressions:['EN-01']},{restored:false},{suitePassed:false}]){
  const f=await local();try{
   await f.engine.propose(f.proposer.signed(f.proposal));await f.engine.control(f.human.signed({kind:'approve-experiment',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'approve'}));await f.engine.start(f.proposal.id);
   await f.engine.evaluate(f.reviewer.signed({...f.evaluation,...change}));assert.equal((await f.engine.snapshot()).candidates[f.proposal.id]!.status,'rejected');
   await assert.rejects(f.engine.evaluate(f.reviewer.signed(f.evaluation)));await assert.rejects(f.engine.control(f.human.signed({kind:'approve-incorporation',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'incorporate'})));
  }finally{await f.cleanup();}
 }
});
test('alcance, presupuesto, suspensión y recuperación conservan límites sin reintentos',async()=>{
 const f=await local();try{
  await assert.rejects(f.engine.propose(f.proposer.signed({...f.proposal,files:['CONSTITUTION.md']})));
  await f.engine.propose(f.proposer.signed(f.proposal));await f.engine.control(f.human.signed({kind:'approve-experiment',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'approve'}));await f.engine.start(f.proposal.id);
  await assert.rejects(f.engine.evaluate(f.reviewer.signed({...f.evaluation,patchHash:digest('other')})));
  await assert.rejects(f.engine.evaluate(f.reviewer.signed({...f.evaluation,after:{...f.evaluation.after,tokens:3001}})));
  const resumed=new Evolution(f.store,'evolution',f.human.key);await resumed.control(f.human.signed({kind:'recover',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'recover'}));
  assert.equal((await resumed.snapshot()).candidates[f.proposal.id]!.status,'rejected');await assert.rejects(resumed.start(f.proposal.id));
  await resumed.control(f.human.signed({kind:'suspend',candidateId:'all',patchHash:'',nonce:'suspend'}));await assert.rejects(resumed.propose(f.proposer.signed({...f.proposal,id:'other',nonce:'other'})));
 }finally{await f.cleanup();}
});
test('corrupción de ledger y autoridad equivocada bloquean recuperación',async()=>{
 const f=await local();try{
  await assert.rejects(new Evolution(f.store,'evolution',f.reviewer.key).snapshot());
  await f.store.transact<Ledger,void>('evolution',r=>{r!.state.suspended=true;return{state:r!.state,result:undefined};});await assert.rejects(f.engine.snapshot());
 }finally{await f.cleanup();}
});
test('presupuesto global de intentos persiste y un tercer candidato no puede ejecutarse',async()=>{
 const f=await local();try{
  for(let i=1;i<=3;i++){
   const id='candidate-'+i;await f.engine.propose(f.proposer.signed({...f.proposal,id,nonce:'proposal-'+i}));await f.engine.control(f.human.signed({kind:'approve-experiment',candidateId:id,patchHash:f.proposal.patchHash,nonce:'approve-'+i}));
   if(i===3)await assert.rejects(f.engine.start(id));else{await f.engine.start(id);await f.engine.evaluate(f.reviewer.signed({...f.evaluation,candidateId:id,attempt:i,nonce:'evaluation-'+i}));}
  }
  assert.equal((await f.engine.snapshot()).attempts,2);
 }finally{await f.cleanup();}
});
test('recuperación restrictiva sigue permitida tras caducidad y suspensión humana',async t=>{
 const f=await local();try{
  await f.engine.propose(f.proposer.signed(f.proposal));await f.engine.control(f.human.signed({kind:'approve-experiment',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'approve'}));await f.engine.start(f.proposal.id);
  const clock=t.mock.method(Date,'now',()=>f.mandate.expiresAt+1);
  await f.engine.control(f.human.signed({kind:'recover',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'late-recovery'}));assert.equal((await f.engine.snapshot()).candidates[f.proposal.id]!.status,'rejected');
  await assert.rejects(f.engine.start(f.proposal.id));clock.mock.restore();
 }finally{await f.cleanup();}
});
test('suspensión humana local prevalece aunque falle la escritura de auditoría',async()=>{
 const f=await local();let fail=true;try{
  const wrapped:DocumentStore={read:id=>f.store.read(id),transact:async(id,change)=>{if(fail)throw new Error('disco no disponible');return f.store.transact(id,change);},close:async()=>{}};
  const stopped=new Evolution(wrapped,'evolution',f.human.key);await assert.rejects(stopped.control(f.human.signed({kind:'suspend',candidateId:'all',patchHash:'',nonce:'stop'})));fail=false;
  await assert.rejects(stopped.propose(f.proposer.signed(f.proposal)));
 }finally{await f.cleanup();}
});
test('aprendizaje requiere validación humana y referencia a memoria verificada de la evaluación',async()=>{
 const f=await local();try{
  await f.engine.propose(f.proposer.signed(f.proposal));await f.engine.control(f.human.signed({kind:'approve-experiment',candidateId:f.proposal.id,patchHash:f.proposal.patchHash,nonce:'approve'}));await f.engine.start(f.proposal.id);await f.engine.evaluate(f.reviewer.signed(f.evaluation));
  const memory=new Memory(f.store,'learning-memory',f.human.key);await memory.initialize();const lease=f.human.signed<Lease>({kind:'memory-lease',storeId:'learning-memory',agentId:'CHX-12',publicKey:f.proposer.key,missionId:'EVOLUCION-0001',scopes:['individual'],expiresAt:Date.now()+600000,nonce:'lease'});await memory.grant(lease);
  await memory.propose(f.proposer.signed<MemoryProposal>({kind:'propose',leaseHash:digest(lease),nonce:'fact',id:'learning-context',expectedVersion:0,scope:'individual',readers:['CHX-12'],fact:{subject:'storage server',state:'offline',impact:'blocked'},source:{id:'EVOLUCION-0001',digest:digest(f.reviewer.signed(f.evaluation))},expiresAt:Date.now()+300000}));
  const r=(await memory.snapshot()).records[0]!;const learning={kind:'validated-learning' as const,candidateId:f.proposal.id,evaluationHash:digest(f.reviewer.signed(f.evaluation)),conclusion:'query-alias-recommended' as const,memoryRef:{id:r.id,version:r.version,contentHash:contentHash(r)},nonce:'learn'};
  await assert.rejects(f.engine.learn(f.human.signed(learning),memory));
  await memory.admin(f.human.signed({kind:'admit',id:r.id,version:r.version,contentHash:contentHash(r),confidence:'verified',nonce:'admit'}));
  await assert.rejects(f.engine.learn(f.proposer.signed(learning),memory));await f.engine.learn(f.human.signed(learning),memory);assert.ok((await f.engine.snapshot()).candidates[f.proposal.id]!.learning);
 }finally{await f.cleanup();}
});
test('evolución conserva contrato PostgreSQL local', {skip:!process.env['CHX_TEST_PG_URL']},async()=>{
 const store=await PostgresStore.open(process.env['CHX_TEST_PG_URL']!);try{const f=await fixture(store,'evolution-'+crypto.randomUUID());await f.engine.propose(f.proposer.signed(f.proposal));assert.equal(Object.keys((await f.engine.snapshot()).candidates).length,1);}finally{await store.close();}
});
