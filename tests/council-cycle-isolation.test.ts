import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {Council,observeAuthorized,sourceHash,type CouncilPolicy} from '../src/council/engine.js';
import {PURPOSES,CRITERIA,executionPlan,type Cycle} from '../src/council/model.js';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {ConsoleService} from '../src/console/service.js';
import {ConsoleOperation} from '../src/console/operation.js';
function key(){const k=generateKeyPairSync('ed25519');return{pem:k.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T):Signed<T>=>({payload,signature:sign(null,Buffer.from(canonical(payload)),k.privateKey).toString('base64')})};}
async function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'chx-cycle-isolation-')),root=key(),human=key(),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'reference'),fingerprint(root.pem));let now=Date.now();
 const council=new Council(store,'console-council',root.pem,()=>now),policy:CouncilPolicy={kind:'council-policy',id:'console-council',authority:human.pem,constitutionHash:sourceHash('.','CONSTITUTION.md'),purposesHash:digest(PURPOSES),criteriaHash:digest(CRITERIA),expiresAt:now+600000,maxCycles:8,maxTokens:0};await council.initialize(root.signed(policy),root.signed);
 const observations=await observeAuthorized('.');for(const o of observations)o.source.observedAt=now;
 const observe=(id:string,strategy:Cycle['strategy'])=>council.observe(human.signed({kind:'observe',id,strategy,observations:observations.map(o=>({...o,source:{...o.source,observedAt:now}})),at:now,learnedKeys:[],nonce:randomUUID()}),root.signed);
 const authorize=(c:Cycle)=>{const p=c.proposals[0]!;return council.authorize(human.signed({kind:'authorize',cycleId:c.id,proposalId:p.id,queueId:'test-queue',planHash:digest(executionPlan(c.id,p)),observationHash:p.observationHash,expiresAt:c.expiresAt-1,nonce:randomUUID()}),root.signed);};
 return{council,store,root,human,observe,authorize,advance:(ms:number)=>{now+=ms;},close:async()=>{await store.close();rmSync(dir,{recursive:true,force:true});}};
}
test('misma iniciativa en Consejo y referencia no hereda autorización ni plan del otro ciclo',async()=>{
 const f=await fixture();try{
  const first=await f.observe('ALBEDRIO-ISOLATION-COUNCIL','council'),second=await f.observe('ALBEDRIO-ISOLATION-REFERENCE','conventional');assert.equal(first.proposals[0]!.id,second.proposals[0]!.id);
  const plan1=executionPlan(first.id,first.proposals[0]!),plan2=executionPlan(second.id,second.proposals[0]!);assert.notEqual(plan1.missionId,plan2.missionId);
  const link1=await f.authorize(first),before=await f.council.snapshot();assert.equal(before.payload.grants[second.id],undefined);
  await assert.rejects(f.council.assertExecution({...link1,cycleId:second.id},plan2,'.','test-queue'));await assert.rejects(f.council.assertExecution(link1,plan2,'.','test-queue'));
  const old=before.payload.grants[first.id]!;await assert.rejects(f.council.authorize({...old,payload:{...old.payload,cycleId:second.id}},f.root.signed));assert.deepEqual(await f.council.snapshot(),before);
  const link2=await f.authorize(second);assert.notEqual(link1.authorizationHash,link2.authorizationHash);await f.council.assertExecution(link2,plan2,'.','test-queue');await assert.rejects(f.council.assertExecution({...link2,authorizationHash:link1.authorizationHash},plan2,'.','test-queue'));
 }finally{await f.close();}
});
test('deduplicación vigente y reevaluación tras caducidad conservan la frontera de autorización',async()=>{
 const f=await fixture();try{
  const first=await f.observe('ALBEDRIO-ISOLATION-FIRST','council'),link=await f.authorize(first);assert.equal((await f.observe('ALBEDRIO-ISOLATION-ACTIVE','council')).proposals.length,0);
  f.advance(CRITERIA.ttlMs+1);const next=await f.observe('ALBEDRIO-ISOLATION-EXPIRED','council');assert.equal(next.proposals[0]!.id,first.proposals[0]!.id);
  await assert.rejects(f.council.assertExecution(link,executionPlan(first.id,first.proposals[0]!),'.','test-queue'));await assert.rejects(f.council.assertExecution({...link,cycleId:next.id},executionPlan(next.id,next.proposals[0]!),'.','test-queue'));
  assert.equal((await f.council.snapshot()).payload.grants[next.id],undefined);const fresh=await f.authorize(next);await f.council.assertExecution(fresh,executionPlan(next.id,next.proposals[0]!),'.','test-queue');
 }finally{await f.close();}
});
test('consola: repetir autorización no duplica job; otro ciclo con link reciclado queda sin grant y no se reclama',async()=>{
 mkdirSync('var',{recursive:true});const dir=mkdtempSync(join(resolve('var'),'cycle-console-')),service=new ConsoleService(dir);
 try{
  const phrase='isolated-cycle-regression-passphrase';await service.setup(phrase);const keys=service.unlock(phrase),act=(input:Record<string,unknown>)=>service.action(input,keys);await act({kind:'council-open'});
  await act({kind:'council-observe',id:'ALBEDRIO-CYCLE-ONE',scenario:'real',strategy:'council'});await act({kind:'council-observe',id:'ALBEDRIO-CYCLE-TWO',scenario:'real',strategy:'conventional'});
  const initial=await service.state(false),[one,two]=initial.council!.cycles;assert.equal(Object.keys(initial.operation.queue!.jobs).length,0);assert.equal(one!.cycle.proposals[0]!.id,two!.cycle.proposals[0]!.id);
  await act({kind:'council-authorize',id:one!.cycle.id,proposalId:one!.cycle.proposals[0]!.id});await act({kind:'council-authorize',id:one!.cycle.id,proposalId:one!.cycle.proposals[0]!.id});const after=await service.state(false);assert.equal(Object.keys(after.operation.queue!.jobs).length,1);assert.equal(after.council!.cycles[1]!.authorization,null);
  const engine=new Council(service.store,'console-council',keys.root.publicKey),proof=await engine.snapshot(),grant=proof.payload.grants[one!.cycle.id]!,plan2=executionPlan(two!.cycle.id,two!.cycle.proposals[0]!);
  const operation=new ConsoleOperation(service.store,dir,keys.root.publicKey),forged={ledgerId:'console-council',cycleId:two!.cycle.id,proposalId:two!.cycle.proposals[0]!.id,authorizationHash:digest(grant)};
  await operation.proposeCollective(keys,plan2,forged);await assert.rejects(operation.authorize(keys,plan2.missionId));const q=(await operation.current())!,worker=key();await q.register(keys.human.signed({kind:'register-worker',workerId:'isolation-worker',agentId:'CHX-05',publicKey:worker.pem,nonce:randomUUID()}));
  const claim=()=>q.claim(worker.signed({kind:'claim',workerId:'isolation-worker',jobId:'',fence:0,nonce:randomUUID()}));assert.equal((await claim())?.spec.id,executionPlan(one!.cycle.id,one!.cycle.proposals[0]!).missionId);assert.equal(await claim(),null);
  const state=await q.snapshot();assert.equal(state.jobs[plan2.missionId]!.grant,null);assert.equal(state.jobs[plan2.missionId]!.attempts,0);assert.equal(state.jobs[plan2.missionId]!.result,null);
 }finally{await service.close();rmSync(dir,{recursive:true,force:true});}
});
