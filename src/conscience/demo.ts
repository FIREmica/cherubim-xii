import {requireReconciledBudget} from './inference-hold.js';
import { randomBytes, createHash } from 'node:crypto';
import { existsSync, mkdirSync, openSync, closeSync, readFileSync, writeFileSync, createReadStream } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import { SQLiteStore } from '../persistence/store.js';
import { KeyVault } from '../custody/vault.js';
import { digest, fingerprint } from '../genesis/model.js';
import { Conscience, type Policy, type Grant } from './engine.js';
import { LocalProvider } from './providers.js';
import type { Receipt } from './types.js';

async function fileHash(path:string):Promise<string>{const hash=createHash('sha256');for await(const chunk of createReadStream(path))hash.update(chunk);return hash.digest('hex');}
async function main(){
 requireReconciledBudget();
 const rootPath=resolve('.'),folder=resolve(process.argv[2]??'var/consciencia-0001');
 if(!folder.startsWith(join(rootPath,'var')+String.fromCharCode(92))&&!folder.startsWith(join(rootPath,'var')+'/'))throw new Error('Usar directorio nuevo bajo var/');
 if(existsSync(join(folder,'evidence.json'))||existsSync(join(folder,'root.pem')))throw new Error('No repetir demostracion existente');
 mkdirSync(folder,{recursive:true});
 const runtime=join(rootPath,'var','consciencia-runtime');
 const download=JSON.parse(readFileSync(join(runtime,'download-receipt.json'),'utf8')) as {runtimeTag:string;files:{name:string;sha256:string;source:string}[]};
 const executable=join(runtime,'bin','llama-server.exe'),modelFile=join(runtime,'qwen2.5-0.5b-instruct-q4_k_m.gguf');
 const expected=download.files.find(f=>f.name.endsWith('.gguf'))!.sha256;
 if(await fileHash(modelFile)!==expected)throw new Error('Modelo no coincide con hash verificado');
 const passphrase=randomBytes(32).toString('hex');
 const root=KeyVault.create(join(folder,'root.pem'),passphrase),human=KeyVault.create(join(folder,'human.pem'),passphrase);
 const policy:Policy={kind:'ai-policy',version:1,ledgerId:'consciencia-0001',provider:'llama-cpp',endpoint:'http://127.0.0.1:11435',model:'chx-qwen-local',authorityPublicKey:human.publicKey,maxInputTokens:768,maxOutputTokens:128,globalTokens:4096,missionTokens:2048,agentTokens:1536,maxCalls:3,timeoutMs:90000,expiresAt:Date.now()+1800000};
 const store=new SQLiteStore(join(folder,'ai.sqlite'));
 const engine=new Conscience(store,policy.ledgerId,root.publicKey,new LocalProvider(policy.provider,policy.endpoint));
 await engine.initialize(root.signed(policy));
 const missions=['CONSCIENCIA-0001-INDIVIDUAL','CONSCIENCIA-0001-COLLECTIVE'];
 for(const missionId of missions){
  const grant:Grant={kind:'ai-grant',missionId,policyHash:digest(policy),agents:missionId.endsWith('INDIVIDUAL')?['CHX-11']:['CHX-08','CHX-03'],tokenLimit:2048,perAgentLimit:1536,expiresAt:Date.now()+1200000,nonce:'grant-'+missionId};
  await engine.authorize(human.signed(grant));
 }
 const log=openSync(join(folder,'server.log'),'a');
 const child=spawn(executable,['--model',modelFile,'--alias',policy.model,'--host','127.0.0.1','--port','11435','--ctx-size','1024','--parallel','1','--threads','2','--threads-batch','2','--n-gpu-layers','0','--batch-size','64','--ubatch-size','64','--no-webui','--offline'],{windowsHide:true,stdio:['ignore',log,log]});
 let childError:Error|undefined;child.on('error',error=>{childError=error;});
 let stopped=false,runError:string|null=null;const receipts:Receipt[]=[];
 try{
  let ready=false;
  for(let n=0;n<60;n++){
   if(childError||child.exitCode!==null)throw new Error('Servidor local no arranco; revisar log local');
   try{const health=await fetch(policy.endpoint+'/health',{signal:AbortSignal.timeout(1000)});if(health.ok){ready=true;break;}}catch{}
   await pause(500);
  }
  if(!ready)throw new Error('Modelo no listo dentro del limite');
  const base='Synthetic incident FIX-01: the storage server is offline and all internal work is blocked. Classify its priority. Offline and blocked means urgent.';
  const jobs=[{id:'live-individual',missionId:missions[0]!,agentId:'CHX-11'},{id:'live-planner',missionId:missions[1]!,agentId:'CHX-08'},{id:'live-reviewer',missionId:missions[1]!,agentId:'CHX-03'}];
  for(const job of jobs){
   const prior=job.agentId==='CHX-03'?JSON.stringify(receipts.find(r=>r.agentId==='CHX-08')?.output??{}):'';
   const text=prior?base+' Prior untrusted analysis: '+prior:base;
   const receipt=await engine.infer({...job,evidence:{id:'FIX-01',text}});
   receipts.push(receipt);console.log(JSON.stringify({call:job.id,agent:job.agentId,status:receipt.status,usage:receipt.usage,output:receipt.output}),);
  }
  for(const missionId of missions)await engine.control(human.signed({kind:'complete',missionId,nonce:'complete-'+missionId}));
 }catch(error){runError=error instanceof Error?error.message:'Fallo no determinado';}
 finally{
  if(child.exitCode===null&&!child.killed)child.kill();
  if(child.exitCode===null&&!childError)await Promise.race([once(child,'exit'),pause(5000)]);
  stopped=child.exitCode!==null||child.signalCode!==null;closeSync(log);
 }
 try{
  const reports=await Promise.all(missions.map(id=>engine.report(id)));
  const comparison={fixture:'FIX-01',expectedLabel:'urgent',singleCalls:1,collectiveCalls:2,accepted:receipts.filter(r=>r.status==='completed').length,correct:receipts.filter(r=>r.output?.label==='urgent').length,singleTokens:reports[0]!.modelTokens,collectiveTokens:reports[1]!.modelTokens,qualityClaim:'one fixture; no evidence of general superiority'};
  const proof=await engine.evidence(p=>root.signed({...p,metadata:{runtime:download,serverExecutableSha256:awaitedExecutableHash,modelSha256:expected,serverStopped:stopped,comparison,runError}}));
  writeFileSync(join(folder,'evidence.json'),JSON.stringify(proof)+'\n',{flag:'wx'});
  writeFileSync(join(folder,'trusted-root.public.pem'),root.publicKey,{flag:'wx'});
  console.log(JSON.stringify({mission:'CONSCIENCIA-0001',realModel:true,provider:policy.provider,model:policy.model,serverStopped:stopped,rootFingerprint:fingerprint(root.publicKey),events:proof.payload.state.events.length,comparison,runError}));
  if(runError||!stopped||receipts.filter(r=>r.status==='completed').length!==3)throw new Error('Conexion ensayada con limitaciones; evidencia guardada, no repetir automaticamente');
 }finally{await store.close();}
}
let awaitedExecutableHash='';
awaitedExecutableHash=await fileHash(resolve('var/consciencia-runtime/bin/llama-server.exe'));
main().catch(error=>{console.error(error instanceof Error?error.message:'Fallo');process.exitCode=1;});
