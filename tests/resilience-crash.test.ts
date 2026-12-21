import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import {canonical,digest,fingerprint,type Signed} from '../src/genesis/model.js';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {Conscience,type Policy} from '../src/conscience/engine.js';
import {verifyAccountingEvidence} from '../src/resilience/verify.js';
function key(){const k=generateKeyPairSync('ed25519');return{pem:k.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T):Signed<T>=>({payload,signature:sign(null,Buffer.from(canonical(payload)),k.privateKey).toString('base64')})};}
test('terminación abrupta antes/después de intento y antes de recibo conserva reserva, referencia y no repite llamadas',async()=>{
 for(const stage of ['reservation','attempt','receipt']){
  const dir=mkdtempSync(join(tmpdir(),'chx-crash-')),root=key(),human=key();let raw=new SQLiteStore(join(dir,'state.sqlite')),store=new IntegrityStore(raw,join(dir,'reference'),fingerprint(root.pem));
  const mock={id:'llama-cpp' as const,endpoint:'http://127.0.0.1:11435',async generate(){throw new Error('No volver a llamar después de recuperar');}};
  let child:ReturnType<typeof spawn>|undefined;
  try{
   const engine=new Conscience(store,'ai',root.pem,mock),policy:Policy={kind:'ai-policy',version:1,ledgerId:'ai',provider:'llama-cpp',endpoint:mock.endpoint,model:'simulated-only',authorityPublicKey:human.pem,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:20000,expiresAt:Date.now()+60000};
   await engine.initialize(root.signed(policy));const missionId='CONSCIENCIA-CRASH';await engine.authorize(human.signed({kind:'ai-grant',missionId,policyHash:digest(policy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:policy.expiresAt-1,nonce:randomUUID()}));
   const request={id:'crash-call',missionId,agentId:'CHX-11',evidence:{id:'FIX-CRASH',text:'simulated local test'}};writeFileSync(join(dir,'public-input.json'),JSON.stringify({root:root.pem,request}));await store.close();
   child=spawn(process.execPath,['dist/tests/helpers/accounting-crash.js',dir,stage],{windowsHide:true,stdio:'ignore'});const done=new Promise(resolve=>child!.once('exit',resolve));
   for(let n=0;n<200&&!existsSync(join(dir,'crash-ready.json'));n++){if(child.exitCode!==null)break;await pause(20);}
   assert.equal(existsSync(join(dir,'crash-ready.json')),true);child.kill('SIGKILL');await done;
   raw=new SQLiteStore(join(dir,'state.sqlite'));store=new IntegrityStore(raw,join(dir,'reference'),fingerprint(root.pem));const recovered=new Conscience(store,'ai',root.pem,mock);
   // Recovery is an explicit signed state transition; reports must not repair prepared references.
   await recovered.control(human.signed({kind:'recover',missionId,nonce:randomUUID()}));assert.equal((await recovered.report(missionId)).heldTokens,40);
   const proof=await recovered.evidence(root.signed),minimum=await store.reference('ai');assert.equal(verifyAccountingEvidence(proof,root.pem,minimum).unknownCalls,1);
   assert.equal((await recovered.infer(request)).status,'indeterminate');await assert.rejects(recovered.infer({...request,id:'other'}));
  }finally{child?.kill();try{await raw.close();}catch{}rmSync(dir,{recursive:true,force:true});}
 }
});
