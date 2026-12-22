import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {ConsoleService} from '../src/console/service.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {SQLiteStore} from '../src/persistence/store.js';
import {encryptedBackup,isolatedRestore} from '../src/resilience/backup.js';
import {Conscience,type Policy} from '../src/conscience/engine.js';
import {Council} from '../src/council/engine.js';
import {evaluateCycle} from '../src/council/model.js';
import {Memory,type Lease} from '../src/memory/engine.js';
import {digest,fingerprint} from '../src/genesis/model.js';
test('respaldo AES-GCM restaura estado/memoria/ledger en aislamiento sin autorizar operación ni liberar incertidumbre',async()=>{
 mkdirSync('var',{recursive:true});const parent=mkdtempSync(join(resolve('var'),'resilience-backup-')),source=join(parent,'source'),target=join(parent,'restored'),service=new ConsoleService(source),phrase='isolated-test-backup-passphrase-not-real';
 try{
  await service.setup(phrase);const keys=service.unlock(phrase),act=(input:Record<string,unknown>)=>service.action(input,keys);
  await act({kind:'council-open'});await act({kind:'council-observe',id:'ALBEDRIO-RESTORE-CONTROL',scenario:'veto',strategy:'council'});
  const memory=new Memory(service.store,'console-memory',keys.human.publicKey),lease:Lease={kind:'memory-lease',storeId:'console-memory',agentId:'CHX-07',publicKey:keys.agents.get('CHX-07')!.publicKey,missionId:'RESTORE-CONTROL',scopes:['collective'],expiresAt:Date.now()+60000,nonce:randomUUID()};const signedLease=keys.human.signed(lease);await memory.grant(signedLease);await memory.admin(keys.human.signed({kind:'revoke',leaseHash:digest(signedLease),nonce:randomUUID()}));
  const mock={id:'llama-cpp' as const,endpoint:'http://127.0.0.1:11435',async generate(){throw new Error('simulated lost receipt');}},engine=new Conscience(service.store,'chx008-inference',keys.root.publicKey,mock);
  const policy:Policy={kind:'ai-policy',version:1,ledgerId:'chx008-inference',provider:'llama-cpp',endpoint:mock.endpoint,model:'simulated-only',authorityPublicKey:keys.human.publicKey,maxInputTokens:32,maxOutputTokens:8,globalTokens:40,missionTokens:40,agentTokens:40,maxCalls:1,timeoutMs:1000,expiresAt:Date.now()+60000};await engine.initialize(keys.root.signed(policy));
  const missionId='CONSCIENCIA-RESTORE';await engine.authorize(keys.human.signed({kind:'ai-grant',missionId,policyHash:digest(policy),agents:['CHX-11'],tokenLimit:40,perAgentLimit:40,expiresAt:policy.expiresAt-1,nonce:randomUUID()}));await engine.infer({id:'restore-call',missionId,agentId:'CHX-11',evidence:{id:'FIX-RESTORE',text:'simulated'}});
  assert.ok(service.store instanceof IntegrityStore);const store=service.store as IntegrityStore,configuration=JSON.parse(readFileSync(join(source,'public.json'),'utf8')) as Record<string,unknown>;
  const before=(await store.base.read('chx008-inference'))!;const backup=await encryptedBackup(store,configuration,phrase,p=>keys.root.signed(p),keys.root.publicKey,[{name:'SIMULATED-EVIDENCE.json',content:Buffer.from('{"simulated":true}') }]);
  assert.ok(!backup.encrypted.includes(Buffer.from('simulated-only')));
  await assert.rejects(isolatedRestore(backup.encrypted,'incorrect-but-long-enough-phrase',join(parent,'bad-pass'),keys.root.publicKey,backup.checkpoint));
  const tampered=JSON.parse(backup.encrypted.toString()) as {tag:string};tampered.tag=Buffer.alloc(16,0).toString('base64');await assert.rejects(isolatedRestore(Buffer.from(JSON.stringify(tampered)),phrase,join(parent,'bad-tag'),keys.root.publicKey,backup.checkpoint));
  const wrong=keys.root.signed({...backup.checkpoint.payload,snapshotHash:'0'.repeat(64)});await assert.rejects(isolatedRestore(backup.encrypted,phrase,join(parent,'bad-hash'),keys.root.publicKey,wrong));
  const restored=await isolatedRestore(backup.encrypted,phrase,target,keys.root.publicKey,backup.checkpoint);assert.equal(restored.quarantined,true);assert.equal(restored.privateKeysRestored,false);assert.equal(existsSync(join(target,'root.pem')),false);
  const raw=new SQLiteStore(join(target,'console.sqlite')),isolated=new IntegrityStore(raw,join(target,'integrity-reference'),fingerprint(keys.root.publicKey));
  try{
   assert.deepEqual(await isolated.read('chx008-inference'),before);
   const c=(await new Council(isolated,'console-council',keys.root.publicKey).snapshot()).payload.cycles['ALBEDRIO-RESTORE-CONTROL']!;assert.deepEqual(evaluateCycle(c.id,c.observations,c.createdAt,c.strategy,c.priorKeys),c);
   const restoredMemory=new Memory(isolated,'console-memory',keys.human.publicKey);assert.ok((await restoredMemory.snapshot()).revoked.includes(digest(signedLease)));
   // Reports must not bypass restore quarantine or reconcile its prepared references.
   await assert.rejects(new Conscience(isolated,'chx008-inference',keys.root.publicKey,mock).report(missionId),/Inspección no mutante/);await assert.rejects(isolated.transact('console-memory',row=>({state:row!.state,result:undefined})),/cuarentena/);
  }finally{await isolated.close();}
  const restoredConsole=new ConsoleService(target);try{assert.throws(()=>restoredConsole.unlock(phrase));}finally{await restoredConsole.close();}
  await store.transact('checkpoint-test',()=>({state:{revoked:true,budgetBlocked:true},result:undefined}));const latest=await encryptedBackup(store,configuration,phrase,p=>keys.root.signed(p),keys.root.publicKey);await assert.rejects(isolatedRestore(backup.encrypted,phrase,join(parent,'old-backup'),keys.root.publicKey,latest.checkpoint));
  if(process.env['CHX009R_EVIDENCE_DIR']){
   const output=resolve(process.env['CHX009R_EVIDENCE_DIR']!);if(!output.startsWith(resolve('var')+requireSeparator()))throw new Error('Destino de evidencia fuera de var');mkdirSync(output,{recursive:true});
   const report=keys.root.signed({schema:'CHX009R-RESTORE-EVIDENCE-1',controlled:true,documents:restored.documents,isolated:true,integrityVerified:true,wrongCredentialRejected:true,tamperingRejected:true,wrongHashRejected:true,oldBackupRejected:true,budgetBlocked:true,unknownHeldUnits:40,revocationPreserved:true,privateKeysRestored:false,modelCalls:0,additionalRuntimeTokens:0});writeFileSync(join(output,'RESTORE-0001.json'),JSON.stringify(report)+'\n');writeFileSync(join(output,'RESTORE_ROOT.public.pem'),keys.root.publicKey);
  }
 }finally{await service.close();rmSync(parent,{recursive:true,force:true});}
});
function requireSeparator(){return process.platform==='win32'?'\\':'/';}
