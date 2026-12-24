import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {SQLiteStore,type DocumentStore,type Versioned} from '../src/persistence/store.js';
import {Conscience,type Policy,type Provider} from '../src/conscience/engine.js';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import type {State} from '../src/conscience/types.js';
import {account,verifyAccounting,type Reconciliation} from '../src/conscience/accounting.js';
import {seal} from '../src/conscience/rules.js';
function key(){const k=generateKeyPairSync('ed25519');return{pem:k.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T):Signed<T>=>({payload,signature:sign(null,Buffer.from(canonical(payload)),k.privateKey).toString('base64')})};}
async function setup(provider:Provider,override?:(s:DocumentStore)=>DocumentStore){
 const directory=mkdtempSync(join(tmpdir(),'chx-accounting-')),store=new SQLiteStore(join(directory,'state.sqlite')),root=key(),human=key(),agent=key();
 const p:Policy={kind:'ai-policy',version:1,ledgerId:'ai',provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'test-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:80,missionTokens:80,agentTokens:80,maxCalls:2,timeoutMs:30,expiresAt:Date.now()+60000};
 const engine=new Conscience(override?override(store):store,'ai',root.pem,provider);await engine.initialize(root.signed(p));
 const missionId='CONSCIENCIA-ACCOUNT';await engine.authorize(human.signed({kind:'ai-grant',missionId,policyHash:digest(p),agents:['CHX-11'],tokenLimit:80,perAgentLimit:80,expiresAt:p.expiresAt-1,nonce:randomUUID()}));
 const request={id:'call-1',missionId,agentId:'CHX-11',evidence:{id:'FIX-ACCOUNT',text:'Private test input never belongs in events'}};
 return{directory,store,engine,root,human,agent,p,request,close:async()=>{await store.close();rmSync(directory,{recursive:true,force:true});}};
}
test('reserva e intento durables preceden al adaptador; recibo e idempotencia conservan el ledger',async()=>{
 let f:Awaited<ReturnType<typeof setup>>,calls=0;
 const provider:Provider={id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){calls++;const s=(await f.store.read<State>('ai'))!.state;assert.deepEqual(s.accounting!.entries.map(e=>e.kind),['reservation','attempt']);assert.equal(s.calls[r.id]!.attempted,true);return{model:r.model,text:JSON.stringify({agentId:r.agentId,label:'routine',summary:'test',evidenceIds:[r.evidence.id]}),inputTokens:10,outputTokens:2,finishReason:'stop'};}};
 f=await setup(provider);try{await f.engine.infer(f.request);await f.engine.infer(f.request);assert.equal(calls,1);const s=(await f.store.read<State>('ai'))!.state;assert.deepEqual(s.accounting!.entries.map(e=>e.kind),['reservation','attempt','receipt']);assert.ok(s.accounting!.entries.every(e=>e.missionId===f.request.missionId&&e.agentId===f.request.agentId));assert.equal(verifyAccounting(s),true);const missingUsage=structuredClone(s);missingUsage.calls[f.request.id]!.usage=null;assert.equal(verifyAccounting(missingUsage),false);const legacySchema=structuredClone(s);legacySchema.accounting!.schema=1;legacySchema.calls[f.request.id]!.usage=null;assert.equal(verifyAccounting(legacySchema),true);const overBudget=structuredClone(s);const lastIndex=overBudget.accounting!.entries.length-1;const lastEntry=overBudget.accounting!.entries[lastIndex]!;const inflated={seq:lastEntry.seq,kind:lastEntry.kind,callId:lastEntry.callId,missionId:lastEntry.missionId,agentId:lastEntry.agentId,requestHash:lastEntry.requestHash,reservedTokens:lastEntry.reservedTokens,usage:{inputTokens:39,outputTokens:2},evidenceHash:lastEntry.evidenceHash,reason:lastEntry.reason,previous:lastEntry.previous};overBudget.accounting!.entries[lastIndex]={...inflated,hash:digest(inflated)};overBudget.calls[f.request.id]!.usage={inputTokens:39,outputTokens:2};assert.equal(verifyAccounting(overBudget),false);const altered=structuredClone(s);altered.accounting!.entries[0]!.missionId='CONSCIENCIA-OTHER';assert.equal(verifyAccounting(altered),false);assert.ok(!JSON.stringify(s.accounting).includes(f.request.evidence.text));}finally{await f.close();}
});
test('timeout retiene reserva y bloquea nuevas llamadas; conciliación exige evidencia humana y no permite cero artificial',async()=>{
 let calls=0;const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){calls++;return new Promise(()=>{});}});
 try{
  await f.engine.infer(f.request);assert.equal((await f.engine.report(f.request.missionId)).heldTokens,40);await assert.rejects(f.engine.infer({...f.request,id:'call-2'}));assert.equal(calls,1);
  const s=(await f.store.read<State>('ai'))!.state;assert.equal(s.accounting!.entries.at(-1)?.kind,'timeout');assert.equal(s.accounting!.entries.at(-1)?.missionId,f.request.missionId);assert.equal(s.accounting!.entries.at(-1)?.agentId,f.request.agentId);
  const evidence={kind:'usage-evidence' as const,callId:f.request.id,requestHash:digest(f.request),model:f.p.model,type:'receipt' as const,usage:{inputTokens:10,outputTokens:2},receiptHash:digest('simulated-provider-receipt')};
  const command:Reconciliation={kind:'reconcile',callId:f.request.id,evidence:f.human.signed(evidence),justificationHash:digest('test-reconciliation'),nonce:randomUUID()};
  await assert.rejects(f.engine.reconcile(f.agent.signed(command)));
  await assert.rejects(f.engine.reconcile(f.human.signed({...command,evidence:f.human.signed({...evidence,type:'not-started',usage:{inputTokens:0,outputTokens:0}})})));
  await f.engine.reconcile(f.human.signed(command));const report=await f.engine.report(f.request.missionId);assert.equal(report.knownTokens,12);assert.equal(report.heldTokens,0);await assert.rejects(f.engine.reconcile(f.human.signed(command)));assert.equal((await f.store.read<State>('ai'))!.state.suspended,true);
 }finally{await f.close();}
});
test('report y la evidencia rechazan una conciliación cuya firma fue alterada',async()=>{
 const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){return new Promise(()=>{});}});
 try{
  await f.engine.infer(f.request);
  const evidence={kind:'usage-evidence' as const,callId:f.request.id,requestHash:digest(f.request),model:f.p.model,type:'receipt' as const,usage:{inputTokens:10,outputTokens:2},receiptHash:digest('synthetic-provider-receipt')};
  const command:Reconciliation={kind:'reconcile',callId:f.request.id,evidence:f.human.signed(evidence),justificationHash:digest('human justification'),nonce:randomUUID()};
  await f.engine.reconcile(f.human.signed(command));
  assert.equal((await f.engine.report(f.request.missionId)).knownTokens,12);
  await f.store.transact<State,void>('ai',row=>{
   const s=row!.state;
   assert.equal(s.reconciliations?.length,1);
   s.reconciliations![0]!.signature='invalid-signature';
   seal(s,'tampered-reconciliation-fixture','invalid human reconciliation signature');
   return{state:s,result:undefined};
  });
  await assert.rejects(f.engine.report(f.request.missionId),/estado|integridad|conciliaci|inválid/i);
  await assert.rejects(f.engine.evidence(p=>f.root.signed(p)),/estado|integridad|conciliaci|inválid/i);
  await f.store.transact<State,void>('ai',row=>{
   const s=row!.state;
   s.reconciliations![0]=f.human.signed(command);
   s.calls[f.request.id]!.outputDigest=digest('orphaned-output');
   seal(s,'orphaned-output-digest-fixture','reconciliation cannot retain an output digest');
   return{state:s,result:undefined};
  });
  await assert.rejects(f.engine.report(f.request.missionId),/estado|integridad|conciliaci|inválid/i);
  await assert.rejects(f.engine.evidence(p=>f.root.signed(p)),/estado|integridad|conciliaci|inválid/i);
 }finally{await f.close();}
});

