import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import type {IntegrityPoint} from '../src/persistence/integrity.js';
import {Conscience,type Policy} from '../src/conscience/engine.js';
import type {SignedAIProof,State} from '../src/conscience/types.js';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {verifyAccountingEvidence} from '../src/resilience/verify.js';
import type {UsageEvidence} from '../src/conscience/accounting.js';
function key(){const k=generateKeyPairSync('ed25519');return{pem:k.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T):Signed<T>=>({payload,signature:sign(null,Buffer.from(canonical(payload)),k.privateKey).toString('base64')})};}
test('verificador separado rechaza modificación, eliminación, truncamiento, orden, duplicación, sustitución, firma y referencia ausente',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-verifier-')),root=key(),human=key(),other=key(),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'references'),fingerprint(root.pem));
 try{
  const policy:Policy={kind:'ai-policy',version:1,ledgerId:'accounting',provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'simulated-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:1000,expiresAt:Date.now()+60000};
  let calls=0;const engine=new Conscience(store,'accounting',root.pem,{id:'llama-cpp',endpoint:policy.endpoint,async generate(){calls++;throw new Error('simulated lost receipt');}});await engine.initialize(root.signed(policy));
  await engine.authorize(human.signed({kind:'ai-grant',missionId:'CONSCIENCIA-VERIFY',policyHash:digest(policy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:policy.expiresAt-1,nonce:randomUUID()}));await engine.infer({id:'verify-call',missionId:'CONSCIENCIA-VERIFY',agentId:'CHX-11',evidence:{id:'FIX-VERIFY',text:'mock only'}});
  const proof=await engine.evidence(root.signed),minimum=await store.reference('accounting');assert.equal(verifyAccountingEvidence(proof,root.pem,minimum).heldTokens,40);assert.equal(calls,1);
  const mutations=[(p:typeof proof)=>{p.payload.state.accounting!.entries[0]!.reason='modified';},(p:typeof proof)=>{p.payload.state.accounting!.entries.splice(1,1);},(p:typeof proof)=>{p.payload.state.accounting!.entries.pop();},(p:typeof proof)=>{p.payload.state.accounting!.entries.reverse();},(p:typeof proof)=>{p.payload.state.accounting!.entries.push(p.payload.state.accounting!.entries[0]!);},(p:typeof proof)=>{p.payload.state.calls={};}];
  for(const mutate of mutations){const altered=structuredClone(proof);mutate(altered);assert.throws(()=>verifyAccountingEvidence(altered,root.pem,minimum));assert.throws(()=>verifyAccountingEvidence(root.signed(altered.payload),root.pem,minimum));}
  assert.throws(()=>verifyAccountingEvidence(other.signed(proof.payload),root.pem,minimum));assert.throws(()=>verifyAccountingEvidence(proof,root.pem,{...minimum,revision:minimum.revision+1}));assert.throws(()=>verifyAccountingEvidence(proof,root.pem,undefined as never));
  const cli=resolve('dist/src/resilience/verify-cli.js');assert.notEqual(spawnSync(process.execPath,[cli],{windowsHide:true}).status,0);assert.notEqual(spawnSync(process.execPath,[cli,'accounting',join(dir,'missing.json'),join(dir,'missing.pem'),join(dir,'missing-reference.json')],{windowsHide:true}).status,0);
  if(process.env['CHX009R_EVIDENCE_DIR']){const out=resolve(process.env['CHX009R_EVIDENCE_DIR']!);if(!out.startsWith(resolve('var')+sep))throw new Error('Destino ajeno');mkdirSync(out,{recursive:true});writeFileSync(join(out,'ACCOUNTING-0001.json'),JSON.stringify(proof)+'\n');writeFileSync(join(out,'ACCOUNTING_ROOT.public.pem'),root.pem);writeFileSync(join(out,'ACCOUNTING_REFERENCE.json'),JSON.stringify(minimum)+'\n');writeFileSync(join(out,'ADVERSARIAL-0001.json'),JSON.stringify(root.signed({schema:'CHX009R-ADVERSARIAL-1',simulated:true,mutationsRejected:mutations.length,wrongSignerRejected:true,missingReferenceRejected:true,missingResultRejected:true,heldSimulatedTokens:40,realModelCalls:0,additionalRuntimeTokens:0}))+'\n');}
 }finally{await store.close();rmSync(dir,{recursive:true,force:true});}
});

test('el verificador independiente rechaza grants válidos pero insuficientes o ligados a otra misión',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-verifier-grant-')),root=key(),human=key(),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'references'),fingerprint(root.pem));
 try{
  const policy:Policy={kind:'ai-policy',version:1,ledgerId:'grant-boundary',provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'simulated-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:1000,expiresAt:Date.now()+60000};
  const engine=new Conscience(store,'grant-boundary',root.pem,{id:'llama-cpp',endpoint:policy.endpoint,async generate(){throw new Error('simulated lost receipt');}});
  await engine.initialize(root.signed(policy));
  const grant={kind:'ai-grant' as const,missionId:'CONSCIENCIA-BOUNDARY',policyHash:digest(policy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:policy.expiresAt-1,nonce:randomUUID()};
  await engine.authorize(human.signed(grant));
  await engine.infer({id:'boundary-call',missionId:grant.missionId,agentId:'CHX-11',evidence:{id:'FIX-BOUNDARY',text:'mock only'}});
  const proof=await engine.evidence(root.signed),minimum=await store.reference('grant-boundary');
  const forge=(changes:Partial<typeof grant>)=>{
   const payload=structuredClone(proof.payload),mission=payload.state.missions[grant.missionId]!;
   mission.grant=human.signed({...mission.grant.payload,...changes});
   const{events:_events,stateHash:_stateHash,...projection}=payload.state;
   payload.state.stateHash=digest(projection);
   const point={...minimum,stateHash:digest(payload.state)};
   payload.integrity=point;
   return{proof:root.signed(payload),point};
  };
  const underMission=forge({tokenLimit:1,perAgentLimit:40});
  assert.throws(()=>verifyAccountingEvidence(underMission.proof,root.pem,underMission.point),'must reject reservation above signed mission budget');
  const underAgent=forge({tokenLimit:40,perAgentLimit:1});
  assert.throws(()=>verifyAccountingEvidence(underAgent.proof,root.pem,underAgent.point),'must reject reservation above signed agent budget');
  const wrongMission=forge({missionId:'CONSCIENCIA-OTHER'});
  assert.throws(()=>verifyAccountingEvidence(wrongMission.proof,root.pem,wrongMission.point),'must reject a grant bound to another mission');
  const invalidPolicy=structuredClone(proof.payload),invalidPolicyPayload={...invalidPolicy.state.policy.payload,maxCalls:0};
  invalidPolicy.state.policy=root.signed(invalidPolicyPayload);
  const boundMission=invalidPolicy.state.missions[grant.missionId]!;
  boundMission.grant=human.signed({...boundMission.grant.payload,policyHash:digest(invalidPolicyPayload)});
  const{events:_events,stateHash:_stateHash,...projection}=invalidPolicy.state;
  invalidPolicy.state.stateHash=digest(projection);
  const invalidPolicyPoint={...minimum,stateHash:digest(invalidPolicy.state)};
  invalidPolicy.integrity=invalidPolicyPoint;
  assert.throws(()=>verifyAccountingEvidence(root.signed(invalidPolicy),root.pem,invalidPolicyPoint),'must reject an invalid root-signed policy');
 }finally{await store.close();rmSync(dir,{recursive:true,force:true});}
});

test('el verificador independiente valida tipo, modelo y nonce de la evidencia de conciliacion',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-verifier-reconciliation-')),root=key(),human=key(),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'references'),fingerprint(root.pem));
 try{
  const policy:Policy={kind:'ai-policy',version:1,ledgerId:'reconciliation-boundary',provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'simulated-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:1000,expiresAt:Date.now()+60000};
  const engine=new Conscience(store,'reconciliation-boundary',root.pem,{id:'llama-cpp',endpoint:policy.endpoint,async generate(){throw new Error('simulated lost receipt');}});
  await engine.initialize(root.signed(policy));
  const grant={kind:'ai-grant' as const,missionId:'CONSCIENCIA-RECONCILE',policyHash:digest(policy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:policy.expiresAt-1,nonce:randomUUID()};
  await engine.authorize(human.signed(grant));
  const request={id:'reconcile-call',missionId:grant.missionId,agentId:'CHX-11',evidence:{id:'FIX-RECONCILE',text:'mock only'}};
  await engine.infer(request);
  const evidence:UsageEvidence={kind:'usage-evidence',callId:request.id,requestHash:digest(request),model:policy.model,type:'receipt',usage:{inputTokens:10,outputTokens:1},receiptHash:digest('synthetic receipt')};
  const justificationHash=digest('synthetic human justification');
  const command={kind:'reconcile' as const,callId:request.id,evidence:human.signed(evidence),justificationHash,nonce:randomUUID()};
  await engine.reconcile(human.signed(command));
  const original=await engine.evidence(root.signed),minimum=await store.reference('reconciliation-boundary');
  assert.equal(verifyAccountingEvidence(original,root.pem,minimum).knownTokens,11);
  const forge=(changes:Partial<typeof evidence>,commandChanges:Record<string,unknown>={})=>{
   const payload=structuredClone(original.payload),state=payload.state;
   const signedEvidence=human.signed({...evidence,...changes});
   state.reconciliations![0]=human.signed({...command,...commandChanges,evidence:signedEvidence});
   const entry=state.accounting!.entries.find(item=>item.kind==='reconciliation'&&item.callId===request.id)!;
   entry.evidenceHash=digest([signedEvidence,justificationHash]);
   let previous='ROOT';
   for(const item of state.accounting!.entries){
    const{hash:_hash,...body}=item;
    item.previous=previous;
    item.hash=digest({...body,previous});
    previous=item.hash;
   }
   const{events:_events,stateHash:_stateHash,...projection}=state;
   state.stateHash=digest(projection);
   const point={...minimum,stateHash:digest(state)};
   payload.integrity=point;
   return{proof:root.signed(payload),point};
  };
  const falseNotStarted=forge({type:'not-started'});
  assert.throws(()=>verifyAccountingEvidence(falseNotStarted.proof,root.pem,falseNotStarted.point),'must reject positive usage labelled not-started');
  const wrongModel=forge({model:'different-model'});
  assert.throws(()=>verifyAccountingEvidence(wrongModel.proof,root.pem,wrongModel.point),'must reject a receipt for a different model');
  const missingNonce=forge(evidence,{nonce:'missing-from-state'});
  assert.throws(()=>verifyAccountingEvidence(missingNonce.proof,root.pem,missingNonce.point),'must reject reconciliation whose nonce is not in the state');
  const reusedGrantNonce=forge(evidence,{nonce:grant.nonce});
  assert.throws(()=>verifyAccountingEvidence(reusedGrantNonce.proof,root.pem,reusedGrantNonce.point),'must reject nonce reuse between a grant and reconciliation');
  const wrongTerminal=structuredClone(original.payload),terminalState=wrongTerminal.state;
  terminalState.calls[request.id]!.status='indeterminate';
  const{events:_events,stateHash:_stateHash,...terminalProjection}=terminalState;
  terminalState.stateHash=digest(terminalProjection);
  const terminalPoint={...minimum,stateHash:digest(terminalState)};
  wrongTerminal.integrity=terminalPoint;
  assert.throws(()=>verifyAccountingEvidence(root.signed(wrongTerminal),root.pem,terminalPoint),'must reject a reconciled call left indeterminate');
 }finally{await store.close();rmSync(dir,{recursive:true,force:true});}
});

test('el verificador independiente rechaza salidas firmadas con campos fuera del contrato',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-verifier-output-')),root=key(),human=key(),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'references'),fingerprint(root.pem));
 try{
  const policy:Policy={kind:'ai-policy',version:1,ledgerId:'output-boundary',provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'simulated-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:1000,expiresAt:Date.now()+60000};
  const engine=new Conscience(store,'output-boundary',root.pem,{id:'llama-cpp',endpoint:policy.endpoint,async generate(request){return{model:request.model,text:JSON.stringify({agentId:request.agentId,label:'routine',summary:'synthetic',evidenceIds:[request.evidence.id]}),inputTokens:10,outputTokens:1,finishReason:'stop'};}});
  await engine.initialize(root.signed(policy));
  const grant={kind:'ai-grant' as const,missionId:'CONSCIENCIA-OUTPUT',policyHash:digest(policy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:policy.expiresAt-1,nonce:randomUUID()};
  await engine.authorize(human.signed(grant));
  await engine.infer({id:'output-call',missionId:grant.missionId,agentId:'CHX-11',evidence:{id:'FIX-OUTPUT',text:'mock only'}});
  const original=await engine.evidence(root.signed),minimum=await store.reference('output-boundary');
  assert.equal(verifyAccountingEvidence(original,root.pem,minimum).knownTokens,11);
  const forged=structuredClone(original.payload),state=forged.state,receipt=state.calls['output-call']!;
  receipt.output={...receipt.output!,tools:['shell']} as NonNullable<typeof receipt.output>;
  receipt.outputDigest=digest(receipt.output);
  const{events:_events,stateHash:_stateHash,...projection}=state;
  state.stateHash=digest(projection);
  const point={...minimum,stateHash:digest(state)};
  forged.integrity=point;
  assert.throws(()=>verifyAccountingEvidence(root.signed(forged),root.pem,point),'must reject additional output capability fields');
 }finally{await store.close();rmSync(dir,{recursive:true,force:true});}
});
test('el verificador independiente rechaza falso no-iniciado y recibos con componentes cero',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'chx-verifier-usage-boundary-')),root=key(),human=key(),raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'references'),fingerprint(root.pem));
 const makePolicy=(ledgerId:string):Policy=>({kind:'ai-policy',version:1,ledgerId,provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'simulated-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:1000,expiresAt:Date.now()+60000});
 const forge=(proof:SignedAIProof,minimum:IntegrityPoint,mutate:(state:State)=>void)=>{
  const payload=structuredClone(proof.payload),state=payload.state;
  mutate(state);
  let previous='ROOT';
  for(let i=0;i<state.accounting!.entries.length;i++){
   const entry=state.accounting!.entries[i]!;
   entry.seq=i+1;entry.previous=previous;
   const{hash:_hash,...body}=entry;
   entry.hash=digest(body);previous=entry.hash;
  }
  const{events:_events,stateHash:_stateHash,...projection}=state;
  state.stateHash=digest(projection);
  const point={...minimum,stateHash:digest(state)};
  payload.integrity=point;
  return{proof:root.signed(payload),point};
 };
 try{
  const holdPolicy=makePolicy('false-not-started');
  const holdEngine=new Conscience(store,holdPolicy.ledgerId,root.pem,{id:'llama-cpp',endpoint:holdPolicy.endpoint,async generate(){throw new Error('simulated lost receipt');}});
  await holdEngine.initialize(root.signed(holdPolicy));
  const holdGrant={kind:'ai-grant' as const,missionId:'CONSCIENCIA-FALSE-START',policyHash:digest(holdPolicy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:holdPolicy.expiresAt-1,nonce:randomUUID()};
  await holdEngine.authorize(human.signed(holdGrant));
  await holdEngine.infer({id:'false-start-call',missionId:holdGrant.missionId,agentId:'CHX-11',evidence:{id:'FIX-FALSE-START',text:'mock only'}});
  const holdProof=await holdEngine.evidence(root.signed),holdMinimum=await store.reference(holdPolicy.ledgerId);
  const falseNotStarted=forge(holdProof,holdMinimum,state=>{
   state.accounting!.entries.splice(1,1);
   const entry=state.accounting!.entries.at(-1)!;
   entry.kind='error';entry.reason='proven-not-started';entry.usage={inputTokens:10,outputTokens:1};
   const call=state.calls['false-start-call']!;call.attempted=false;call.status='cancelled';call.usage={inputTokens:10,outputTokens:1};
  });
  assert.throws(()=>verifyAccountingEvidence(falseNotStarted.proof,root.pem,falseNotStarted.point),'must reject positive usage recorded as proven-not-started');

  const receiptPolicy=makePolicy('zero-component-receipt');
  const receiptEngine=new Conscience(store,receiptPolicy.ledgerId,root.pem,{id:'llama-cpp',endpoint:receiptPolicy.endpoint,async generate(request){return{model:request.model,text:JSON.stringify({agentId:request.agentId,label:'routine',summary:'synthetic',evidenceIds:[request.evidence.id]}),inputTokens:10,outputTokens:1,finishReason:'stop'};}});
  await receiptEngine.initialize(root.signed(receiptPolicy));
  const receiptGrant={kind:'ai-grant' as const,missionId:'CONSCIENCIA-ZERO-COMPONENT',policyHash:digest(receiptPolicy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:receiptPolicy.expiresAt-1,nonce:randomUUID()};
  await receiptEngine.authorize(human.signed(receiptGrant));
  await receiptEngine.infer({id:'zero-component-call',missionId:receiptGrant.missionId,agentId:'CHX-11',evidence:{id:'FIX-ZERO-COMPONENT',text:'mock only'}});
  const receiptProof=await receiptEngine.evidence(root.signed),receiptMinimum=await store.reference(receiptPolicy.ledgerId);
  const zeroComponent=forge(receiptProof,receiptMinimum,state=>{
   const usage={inputTokens:0,outputTokens:1};
   state.accounting!.entries.at(-1)!.usage=usage;
   state.calls['zero-component-call']!.usage=usage;
  });
  assert.throws(()=>verifyAccountingEvidence(zeroComponent.proof,root.pem,zeroComponent.point),'must reject zero input tokens in a provider receipt');
 }finally{await store.close();rmSync(dir,{recursive:true,force:true});}
});
