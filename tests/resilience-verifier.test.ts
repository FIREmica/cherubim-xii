import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {Conscience,type Policy} from '../src/conscience/engine.js';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {verifyAccountingEvidence} from '../src/resilience/verify.js';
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