test('reconciliación no puede registrar consumo positivo si nunca existió un intento durable',async()=>{
 const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){throw new Error('provider must not be contacted');}});
 try{
  await f.store.transact<State,void>('ai',row=>{
   const s=row!.state;
   s.calls[f.request.id]={id:f.request.id,missionId:f.request.missionId,agentId:f.request.agentId,requestHash:digest(f.request),status:'reserved',reservedTokens:40,usage:null,output:null,outputDigest:null,model:f.p.model,attempted:false};
   account(s,'reservation',f.request.id,'synthetic-reservation-without-attempt');
   seal(s,'reconciliation-boundary-fixture','unattempted durable reservation');
   return{state:s,result:undefined};
  });
  const before=await f.store.read<State>('ai');
  const evidence={kind:'usage-evidence' as const,callId:f.request.id,requestHash:digest(f.request),model:f.p.model,type:'receipt' as const,usage:{inputTokens:10,outputTokens:2},receiptHash:digest('synthetic-external-receipt')};
  const command:Reconciliation={kind:'reconcile',callId:f.request.id,evidence:f.human.signed(evidence),justificationHash:digest('synthetic justification'),nonce:randomUUID()};
  await assert.rejects(f.engine.reconcile(f.human.signed(command)),/intent|inici|reconciliación/i);
  const after=await f.store.read<State>('ai');
  assert.equal(after!.revision,before!.revision);
  assert.deepEqual(after!.state,before!.state);
  assert.equal(after!.state.calls[f.request.id]!.attempted,false);
  assert.equal(after!.state.calls[f.request.id]!.usage,null);
  assert.equal(after!.state.accounting!.entries.at(-1)!.kind,'reservation');
 }finally{await f.close();}
});

