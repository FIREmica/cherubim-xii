import {test} from 'node:test';
import assert from 'node:assert/strict';
import{generateKeyPairSync,sign}from'node:crypto';
import{mkdtempSync,rmSync}from'node:fs';
import{join}from'node:path';
import{tmpdir}from'node:os';
import{realpathSync}from'node:fs';
import{canonical,digest,fingerprint}from'../src/genesis/model.js';
import{SQLiteStore,PostgresStore,type DocumentStore}from'../src/persistence/store.js';
import{OperationQueue,type Policy,type Grant,type WorkerCommand}from'../src/operation/queue.js';
import{MemoryStop}from'../src/operation/stop.js';
import{makeCollectiveSpec,makeSpec,executeSpec}from'../src/operation/tasks.js';
import type{Spec}from'../src/operation/tasks.js';
import{planObjective}from'../src/collective/planner.js';
import type{Certificate}from'../src/custody/types.js';
function key(){const p=generateKeyPairSync('ed25519'),pem=p.publicKey.export({type:'spki',format:'pem'}).toString();return{pem,id:fingerprint(pem),signed:<T>(payload:T)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')})};}
function staticResult(spec:Spec,repository:string){if(spec.kind==='collective-mission')throw new Error('La prueba espera una tarea determinista');return executeSpec(spec,repository);}
async function setup(store:DocumentStore,id='operation'){
 const root=key(),human=key(),a=key(),b=key(),stop=new MemoryStop();let now=Date.now(),nonce=0;const clock=()=>now;
 const cert:Certificate={kind:'human-key',id:human.id,publicKey:human.pem,role:'human-supervisor',epoch:1,notBefore:now-1000,notAfter:now+600000,globalUnits:12};
 const policy:Policy={kind:'operation-policy',id:'OPERACION-0001',storeId:id,repository:realpathSync('.'),opensAt:now-1,endsAt:now+60000,leaseMs:500,unitLimit:4,maxJobs:8,maxAttempts:8,maxTokens:0,testMode:true};
 const q=new OperationQueue(store,id,root.pem,stop,clock);await q.initialize(root.signed(cert),human.signed(policy));
 for(const [workerId,k]of [['a',a],['b',b]] as const)await q.register(human.signed({kind:'register-worker',workerId,agentId:'CHX-05',publicKey:k.pem,nonce:'n-'+(++nonce)}));
 const spec=makeSpec('OPERACION-TEST','synthetic-priority',policy.repository);
 const propose=()=>q.propose(human.signed({kind:'propose-job',spec,nonce:'n-'+(++nonce)}));
 const grant=(expiresAt=now+30000):Grant=>({kind:'authorize-job',jobId:spec.id,specHash:digest(spec),epoch:1,expiresAt,maxAttempts:2,nonce:'n-'+(++nonce)});
 const wc=(kind:WorkerCommand['kind'],workerId='a',fence=0,jobId=spec.id):WorkerCommand=>({kind,workerId,jobId,fence,nonce:'n-'+(++nonce)});
 return{q,root,human,a,b,stop,policy,cert,spec,propose,grant,wc,advance:(ms:number)=>{now+=ms;},now:()=>now};
}
async function local(){const folder=mkdtempSync(join(tmpdir(),'chx-operation-')),store=new SQLiteStore(join(folder,'state.sqlite'));return{...await setup(store),store,close:async()=>{await store.close();rmSync(folder,{recursive:true,force:true});}};}
test('cola deniega autoautorización, scope y grant vencido; claim único y resultado idempotente',async()=>{
 const f=await local();try{
  await f.propose();assert.equal(await f.q.claim(f.a.signed(f.wc('claim'))),null);await assert.rejects(f.q.authorize(f.a.signed(f.grant())));await assert.rejects(f.q.authorize(f.human.signed(f.grant(f.now()-1))));await f.q.authorize(f.human.signed(f.grant()));
  const claims=await Promise.all([f.q.claim(f.a.signed(f.wc('claim'))),f.q.claim(f.b.signed(f.wc('claim','b')))]);assert.equal(claims.filter(Boolean).length,1);const c=claims.find(Boolean)!;const k=c.workerId==='a'?f.a:f.b;
  const command=k.signed({...f.wc('complete',c.workerId,c.fence),result:staticResult(c.spec,f.policy.repository)});await f.q.complete(command);await f.q.complete(command);const s=await f.q.snapshot();assert.equal(s.jobs[f.spec.id]?.status,'completed');assert.equal(s.units,1);assert.equal(s.jobs[f.spec.id]?.attempts,1);await assert.rejects(f.propose());
 }finally{await f.close();}
});
test('heartbeat no revive lease vencido; nuevo fence rechaza al trabajador anterior',async()=>{
 const f=await local();try{
  await f.propose();await f.q.authorize(f.human.signed(f.grant()));const a=(await f.q.claim(f.a.signed(f.wc('claim'))))!;f.advance(200);await f.q.heartbeat(f.a.signed(f.wc('heartbeat','a',a.fence)));f.advance(501);
  await assert.rejects(f.q.heartbeat(f.a.signed(f.wc('heartbeat','a',a.fence))));const b=(await f.q.claim(f.b.signed(f.wc('claim','b'))))!;assert.ok(b.fence>a.fence);
  await assert.rejects(f.q.complete(f.a.signed({...f.wc('complete','a',a.fence),result:staticResult(a.spec,f.policy.repository)})));await f.q.complete(f.b.signed({...f.wc('complete','b',b.fence),result:staticResult(b.spec,f.policy.repository)}));assert.equal((await f.q.snapshot()).jobs[f.spec.id]?.attempts,2);
 }finally{await f.close();}
});
test('cancelación, emergencia y presupuesto sobreviven a nuevo coordinador',async()=>{
 const f=await local();try{
  await f.propose();await f.q.authorize(f.human.signed(f.grant()));const c=(await f.q.claim(f.a.signed(f.wc('claim'))))!;await f.q.control(f.human.signed({kind:'cancel',jobId:f.spec.id,nonce:'cancel'}));await assert.rejects(f.q.complete(f.a.signed({...f.wc('complete','a',c.fence),result:staticResult(c.spec,f.policy.repository)})));
  await f.q.control(f.human.signed({kind:'emergency-stop',nonce:'stop'}));const resumed=new OperationQueue(f.store,'operation',f.root.pem,f.stop,f.now);await assert.rejects(resumed.claim(f.a.signed(f.wc('claim'))));await resumed.control(f.human.signed({kind:'resume',nonce:'resume'}));assert.equal((await resumed.snapshot()).units,1);assert.equal((await resumed.snapshot()).jobs[f.spec.id]?.result,null);
 }finally{await f.close();}
});
test('lectura no sintética solo acepta documentos permitidos y publicación exacta',async()=>{
 const f=await local();try{
  const spec=makeSpec('OPERACION-READ','local-doc-inventory',f.policy.repository);const result=executeSpec(spec,f.policy.repository);assert.equal(result.synthetic,false);assert.equal(result.files?.length,2);assert.ok(result.files?.every(file=>file.bytes>0&&/^[a-f0-9]{64}$/.test(file.sha256)));
  assert.throws(()=>executeSpec({...spec,expectedResultHash:'0'.repeat(64)},f.policy.repository));
 }finally{await f.close();}
});
test('objetivo colectivo no reconocido queda en revisión y no puede recibir autorización',async()=>{
 const f=await local();try{
  const objective='Desplegar remotamente y ejecutar comandos arbitrarios';
  const plan=planObjective(objective,'CHX008-REVIEW');
  const spec=makeCollectiveSpec(plan);
  await f.q.propose(f.human.signed({kind:'propose-job',spec,nonce:'collective-proposal'}));
  const before=await f.q.snapshot();
  assert.equal(before.jobs[spec.id]?.status,'proposed');
  assert.equal(before.jobs[spec.id]?.grant,null);
  assert.equal(JSON.stringify(before.events).includes(objective),false);
  await assert.rejects(f.q.authorize(f.human.signed({kind:'authorize-job',jobId:spec.id,specHash:digest(spec),epoch:1,expiresAt:f.now()+10000,maxAttempts:1,nonce:'collective-grant'})));
  const after=await f.q.snapshot();
  assert.equal(after.jobs[spec.id]?.status,'proposed');
  assert.equal(after.jobs[spec.id]?.result,null);
  assert.equal(after.events.at(-1)?.kind,'operation.denied');
 }finally{await f.close();}
});
test('cola comparte contrato PostgreSQL local aislado',{skip:!process.env['CHX_TEST_PG_URL']},async()=>{
 const store=await PostgresStore.open(process.env['CHX_TEST_PG_URL']!);try{const f=await setup(store,'operation-'+crypto.randomUUID());await f.propose();await f.q.authorize(f.human.signed(f.grant()));assert.ok(await f.q.claim(f.a.signed(f.wc('claim'))));}finally{await store.close();}
});
