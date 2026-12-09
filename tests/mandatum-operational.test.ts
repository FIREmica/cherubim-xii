import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {ConsoleService} from '../src/console/service.js';
import {ConsoleOperation} from '../src/console/operation.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {SQLiteStore} from '../src/persistence/store.js';
import {Custody} from '../src/custody/engine.js';
import {KeyVault} from '../src/custody/vault.js';
import {digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {Mandatum,command} from '../src/mandatum/engine.js';
import {OperationalEden,edenNeedKey,EDEN_JOB,EDEN_DOCUMENT,freezeEden,type OperationalGrant,type OperationalState} from '../src/mandatum/operational.js';
import {launchWorker} from '../src/operation/runtime.js';
import {FileStop} from '../src/operation/stop.js';

async function fixture(expectedPattern=true,dedicated=true){
 const directory=mkdtempSync(join(resolve('var'),'eden-operational-test-')),service=new ConsoleService(directory),phrase='isolated-eden-operation-passphrase';await service.setup(phrase);const keys=service.unlock(phrase),store=service.store as IntegrityStore,m=new Mandatum(store,keys.root.publicKey,keys.human.publicKey),op=new ConsoleOperation(store,directory,keys.root.publicKey),engine=new OperationalEden(store,keys.root.publicKey,keys.human.publicKey),now=Date.now();
 await m.apply(keys.human.signed(command('assign','ALL',null,now,randomUUID())),keys.root.signed.bind(keys.root));const draft=await m.planEden(now);assert.ok(draft.selectedProposalId);await m.prepareEden(keys.human.signed({kind:'eden-prepare',id:'EDEN-0001',mandatesHash:draft.mandatesHash,at:now,nonce:randomUUID(),snapshotHash:digest(draft)}),draft,keys.root.signed.bind(keys.root));
 const custody=(await store.read<import('../src/custody/types.js').Ledger>('console-custody'))!.state,cert=custody.certificates.at(-1)!;
 await op.open(keys,cert,dedicated);const queue=(await op.current())!,state=await queue.snapshot(),queueId=state.policy.payload.storeId,workerId='worker-eden',passphrase=randomBytes(32).toString('hex'),worker=KeyVault.create(join(directory,'workers',workerId+'.pem'),passphrase);
 await queue.register(keys.human.signed({kind:'register-worker',workerId,agentId:'CHX-05',publicKey:worker.publicKey,nonce:randomUUID()}));const manifest=freezeEden(expectedPattern,now),spec={id:EDEN_JOB as typeof EDEN_JOB,kind:'eden-diagnostic' as const,expectedResultHash:digest(manifest)};await queue.propose(keys.human.signed({kind:'propose-job',spec,nonce:randomUUID()}));await queue.authorize(keys.human.signed({kind:'authorize-job',jobId:EDEN_JOB,specHash:digest(spec),epoch:1,expiresAt:Math.min(now+60000,draft.expiresAt),maxAttempts:1,nonce:randomUUID()}));
 const grant:Signed<OperationalGrant>=keys.human.signed({kind:'eden-local-authorize',manifest,mandatesHash:draft.mandatesHash,previewHash:digest(draft),queueId,workerId,workerPublic:worker.publicKey,specHash:digest(spec),certificateHash:digest(cert),issuedAt:Date.now(),expiresAt:now+59000,nonce:randomUUID(),maxAttempts:1,maxTokens:0});
 let child:ReturnType<typeof launchWorker>|undefined;
 return{directory,service,keys,store,m,op,engine,queue,queueId,worker,workerId,grant,authorize:()=>engine.authorize(grant),run:async()=>{child=launchWorker({directory,database:'console.sqlite',queueId,workerId,passphrase,maxRunMs:10000});return child.done;},inspect:async()=>{const v=(await engine.view())!;return engine.inspect(keys.human.signed({kind:'eden-inspect',grantHash:v.grantHash,candidateHash:v.candidateHash!}));},close:async()=>{child?.stop();await child?.done;await op.close();await service.close();rmSync(directory,{recursive:true,force:true});}};
}
test('EDEN operational existing worker: signed authority, private candidate, human publication and idempotent terminal projection',async()=>{const f=await fixture();try{
 await f.authorize();assert.equal((await f.engine.view())!.result,null);assert.equal((await f.run()).code,0);const pending=await f.engine.view();assert.equal(pending!.status,'submitted');assert.equal(pending!.result,null);assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.result,null);
 await assert.rejects(f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human)),/inspection/);await f.inspect();await f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human));const done=await f.engine.view();assert.equal(done!.status,'published');assert.equal(done!.result!.report.diagnostic.metrics.tokens,0);assert.equal(done!.result!.report.diagnostic.verdict,'diagnostic-proposed');await f.queue.reconcileEden();await f.queue.reconcileEden();const q=await f.queue.snapshot();assert.equal(q.jobs[EDEN_JOB]!.status,'completed');assert.equal(q.jobs[EDEN_JOB]!.attempts,1);assert.equal(q.jobs[EDEN_JOB]!.result,null);assert.ok(q.jobs[EDEN_JOB]!.edenReceipt);await assert.rejects(f.authorize());await assert.rejects(f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human)));
 }finally{await f.close();}});