test('fallo de persistencia de intento impide contacto; fallo después de intento conserva incertidumbre',async()=>{
 let calls=0;const provider:Provider={id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){calls++;throw new Error('simulated lost receipt');}};
 const f=await setup(provider,s=>({read:id=>s.read(id),close:()=>s.close(),transact:<T,R>(id:string,change:(row:Versioned<T>|undefined)=>{state:T;result:R}|Promise<{state:T;result:R}>)=>s.transact<T,R>(id,async row=>{const next=await change(row);const state=next.state as State;if(state.accounting?.entries.at(-1)?.kind==='attempt')throw new Error('simulated disk failure');return next;})}));
 try{await f.engine.infer(f.request);assert.equal(calls,0);const s=(await f.store.read<State>('ai'))!.state;assert.equal(s.calls['call-1']?.usage?.inputTokens,0);assert.equal(s.accounting!.entries.at(-1)?.reason,'proven-not-started');}finally{await f.close();}
 const lost=await setup(provider);try{await lost.engine.infer(lost.request);assert.equal(calls,1);assert.equal((await lost.engine.report(lost.request.missionId)).heldTokens,40);assert.equal((await lost.store.read<State>('ai'))!.state.accounting!.entries.at(-1)?.kind,'error');}finally{await lost.close();}
});

test('tokenizador que ignora cancelación termina sin contactar al generador',async()=>{
 let calls=0;const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async countInputTokens(){return new Promise(()=>{});},async generate(){calls++;throw new Error('must not run');}});
 try{const result=await f.engine.infer(f.request);assert.equal(calls,0);assert.equal(result.usage?.inputTokens,0);assert.equal(result.attempted,undefined);}finally{await f.close();}
});

test('reservas concurrentes no exceden el presupuesto ni duplican la llamada',async()=>{
 let release:()=>void=()=>{},entered:()=>void=()=>{},calls=0;const ready=new Promise<void>(r=>{entered=r;}),wait=new Promise<void>(r=>{release=r;});
 const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){calls++;entered();await wait;return{model:r.model,text:'invalid mock output',inputTokens:10,outputTokens:2,finishReason:'stop'};}});
 try{const first=f.engine.infer(f.request);await ready;await assert.rejects(f.engine.infer(f.request));const second=f.engine.infer({...f.request,id:'call-2'});await assert.rejects(f.engine.infer({...f.request,id:'call-3'}));release();await Promise.all([first,second]);assert.ok(calls<=2);assert.ok((await f.engine.report(f.request.missionId)).knownTokens<=80);}finally{release();await f.close();}
});

test('report y exportación de evidencia no mutan referencias de IntegrityStore',async()=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-accounting-readonly-')),base=new SQLiteStore(join(directory,'state.sqlite')),root=key(),human=key(),refs=join(directory,'refs');
 const store=new IntegrityStore(base,refs,fingerprint(root.pem));
 const provider:Provider={id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){throw new Error('no inference');}};
 const p:Policy={kind:'ai-policy',version:1,ledgerId:'ai',provider:'llama-cpp',endpoint:provider.endpoint,model:'test-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:80,missionTokens:80,agentTokens:80,maxCalls:2,timeoutMs:30,expiresAt:Date.now()+60000};
 const engine=new Conscience(store,'ai',root.pem,provider),missionId='CONSCIENCIA-READONLY';
 try{
  await engine.initialize(root.signed(p));await engine.authorize(human.signed({kind:'ai-grant',missionId,policyHash:digest(p),agents:['CHX-11'],tokenLimit:80,perAgentLimit:80,expiresAt:p.expiresAt-1,nonce:randomUUID()}));
  const referencePath=join(refs,digest('ai')+'.json'),before=readFileSync(referencePath,'utf8'),revision=(await base.read<State>('ai'))!.revision;
  assert.equal((await engine.report(missionId)).knownTokens,0);
  const proof=await engine.evidence(root.signed);assert.equal(engine.verifyEvidence(proof),true);
  assert.equal(readFileSync(referencePath,'utf8'),before);assert.equal((await base.read<State>('ai'))!.revision,revision);
 }finally{await base.close();rmSync(directory,{recursive:true,force:true});}
});

