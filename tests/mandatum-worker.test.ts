import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {digest,fingerprint} from '../src/genesis/model.js';
import {KeyVault} from '../src/custody/vault.js';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {OperationQueue} from '../src/operation/queue.js';
import {FileStop} from '../src/operation/stop.js';
import {makeSpec,EDEN_VALIDATION_JOB} from '../src/operation/tasks.js';
import {launchWorker} from '../src/operation/runtime.js';
import {Mandatum,command} from '../src/mandatum/engine.js';
import {bindingFromQueue,grantFor,stageFor,type AuthorityLedger} from '../src/mandatum/authority.js';
import {freezeFixture,analyzeFixture} from '../src/mandatum/diagnostic.js';

async function setup(withDiagnostic=true){
 const dir=mkdtempSync(join(resolve('var'),'eden-worker-test-')),pass=randomBytes(32).toString('hex'),workerId='worker-fixture',queueId='console-operation-'+randomUUID();
 const root=KeyVault.create(join(dir,'root.pem'),pass),human=KeyVault.create(join(dir,'human.pem'),pass),worker=KeyVault.create(join(dir,'workers',workerId+'.pem'),pass);
 writeFileSync(join(dir,'operation-root.public.pem'),root.publicKey);writeFileSync(join(dir,'public.json'),JSON.stringify({humanPublic:human.publicKey}));
 const store=new IntegrityStore(new SQLiteStore(join(dir,'console.sqlite')),join(dir,'integrity-reference'),fingerprint(root.publicKey)),stop=new FileStop(join(dir,'operation-stop',queueId)),queue=new OperationQueue(store,queueId,root.publicKey,stop),engine=new Mandatum(store,root.publicKey,human.publicKey);
 let child:ReturnType<typeof launchWorker>|undefined;
 const close=async()=>{if(child?.alive)child.stop();await child?.done;await store.close();rmSync(dir,{recursive:true,force:true})};
 try{
 const now=Date.now(),expires=now+60000;
 await queue.initialize(root.signed({kind:'human-key',id:fingerprint(human.publicKey),role:'human-supervisor',publicKey:human.publicKey,epoch:1,notBefore:now-1000,notAfter:expires+1000,globalUnits:4}),human.signed({kind:'operation-policy',id:'OPERACION-EDEN-WORKER',storeId:queueId,repository:process.cwd(),opensAt:now-1,endsAt:expires,leaseMs:10000,unitLimit:1,maxJobs:1,maxAttempts:1,maxTokens:0,testMode:true}));
 await queue.register(human.signed({kind:'register-worker',workerId,agentId:'CHX-05',publicKey:worker.publicKey,nonce:'register'}));
 const spec=makeSpec(EDEN_VALIDATION_JOB,'synthetic-priority',process.cwd());
 await queue.propose(human.signed({kind:'propose-job',spec,nonce:'propose'}));
 await queue.authorize(human.signed({kind:'authorize-job',jobId:spec.id,specHash:digest(spec),epoch:1,expiresAt:expires,maxAttempts:1,nonce:'authorize'}));
 await engine.apply(human.signed(command('assign','ALL',null,now,'assign')),root.signed.bind(root));
 const draft=await engine.planEden(now);assert.ok(draft.selectedProposalId);
 await engine.prepareEden(human.signed({kind:'eden-prepare',id:'EDEN-0001',mandatesHash:draft.mandatesHash,at:now,nonce:'preview',snapshotHash:digest(draft)}),draft,root.signed.bind(root));
 const bytes=Buffer.from("child.stderr.on('data',()=>{failed=true;});\n// fixture only");
 const manifest=freezeFixture(bytes,true,now),candidate=analyzeFixture(manifest,bytes);
 const binding=bindingFromQueue(await queue.snapshot(),workerId,root.publicKey,human.publicKey,Date.now());
 const diagnostic={manifest,bytesBase64:bytes.toString('base64'),candidateHash:candidate.resultHash};
 if(withDiagnostic)assert.throws(()=>grantFor(draft,binding,now,expires,'wrong',{...diagnostic,candidateHash:'b'.repeat(64)}));
 const grant=human.signed(grantFor(draft,binding,now,expires,'grant',withDiagnostic?diagnostic:undefined));
 await engine.authorizeEden(grant);
 const run=async()=>{child=launchWorker({directory:dir,database:'console.sqlite',queueId,workerId,passphrase:pass,maxRunMs:12000});return child.done};
 const publish=async()=>{const row=await store.read<{authority:AuthorityLedger}>('console-mandatum');assert.ok(row?.state.authority);return engine.advanceEden(human.signed(stageFor(row.state.authority,'publish',1,Date.now(),randomUUID(),candidate.resultHash)))};
 return{engine,queue,root,human,stop,candidate,run,publish,close,dir,events:()=>child?.events??[]};
 }catch(e){await close();throw e}
}
test('EDEN existing subprocess computes signed fixture, keeps candidate private, human publishes exactly once',async()=>{
 const f=await setup();try{
 assert.equal(await f.engine.publishedValidationCandidate(),null);
 const exit=await f.run();assert.equal(exit.code,0);assert.equal(f.events().filter(e=>e['validationSubmitted']===EDEN_VALIDATION_JOB).length,1);
 assert.equal((await f.engine.authorityView())!.status,'submitted');assert.equal(await f.engine.publishedValidationCandidate(),null);
 const q=await f.queue.snapshot();assert.equal(q.jobs[EDEN_VALIDATION_JOB]!.attempts,1);assert.equal(q.jobs[EDEN_VALIDATION_JOB]!.result,null);assert.equal(q.jobs[EDEN_VALIDATION_JOB]!.completion,null);
 const done=await f.publish();assert.equal(done.status,'published');assert.deepEqual(await f.engine.publishedValidationCandidate(),f.candidate);await assert.rejects(f.publish());
 assert.equal(existsSync(join(f.dir,'reports')),false);assert.equal((await f.queue.snapshot()).jobs[EDEN_VALIDATION_JOB]!.result,null);
 }finally{await f.close()}
});
test('EDEN external stop latch before human commitment denies publication without SQL pause',async()=>{
 const f=await setup();try{assert.equal((await f.run()).code,0);assert.equal((await f.engine.authorityView())!.status,'submitted');f.stop.trigger();assert.equal((await f.queue.snapshot()).paused,false);await assert.rejects(f.publish(),/External stop latched/);assert.equal(await f.engine.publishedValidationCandidate(),null);}finally{await f.close()}
});
test('EDEN existing subprocess cannot run an unsigned diagnostic or publish via legacy complete',async()=>{
 const f=await setup(false);try{assert.equal((await f.run()).code,0);assert.ok(f.events().some(e=>e['discarded']===EDEN_VALIDATION_JOB));assert.equal((await f.engine.authorityView())!.status,'authorized');assert.equal((await f.queue.snapshot()).jobs[EDEN_VALIDATION_JOB]!.result,null);assert.equal(await f.engine.publishedValidationCandidate(),null);}finally{await f.close()}
});
test('EDEN revoked mandate prevents worker from submitting and leaves no result',async()=>{
 const f=await setup();try{await f.engine.apply(f.human.signed(command('revoke','CHX-05',1,Date.now(),'revoke')),f.root.signed.bind(f.root));assert.equal((await f.run()).code,0);assert.ok(f.events().some(e=>e['discarded']===EDEN_VALIDATION_JOB));assert.equal((await f.engine.authorityView())!.status,'revoked');assert.equal(await f.engine.publishedValidationCandidate(),null);assert.equal((await f.queue.snapshot()).jobs[EDEN_VALIDATION_JOB]!.result,null);}finally{await f.close()}
});