test('EDEN operational mandate revocation before claim prevents work',async()=>{const f=await fixture();try{await f.authorize();await f.m.apply(f.keys.human.signed(command('revoke','CHX-05',1,Date.now(),'revoke')),f.keys.root.signed.bind(f.keys.root));await f.run();assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.attempts,0);assert.equal((await f.engine.view())!.result,null);}finally{await f.close();}});
test('EDEN operational global suspension, custody revocation and queue pause block pending publication',async t=>{
 for(const kind of ['meta','custody','custody-revoked','pause','mandate','stop','foreign'] as const)await t.test(kind,async()=>{const f=await fixture();try{await f.authorize();await f.run();assert.equal((await f.engine.view())!.status,'submitted');await f.inspect();
  if(kind==='meta')await f.store.transact<Signed<{suspended:boolean;events:unknown[];reviews:unknown[]}>,void>('console-meta',row=>({state:f.keys.root.signed({...row!.state.payload,suspended:true}),result:undefined}));
  if(kind==='custody')await f.service.action({kind:'certificate-renew'},f.keys);
  if(kind==='custody-revoked')await new Custody(f.store,'console-custody',f.keys.root.publicKey).revokeKey(f.keys.root.signed({kind:'revoke-key',keyId:f.keys.human.id,nonce:randomUUID()}));
  if(kind==='pause')await f.queue.control(f.keys.human.signed({kind:'pause',nonce:randomUUID()}));
  if(kind==='mandate')await f.m.apply(f.keys.human.signed(command('revoke','CHX-01',1,Date.now(),'revoke')),f.keys.root.signed.bind(f.keys.root));
  if(kind==='stop')new FileStop(join(f.directory,'operation-stop',f.queueId)).trigger();
  if(kind==='foreign'){await assert.rejects(f.engine.humanStage('publish',f.worker.signed.bind(f.worker)));return;}
  await assert.rejects(f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human)));assert.equal((await f.engine.view())!.result,null);await assert.rejects(f.queue.reconcileEden());assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.result,null);
 }finally{await f.close();}});
});
test('EDEN records rejected need and denies a fresh nonce with unchanged evidence',async()=>{const f=await fixture();try{
 const grant=f.grant.payload;await f.engine.reject(f.keys.human.signed({kind:'eden-reject',needKey:edenNeedKey(),evidenceHash:grant.manifest.source.sha256,mandatesHash:grant.mandatesHash,reason:'no-utility',at:Date.now(),nonce:randomUUID()}));
 await assert.rejects(f.authorize(),/rejected/);await assert.rejects(f.engine.authorize(f.keys.human.signed({...grant,nonce:randomUUID()})),/rejected/);assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.attempts,0);assert.equal(await f.engine.view(),null);
 }finally{await f.close();}});