test('ledger histórico schema 1 se conserva verificable pero no se migra ni opera automáticamente',async()=>{
 const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){throw new Error('must remain blocked');}});
 try{
  await f.store.transact<State,void>('ai',row=>{const s=row!.state;s.accounting!.schema=1;seal(s,'legacy-ledger-fixture','historical attribution unavailable');return{state:s,result:undefined};});
  const legacy=(await f.store.read<State>('ai'))!.state;assert.equal(verifyAccounting(legacy),true);
  await assert.rejects(f.engine.report(f.request.missionId),/Ledger o estado inválido/);
  await assert.rejects(f.engine.infer(f.request),/Ledger histórico sin atribución/);
 }finally{await f.close();}
});

test('ledger schema 1 rejects cancel, complete and recover without mutating a reserved receipt',async()=>{
 const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(){throw new Error('must remain blocked');}});
 try{
  await f.store.transact<State,void>('ai',row=>{
   const s=row!.state;s.accounting!.schema=1;
   s.calls[f.request.id]={id:f.request.id,missionId:f.request.missionId,agentId:f.request.agentId,requestHash:digest(f.request),status:'reserved',reservedTokens:40,usage:null,output:null,outputDigest:null,model:f.p.model,attempted:true};
   account(s,'reservation',f.request.id,'legacy-reserved-call');
   account(s,'attempt',f.request.id,'legacy-attempt-recorded');
   seal(s,'legacy-ledger-fixture','historical schema-1 ledger with a reserved call');
   return{state:s,result:undefined};
  });
  const before=(await f.store.read<State>('ai'))!;
  const reservedBefore=structuredClone(before.state.calls[f.request.id]);
  assert.ok(reservedBefore);assert.equal(reservedBefore.status,'reserved');assert.equal(reservedBefore.attempted,true);
  for(const kind of ['cancel','complete','recover'] as const){
   await assert.rejects(f.engine.control(f.human.signed({kind,missionId:f.request.missionId,nonce:randomUUID()})),/Ledger hist.rico: controles operativos no disponibles/);
  }
  const after=(await f.store.read<State>('ai'))!;
  assert.equal(after.revision,before.revision);
  assert.deepEqual(after.state,before.state);
  assert.deepEqual(after.state.calls[f.request.id],reservedBefore);
  assert.equal(after.state.calls[f.request.id]?.status,'reserved');
  assert.equal(after.state.calls[f.request.id]?.attempted,true);
  assert.equal(after.state.suspended,false);
  assert.deepEqual(after.state.accounting,before.state.accounting);
  assert.deepEqual(after.state.nonces,before.state.nonces);
  assert.deepEqual(after.state.events,before.state.events);
 }finally{await f.close();}
});


test('provider usage above reservation fails closed, retains hold and suspends further inference',async()=>{
 let calls=0;const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){calls++;return{model:r.model,text:JSON.stringify({agentId:r.agentId,label:'routine',summary:'test',evidenceIds:[r.evidence.id]}),inputTokens:39,outputTokens:2,finishReason:'stop'};}});
 try{
  const result=await f.engine.infer(f.request);assert.equal(calls,1);assert.equal(result.status,'indeterminate');assert.equal(result.usage,null);
  const state=(await f.store.read<State>('ai'))!.state;assert.equal(state.suspended,true);assert.equal(state.calls[f.request.id]?.status,'indeterminate');assert.equal(state.accounting!.entries.at(-1)?.kind,'error');assert.equal(state.accounting!.entries.at(-1)?.reason,'provider-usage-exceeded-reservation');assert.equal(verifyAccounting(state),true);
  assert.equal((await f.engine.report(f.request.missionId)).heldTokens,40);await assert.rejects(f.engine.infer({...f.request,id:'call-2'}),/Presupuesto IA agotado|Inferencia sin autorizacion vigente/);assert.equal(calls,1);
 }finally{await f.close();}
});


