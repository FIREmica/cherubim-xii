import {test} from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {SQLiteStore,PostgresStore,type DocumentStore,type GuardedChange} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {Mandatum,command} from '../src/mandatum/engine.js';
import {bindingFromQueue,grantFor,stageFor,type AuthorityLedger,type StageKind} from '../src/mandatum/authority.js';
import {OperationQueue,type Policy,type QueueState} from '../src/operation/queue.js';
import {MemoryStop} from '../src/operation/stop.js';
import {makeCollectiveSpec,canExecuteSpec,validateSpec,makeSpec,executeSpec,EDEN_VALIDATION_JOB} from '../src/operation/tasks.js';
import {executionPlan} from '../src/council/model.js';
import type {Certificate} from '../src/custody/types.js';

function key(){const p=generateKeyPairSync('ed25519');return{publicKey:p.publicKey.export({type:'spki',format:'pem'}).toString(),signed<T>(payload:T):Signed<T>{return{payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')}}};}
function namespace(base:DocumentStore,prefix:string):DocumentStore{
 return{read:<T>(id:string)=>base.read<T>(prefix+id),transact:<R>(id:string,fn:Parameters<DocumentStore['transact']>[1])=>base.transact(prefix+id,fn) as Promise<R>,inspect:<R>(id:string,fn:Parameters<NonNullable<DocumentStore['inspect']>>[1])=>base.inspect!(prefix+id,fn) as Promise<R>,transactGuarded:<T,G,R>(id:string,guardId:string,fn:GuardedChange<T,G,R>)=>base.transactGuarded!(prefix+id,prefix+guardId,fn),close:()=>base.close()} as DocumentStore;
}
async function fixture(pg=false){
 const dir=mkdtempSync(join(tmpdir(),'chx-authority-')),root=key(),human=key(),worker=key(),foreign=key(),now=Date.now();let clock=now;
 const base=pg?namespace(await PostgresStore.open(process.env['CHX_TEST_PG_URL']!),randomUUID()+'-'):new SQLiteStore(join(dir,'db.sqlite'));
 const store=new IntegrityStore(base,join(dir,'anchors'),fingerprint(root.publicKey)),engine=new Mandatum(store,root.publicKey,human.publicKey,()=>clock);
 const queueId='console-operation-'+randomUUID(),queue=new OperationQueue(store,queueId,root.publicKey,new MemoryStop(),()=>clock);
 const certificate:Certificate={kind:'human-key',id:fingerprint(human.publicKey),role:'human-supervisor',publicKey:human.publicKey,epoch:1,notBefore:now-1000,notAfter:now+120000,globalUnits:12};
 const policy:Policy={kind:'operation-policy',id:'OPERACION-AUTHORITY-TEST',storeId:queueId,repository:process.cwd(),opensAt:now-1,endsAt:now+120000,leaseMs:1000,unitLimit:4,maxJobs:2,maxAttempts:2,maxTokens:0,testMode:true};
 const close=async()=>{await store.close();rmSync(dir,{recursive:true,force:true})};
 try{
  await queue.initialize(root.signed(certificate),human.signed(policy));
  await queue.register(human.signed({kind:'register-worker',workerId:'worker-test',agentId:'CHX-05',publicKey:worker.publicKey,nonce:'register'}));
  const spec=makeSpec(EDEN_VALIDATION_JOB,'synthetic-priority',process.cwd()),candidate=spec.expectedResultHash;await queue.propose(human.signed({kind:'propose-job',spec,nonce:'fixture'}));await queue.authorize(human.signed({kind:'authorize-job',jobId:spec.id,specHash:digest(spec),epoch:1,expiresAt:now+60000,maxAttempts:1,nonce:'fixture-grant'}));
  const claimQueue=async()=>{const claim=await queue.claim(worker.signed({kind:'claim',workerId:'worker-test',jobId:'',fence:0,nonce:randomUUID()}));assert.ok(claim);assert.equal(claim.spec.id,EDEN_VALIDATION_JOB);assert.equal(claim.fence,1);return claim;};
  await engine.apply(human.signed(command('assign','ALL',null,now,'assign')),root.signed.bind(root));
  const draft=await engine.planEden(now);assert.ok(draft.selectedProposalId,'Known deterministic runtime finding missing');
  await engine.prepareEden(human.signed({kind:'eden-prepare',id:'EDEN-0001',mandatesHash:draft.mandatesHash,at:now,nonce:'preview',snapshotHash:digest(draft)}),draft,root.signed.bind(root));
  const binding=bindingFromQueue(await queue.snapshot(),'worker-test',root.publicKey,human.publicKey,now);
  const grant=human.signed(grantFor(draft,binding,now,now+60000,'grant'));
  const ledger=async()=>{const a=await store.read<{authority:AuthorityLedger}>('console-mandatum');assert.ok(a?.state.authority);return a.state.authority;};
  const stage=async(kind:StageKind,n:string,fence=1,candidateHash:string|null=null)=>stageFor(await ledger(),kind,fence,clock,n,candidateHash);
  const send=async(kind:StageKind,n:string,fence=1,candidateHash:string|null=null)=>engine.advanceEden((kind==='publish'||kind==='cancel'?human:worker).signed(await stage(kind,n,fence,candidateHash)));
  const submitted=async()=>{await engine.authorizeEden(grant);await claimQueue();await send('claim','claim');await send('begin','begin');await send('submit','submit',1,candidate);};
  return{dir,root,human,worker,foreign,engine,queue,store,draft,binding,grant,ledger,stage,send,submitted,now,claimQueue,candidate,spec,clock:(n:number)=>{clock=n},close};
 }catch(e){await close();throw e;}
}
test('authority exact plan, signed registered worker, one fence and human publication commitment',async()=>{const f=await fixture();try{
 const {engine:e,human:h,worker:w,foreign,grant,queue,draft}=f;
 await assert.rejects(e.authorizeEden(foreign.signed(grant.payload)));await assert.rejects(e.authorizeEden(h.signed({...grant.payload,maxTokens:1 as 0})));await assert.rejects(e.authorizeEden(h.signed({...grant.payload,planHash:'a'.repeat(64)})));
 assert.equal((await e.authorizeEden(grant)).status,'authorized');await assert.rejects(e.authorizeEden(grant));
 const claim=await f.stage('claim','claim');await assert.rejects(e.advanceEden(w.signed(claim)));await f.claimQueue();await assert.rejects(e.advanceEden(foreign.signed(claim)));await assert.rejects(e.advanceEden(h.signed(claim)));await e.advanceEden(w.signed(claim));await assert.rejects(e.advanceEden(w.signed(claim)));
 await assert.rejects(f.send('begin','bad-fence',2));await f.send('begin','begin');await f.send('submit','submit',1,f.candidate);
 const pending=(await e.authorityView())!;assert.equal(pending.status,'submitted');assert.equal(pending.publishedHash,null);assert.equal(pending.attempts,1);assert.equal(pending.executionEnabled,false);
 const publish=await f.stage('publish','publish',1,f.candidate);await assert.rejects(e.advanceEden(w.signed(publish)));await assert.rejects(e.advanceEden(h.signed({...publish,candidateHash:'b'.repeat(64)})));
 const done=await e.advanceEden(h.signed(publish));assert.equal(done.status,'published');assert.equal(done.publishedHash,f.candidate);await assert.rejects(e.advanceEden(h.signed(publish)));
 // No executable job or report publication exists on the legacy route.
 const plan=executionPlan(draft.council.id,draft.council.proposals.find(p=>p.id===draft.selectedProposalId)!);
 const spec=makeCollectiveSpec(plan,{ledgerId:'console-council',cycleId:draft.council.id,proposalId:draft.selectedProposalId!,authorizationHash:digest(grant)});
 assert.equal(validateSpec(spec),false);assert.equal(canExecuteSpec(spec),false);
 await assert.rejects(queue.propose(h.signed({kind:'propose-job',spec,nonce:'legacy'})));assert.equal(Object.keys((await queue.snapshot()).jobs).length,1);await assert.rejects(queue.complete(w.signed({kind:'complete',workerId:'worker-test',jobId:EDEN_VALIDATION_JOB,fence:1,nonce:'direct-publication',result:executeSpec(f.spec,process.cwd())})));assert.equal((await queue.snapshot()).jobs[EDEN_VALIDATION_JOB]!.result,null);
 }finally{await f.close()}});
test('revocation before publication prevents commitment even after resume or stale fence',async()=>{const f=await fixture();try{await f.submitted();const publish=f.human.signed(await f.stage('publish','publish',1,f.candidate));await f.engine.apply(f.human.signed(command('suspend','CHX-10',1,f.now,'stop')),f.root.signed.bind(f.root));assert.equal((await f.engine.authorityView())!.status,'revoked');await assert.rejects(f.engine.advanceEden(publish));await f.engine.apply(f.human.signed(command('resume','CHX-10',2,f.now,'resume')),f.root.signed.bind(f.root));await assert.rejects(f.engine.advanceEden(publish));assert.equal((await f.engine.authorityView())!.publishedHash,null);}finally{await f.close()}});
test('revocation and publication serialize on the same anchored document (SQLite two connections)',async()=>{const f=await fixture();let other:IntegrityStore|undefined;try{
 await f.submitted();other=new IntegrityStore(new SQLiteStore(join(f.dir,'db.sqlite')),join(f.dir,'anchors'),fingerprint(f.root.publicKey));const e2=new Mandatum(other,f.root.publicKey,f.human.publicKey,()=>f.now);
 const publish=f.human.signed(await f.stage('publish','publish',1,f.candidate)),revoke=f.human.signed(command('revoke','CHX-05',1,f.now,'revoke'));
 const outcomes=await Promise.allSettled([e2.apply(revoke,f.root.signed.bind(f.root)),f.engine.advanceEden(publish)]);assert.equal(outcomes[0]!.status,'fulfilled');
 const view=(await e2.authorityView())!;assert.equal((await e2.view())!.payload.records.find(r=>r.agentId==='CHX-05')!.status,'revoked');
 if(outcomes[1]!.status==='fulfilled'){assert.equal(view.status,'published');assert.equal(view.publishedHash,f.candidate);}else{assert.equal(view.status,'revoked');assert.equal(view.publishedHash,null);}
 assert.deepEqual(await f.engine.authorityView(),view);assert.equal(view.attempts,1);
 }finally{await other?.close();await f.close()}});
test('commitment made before revocation remains historical; no second publication',async()=>{const f=await fixture();try{await f.submitted();await f.send('publish','publish',1,f.candidate);await f.engine.apply(f.human.signed(command('revoke','CHX-01',1,f.now,'revoke')),f.root.signed.bind(f.root));assert.equal((await f.engine.authorityView())!.status,'published');assert.equal((await f.engine.authorityView())!.publishedHash,f.candidate);await assert.rejects(f.send('publish','duplicate',1,f.candidate));}finally{await f.close()}});
test('expiry and cancellation do not allow claim, retry or publication',async()=>{const f=await fixture();try{await f.engine.authorizeEden(f.grant);const stale=f.worker.signed(await f.stage('claim','late'));f.clock(f.now+60000);assert.equal((await f.engine.authorityView())!.status,'expired');await assert.rejects(f.engine.advanceEden(stale));assert.equal((await f.engine.authorityView())!.attempts,0);}finally{await f.close()}const g=await fixture();try{await g.engine.authorizeEden(g.grant);await g.claimQueue();await g.send('claim','claim');await g.send('cancel','cancel');await assert.rejects(g.send('begin','begin'));await assert.rejects(g.engine.authorizeEden(g.grant));assert.equal((await g.engine.authorityView())!.status,'cancelled');}finally{await g.close()}});
test('queue binding rejects absent or wrong worker, paused queue, altered grant',async()=>{const f=await fixture();try{const s=await f.queue.snapshot();assert.throws(()=>bindingFromQueue(s,'missing',f.root.publicKey,f.human.publicKey,f.now));assert.throws(()=>bindingFromQueue(s,'worker-test',f.root.publicKey,f.foreign.publicKey,f.now));await assert.rejects(f.engine.authorizeEden(f.human.signed({...f.grant.payload,bindingHash:'b'.repeat(64)})));await f.queue.control(f.human.signed({kind:'pause',nonce:'pause'}));await assert.rejects(f.engine.authorizeEden(f.grant));assert.equal(await f.engine.authorityView(),null);}finally{await f.close()}});
test('PostgreSQL isolated: revocation and publication serialize in one anchored aggregate',{skip:!process.env['CHX_TEST_PG_URL']},async()=>{const f=await fixture(true);try{await f.submitted();const publish=f.human.signed(await f.stage('publish','publish',1,f.candidate));const out=await Promise.allSettled([f.engine.apply(f.human.signed(command('revoke','CHX-05',1,f.now,'revoke')),f.root.signed.bind(f.root)),f.engine.advanceEden(publish)]);assert.equal(out[0]!.status,'fulfilled');const v=(await f.engine.authorityView())!;assert.equal(v.status,out[1]!.status==='fulfilled'?'published':'revoked');assert.equal(v.publishedHash,v.status==='published'?f.candidate:null);}finally{await f.close()}});
test('validation-only authority never binds a real operational queue',async()=>{const f=await fixture();try{const id='console-operation-'+randomUUID(),q=new OperationQueue(f.store,id,f.root.publicKey,new MemoryStop(),()=>f.now),p:Policy={...f.binding.policy.payload,storeId:id,testMode:false};await q.initialize(f.binding.certificate,f.human.signed(p));await q.register(f.binding.registration);await assert.rejects(q.propose(f.human.signed({kind:'propose-job',spec:f.spec,nonce:'forbidden-fixture'})));const state=await q.snapshot();assert.throws(()=>bindingFromQueue(state,'worker-test',f.root.publicKey,f.human.publicKey,f.now),/Validation-only queue required/);const binding={...f.binding,policy:f.human.signed(p)};await assert.rejects(f.engine.authorizeEden(f.human.signed(grantFor(f.draft,binding,f.now,f.now+60000,'real'))),/Validation-only queue required/);assert.equal(await f.engine.authorityView(),null);}finally{await f.close()}});
test('queue pause after binding prevents new stage; explicit human cancellation remains possible',async()=>{const f=await fixture();try{await f.engine.authorizeEden(f.grant);await f.queue.control(f.human.signed({kind:'pause',nonce:'pause'}));await assert.rejects(f.send('claim','claim'));await f.send('cancel','cancel',0);const v=(await f.engine.authorityView())!;assert.equal(v.status,'cancelled');assert.equal(v.attempts,0);assert.equal(v.mode,'validation-only');}finally{await f.close()}});

async function guardedRace(pg:boolean){
 const f=await fixture(pg);let other:IntegrityStore|undefined;
 try{
  await f.submitted();
  const qid=f.binding.policy.payload.storeId;
  // On SQLite use an independent connection; on PG a distinct pool client
  // takes the queue row/advisory lock while the guarded transaction is held.
  other=pg?undefined:new IntegrityStore(new SQLiteStore(join(f.dir,'db.sqlite')),join(f.dir,'anchors'),fingerprint(f.root.publicKey));
  const q=other?new OperationQueue(other,qid,f.root.publicKey,new MemoryStop(),()=>f.now):f.queue;
  const base=f.store.base,original=base.transactGuarded!.bind(base);
  let entered!:()=>void,release!:()=>void;
  const ready=new Promise<void>(r=>{entered=r}),hold=new Promise<void>(r=>{release=r});
  base.transactGuarded=<T,G,R>(id:string,guardId:string,fn:GuardedChange<T,G,R>)=>original<T,G,R>(id,guardId,async(row,guard)=>{entered();await hold;return fn(row,guard,{})});
  let committed=false;
  const publication=f.send('publish','publish',1,f.candidate);
  try{
   await Promise.race([ready,delay(3000).then(()=>{throw Error('Guard not entered')})]);
   const pause=q.control(f.human.signed({kind:'pause',nonce:'parallel-pause'})).then(()=>{committed=true});
   try{await delay(40);assert.equal(committed,false,'Queue mutation must wait for guard lock');}finally{release()}
   await Promise.all([publication,pause]);
  }finally{release();base.transactGuarded=original;await publication.catch(()=>{});}
  assert.equal((await q.snapshot()).paused,true);
  assert.equal((await f.engine.authorityView())!.publishedHash,f.candidate);
 }finally{await other?.close();await f.close()}
}
test('SQLite guarded transaction orders queue pause after in-flight commitment',async()=>guardedRace(false));
test('PostgreSQL guarded transaction orders queue pause after in-flight commitment',{skip:!process.env['CHX_TEST_PG_URL']},async()=>guardedRace(true));
test('queue pause committed before publication prevents commitment; guard revision is preserved',async()=>{
 const f=await fixture();try{await f.submitted();const publish=f.human.signed(await f.stage('publish','publish',1,f.candidate));
 await f.queue.control(f.human.signed({kind:'pause',nonce:'pause-first'}));const qid=f.binding.policy.payload.storeId,before=await f.store.reference(qid);
 await assert.rejects(f.engine.advanceEden(publish));assert.deepEqual(await f.store.reference(qid),before);assert.equal((await f.engine.authorityView())!.publishedHash,null);
 }finally{await f.close()}
});
test('guarded commitment rejects unanchored queue alteration',async()=>{
 const f=await fixture();try{await f.submitted();const qid=f.binding.policy.payload.storeId,publish=f.human.signed(await f.stage('publish','publish',1,f.candidate));
 await f.store.base.transact<QueueState,void>(qid,row=>({state:row!.state,result:undefined})); // revision only; no forged credentials or output
 await assert.rejects(f.engine.advanceEden(publish),/Rollback|referencia|anclada/i);assert.equal((await f.engine.authorityView())!.publishedHash,null);
 }finally{await f.close()}
});
test('guarded anchor recovery before and after SQL commit never duplicates publication',async()=>{
 for(const boundary of ['prepared','database-committed'] as const){
  const f=await fixture();let other:IntegrityStore|undefined;try{await f.submitted();let fired=false;
   const publish=f.human.signed(await f.stage('publish','publish',1,f.candidate)),qid=f.binding.policy.payload.storeId,guard=await f.store.reference(qid);
   other=new IntegrityStore(new SQLiteStore(join(f.dir,'db.sqlite')),join(f.dir,'anchors'),fingerprint(f.root.publicKey),where=>{if(where===boundary&&!fired){fired=true;throw Error('Injected interruption')}});
   const e2=new Mandatum(other,f.root.publicKey,f.human.publicKey,()=>f.now);
   await assert.rejects(e2.advanceEden(publish),/Injected interruption/);assert.equal(fired,true);assert.deepEqual(await f.store.reference(qid),guard);
   const view=(await f.engine.authorityView())!;
   if(boundary==='prepared'){assert.equal(view.status,'submitted');await f.engine.advanceEden(publish);}
   else assert.equal(view.status,'published');
   await assert.rejects(f.engine.advanceEden(publish));assert.equal((await f.engine.authorityView())!.publishedHash,f.candidate);
   assert.equal((await f.ledger()).events.filter(x=>x.payload.kind==='publish').length,1);
  }finally{await other?.close();await f.close()}
 }
});