test('EDEN oracle mismatch terminates as failed, projects cancellation and never publishes or retries',async()=>{const f=await fixture(false);try{await f.authorize();await f.run();assert.equal((await f.engine.view())!.status,'failed');assert.equal((await f.engine.view())!.result,null);assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.status,'cancelled');assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.attempts,1);await assert.rejects(f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human)));await assert.rejects(f.authorize());const row=await f.store.read<OperationalState>(EDEN_DOCUMENT);assert.equal(row!.state.events.at(-1)!.payload.failure,'oracle-mismatch');}finally{await f.close();}});
test('EDEN human publication may follow worker lease expiry while the exact grant and fence remain active',async()=>{const f=await fixture();try{await f.authorize();await f.run();await f.inspect();const later=new OperationalEden(f.store,f.keys.root.publicKey,f.keys.human.publicKey,()=>f.grant.payload.issuedAt+5000);await later.humanStage('publish',f.keys.human.signed.bind(f.keys.human));assert.equal((await f.engine.view())!.status,'published');await f.queue.reconcileEden();}finally{await f.close();}});
test('EDEN publication recovery at prepared and database-committed boundaries has one decision and recoverable queue projection',async()=>{
 for(const boundary of ['prepared','database-committed'] as const){const f=await fixture();let other:IntegrityStore|undefined;try{await f.authorize();await f.run();await f.inspect();let fired=false;
 other=new IntegrityStore(new SQLiteStore(join(f.directory,'console.sqlite')),join(f.directory,'integrity-reference'),fingerprint(f.keys.root.publicKey),point=>{if(point===boundary&&!fired){fired=true;throw Error('Injected publication boundary');}});const interrupted=new OperationalEden(other,f.keys.root.publicKey,f.keys.human.publicKey);await assert.rejects(interrupted.humanStage('publish',f.keys.human.signed.bind(f.keys.human)),/Injected/);
 if(boundary==='prepared'){assert.equal((await f.engine.view())!.status,'submitted');await f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human));}else assert.equal((await f.engine.view())!.status,'published');
 await f.queue.reconcileEden();await f.queue.reconcileEden();await assert.rejects(f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human)));const row=await f.store.read<OperationalState>(EDEN_DOCUMENT);assert.equal(row!.state.events.filter(e=>e.payload.kind==='publish').length,1);assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.status,'completed');
 }finally{await other?.close();await f.close();}}
});
test('EDEN operational denies absent signature and legacy completion',async()=>{const f=await fixture();try{
 await f.run();assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.attempts,0);const bad=structuredClone(f.grant);bad.signature='AAAA';await assert.rejects(f.engine.authorize(bad));await f.authorize();await f.run();await assert.rejects(f.queue.complete(f.worker.signed({kind:'complete',workerId:f.workerId,jobId:EDEN_JOB,fence:1,nonce:randomUUID(),result:{synthetic:true}})));assert.equal((await f.engine.view())!.result,null);
 const row=await f.store.read<OperationalState>(EDEN_DOCUMENT);assert.equal(row!.state.events.length,2);
 writeFileSync(join(f.directory,'unused-oracle-review.txt'),'No operational source mutated by test.');
 }finally{await f.close();}});
test('EDEN rejects incompatible jurisdiction, worker, mandate, certificate, budget and expired grants before work',async()=>{const f=await fixture();try{
 for(const field of ['path','worker','mandate','certificate','budget','expired']){const g=structuredClone(f.grant.payload);if(field==='path')(g.manifest.source as {path:string}).path='../other-project';if(field==='worker')g.workerId='worker-other';if(field==='mandate')g.mandatesHash='0'.repeat(64);if(field==='certificate')g.certificateHash='0'.repeat(64);if(field==='budget')(g as unknown as {maxTokens:number}).maxTokens=1;if(field==='expired')g.expiresAt=g.issuedAt-1;await assert.rejects(f.engine.authorize(f.keys.human.signed(g)),field);}
 await assert.rejects(f.engine.authorize(f.worker.signed(f.grant.payload)));assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.attempts,0);assert.equal(await f.engine.view(),null);
 }finally{await f.close();}});
test('EDEN public cancellation route terminates authority and reconciles only its bound queue',async()=>{const f=await fixture();try{await f.authorize();await f.run();await f.service.action({kind:'mandatum-eden-cancel'},f.keys);assert.equal((await f.engine.view())!.status,'cancelled');assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.status,'cancelled');assert.equal((await f.engine.view())!.result,null);await assert.rejects(f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human)));}finally{await f.close();}});
test('EDEN rejects a broad queue even with a valid human grant',async()=>{const f=await fixture(true,false);try{await assert.rejects(f.authorize(),/Operational queue inactive/);assert.equal((await f.queue.snapshot()).jobs[EDEN_JOB]!.attempts,0);}finally{await f.close();}});
test('EDEN historical publication projects once after a later pause changes the fence',async()=>{const f=await fixture();try{await f.authorize();await f.run();await f.inspect();await f.engine.humanStage('publish',f.keys.human.signed.bind(f.keys.human));await f.queue.control(f.keys.human.signed({kind:'pause',nonce:randomUUID()}));assert.equal((await f.queue.snapshot()).paused,true);await f.queue.reconcileEden();await f.queue.reconcileEden();const q=await f.queue.snapshot();assert.equal(q.paused,true);assert.equal(q.jobs[EDEN_JOB]!.status,'completed');assert.equal(q.jobs[EDEN_JOB]!.attempts,1);assert.equal(q.events.filter(x=>x.kind==='eden.publication.projected').length,1);}finally{await f.close();}});