test('provider output above its component limit and unexpected model fail closed without a receipt',async()=>{
 for(const bad of [{model:'test-only',inputTokens:1,outputTokens:9},{model:'unexpected-model',inputTokens:10,outputTokens:2}]){
  const f=await setup({id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){return{model:bad.model,text:JSON.stringify({agentId:r.agentId,label:'routine',summary:'test',evidenceIds:[r.evidence.id]}),inputTokens:bad.inputTokens,outputTokens:bad.outputTokens,finishReason:'stop'};}});
  try{const result=await f.engine.infer(f.request);assert.equal(result.status,'indeterminate');assert.equal(result.usage,null);const state=(await f.store.read<State>('ai'))!.state;assert.equal(state.suspended,true);assert.equal(state.accounting!.entries.at(-1)?.kind,'error');assert.equal(verifyAccounting(state),true);assert.equal((await f.engine.report(f.request.missionId)).heldTokens,40);}finally{await f.close();}
 }
});

test('failed terminal persistence quarantines the engine and restart blocks unresolved attempted reservations',async()=>{
 let calls=0;const provider:Provider={id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){calls++;return{model:r.model,text:JSON.stringify({agentId:r.agentId,label:'routine',summary:'test',evidenceIds:[r.evidence.id]}),inputTokens:39,outputTokens:2,finishReason:'stop'};}};
 const f=await setup(provider,s=>({read:id=>s.read(id),close:()=>s.close(),transact:<T,R>(id:string,change:(row:Versioned<T>|undefined)=>{state:T;result:R}|Promise<{state:T;result:R}>)=>s.transact<T,R>(id,async row=>{const next=await change(row);const state=next.state as State;if(state.calls['call-1']?.status==='indeterminate')throw new Error('simulated terminal write failure');return next;})}));
 try{
  await assert.rejects(f.engine.infer(f.request),/simulated terminal write failure/);assert.equal(calls,1);
  const persisted=(await f.store.read<State>('ai'))!.state;assert.equal(persisted.calls['call-1']?.status,'reserved');assert.equal(persisted.calls['call-1']?.attempted,true);assert.equal(persisted.suspended,false);
  await assert.rejects(f.engine.infer({...f.request,id:'call-2'}),/cuarentena local/);assert.equal(calls,1);
  const restarted=new Conscience(f.store,'ai',f.root.pem,provider);await assert.rejects(restarted.infer({...f.request,id:'call-2'}),/intento indeterminado/);assert.equal(calls,1);
 }finally{await f.close();}
});


test('peer persistence failure suspends other in-flight inference before it can accept a receipt',async()=>{
 let calls=0,enterFirst:()=>void=()=>{},enterSecond:()=>void=()=>{},releaseFirst:()=>void=()=>{},releaseSecond:()=>void=()=>{};
 const firstReady=new Promise<void>(r=>{enterFirst=r;}),secondReady=new Promise<void>(r=>{enterSecond=r;}),firstWait=new Promise<void>(r=>{releaseFirst=r;}),secondWait=new Promise<void>(r=>{releaseSecond=r;});
 const provider:Provider={id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){calls++;if(r.id==='call-1'){enterFirst();await firstWait;return{model:r.model,text:'{}',inputTokens:39,outputTokens:2,finishReason:'stop'};}enterSecond();await secondWait;return{model:r.model,text:JSON.stringify({agentId:r.agentId,label:'routine',summary:'test',evidenceIds:[r.evidence.id]}),inputTokens:10,outputTokens:2,finishReason:'stop'};}};
 const f=await setup(provider,s=>({read:id=>s.read(id),close:()=>s.close(),transact:<T,R>(id:string,change:(row:Versioned<T>|undefined)=>{state:T;result:R}|Promise<{state:T;result:R}>)=>s.transact<T,R>(id,async row=>{const next=await change(row);const state=next.state as State;if(state.calls['call-1']?.status==='indeterminate')throw new Error('simulated first terminal write failure');return next;})}));
 try{
  const first=f.engine.infer(f.request);await firstReady;const second=f.engine.infer({...f.request,id:'call-2'});await secondReady;
  releaseFirst();await assert.rejects(first,/simulated first terminal write failure/);releaseSecond();
  const result=await second;assert.equal(result.status,'indeterminate');assert.equal(result.usage,null);assert.equal(calls,2);
  const state=(await f.store.read<State>('ai'))!.state;assert.equal(state.suspended,true);assert.equal(state.calls['call-2']?.status,'indeterminate');assert.equal(verifyAccounting(state),true);assert.equal((await f.engine.report(f.request.missionId)).heldTokens,80);
 }finally{releaseFirst();releaseSecond();await f.close();}
});
