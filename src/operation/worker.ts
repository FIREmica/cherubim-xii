import {OperationalEden} from '../mandatum/operational.js';
import {IntegrityStore} from '../persistence/integrity.js';
import {fingerprint} from '../genesis/model.js';
import{readFileSync,realpathSync}from'node:fs';
import{join,sep}from'node:path';
import{randomUUID}from'node:crypto';
import{performance}from'node:perf_hooks';
import{setTimeout as pause}from'node:timers/promises';
import{SQLiteStore}from'../persistence/store.js';
import{KeyVault}from'../custody/vault.js';
import{OperationQueue,type WorkerCommand}from'./queue.js';
import{FileStop}from'./stop.js';
import{executeCollectiveSpec,executeSpec,EDEN_VALIDATION_JOB}from'./tasks.js';
import {Mandatum} from '../mandatum/engine.js';
import{Memory}from'../memory/engine.js';
import type{CollectiveMemoryFact}from'../collective/tools.js';
import {Council} from '../council/engine.js';
import {edenMemoryStoreId} from '../eden/memory.js';
export interface Bootstrap{directory:string;database:'operation.sqlite'|'console.sqlite';queueId:string;workerId:string;passphrase:string;holdMs?:number;maxRunMs?:number;jobId?:string}
async function main(){
 let input='';for await(const chunk of process.stdin){input+=String(chunk);if(input.length>16384)throw new Error('Bootstrap excede límite');}const b=JSON.parse(input) as Bootstrap;
 const directory=realpathSync(b.directory);if(!directory.startsWith(realpathSync('var')+sep)||!['operation.sqlite','console.sqlite'].includes(b.database)||!/^[a-z0-9-]{1,64}$/.test(b.workerId)||!/^[a-zA-Z0-9-]{1,80}$/.test(b.queueId))throw new Error('Bootstrap fuera del proyecto');
 const root=readFileSync(join(directory,'operation-root.public.pem'),'utf8'),key=KeyVault.open(join(directory,'workers',b.workerId+'.pem'),b.passphrase);b.passphrase='';input='';
 const raw=new SQLiteStore(join(directory,b.database)),store=b.database==='console.sqlite'?new IntegrityStore(raw,join(directory,'integrity-reference'),fingerprint(root)):raw,queue=new OperationQueue(store,b.queueId,root,new FileStop(join(directory,'operation-stop',b.queueId)));
 try{
 const initial=await queue.snapshot(),policy=initial.policy.payload;
 if((b.jobId!==undefined&&!/^[A-Za-z0-9-]{1,80}$/.test(b.jobId))||!initial.workers[b.workerId]||initial.workers[b.workerId]!.registration.payload.publicKey!==key.publicKey||!Number.isSafeInteger(b.holdMs??0)||(b.holdMs??0)<0||(b.holdMs??0)>2000||((b.holdMs??0)>0&&!policy.testMode))throw new Error('Trabajador no registrado o fallo no autorizado');
 if(!Number.isSafeInteger(b.maxRunMs??1800000)||(b.maxRunMs??1800000)<1||(b.maxRunMs??1800000)>1800000)throw new Error('Tiempo de trabajador fuera de alcance');
 const start=performance.now(),deadline=Math.min(b.maxRunMs??1800000,policy.endsAt-Date.now());let idleStart=performance.now();
 const command=(kind:WorkerCommand['kind'],jobId='',fence=0):WorkerCommand=>({kind,workerId:b.workerId,jobId,fence,nonce:randomUUID()});
  while(performance.now()-start<deadline){
   let claim;try{claim=await queue.claim(key.signed(command('claim',b.jobId??'')));}catch{console.log(JSON.stringify({stopped:true}));break;}
   if(!claim){const s=await queue.snapshot(),pending=b.jobId?s.jobs[b.jobId]&&['queued','running'].includes(s.jobs[b.jobId]!.status):Object.values(s.jobs).some(j=>['queued','running'].includes(j.status));if(!pending||performance.now()-idleStart>3000)break;await pause(100);continue;}
   idleStart=performance.now();console.log(JSON.stringify({claimed:claim.spec.id,fence:claim.fence,pid:process.pid}));
   let heartbeatTimer:NodeJS.Timeout|undefined;
   try{
    const holdStart=performance.now();do{await queue.heartbeat(key.signed(command('heartbeat',claim.spec.id,claim.fence)));console.log(JSON.stringify({heartbeat:claim.spec.id,fence:claim.fence}));if(performance.now()-holdStart>=(b.holdMs??0))break;await pause(Math.max(50,Math.floor(policy.leaseMs/3)));}while(performance.now()-start<deadline);
   heartbeatTimer=setInterval(()=>{void queue.heartbeat(key.signed(command('heartbeat',claim.spec.id,claim.fence))).catch(()=>{});},Math.max(250,Math.floor(policy.leaseMs/3)));
    if(claim.spec.kind==='eden-diagnostic'){
     if(policy.testMode||!(store instanceof IntegrityStore)||b.database!=='console.sqlite')throw Error('EDEN operational scope');
     const config=JSON.parse(readFileSync(join(directory,'public.json'),'utf8'));if(typeof config.humanPublic!=='string')throw Error('Human anchor absent');
     try{await new OperationalEden(store,root,config.humanPublic).run(b.queueId,b.workerId,claim.fence,key.signed.bind(key));}catch(error){await queue.reconcileEden().catch(()=>{});throw error;}
     if(heartbeatTimer)clearInterval(heartbeatTimer);console.log(JSON.stringify({edenSubmitted:claim.spec.id,fence:claim.fence}));break;
    }
    if(claim.spec.id===EDEN_VALIDATION_JOB){
     if(!policy.testMode||!(store instanceof IntegrityStore)||b.database!=='console.sqlite')throw Error('EDEN validation only');
     const config=JSON.parse(readFileSync(join(directory,'public.json'),'utf8')) as {humanPublic?:unknown};
     if(typeof config.humanPublic!=='string')throw Error('Human anchor absent');
     const m=new Mandatum(store,root,config.humanPublic);
     await m.runValidationWorker(b.queueId,b.workerId,claim.fence,key.publicKey,key.signed.bind(key));
     if(heartbeatTimer)clearInterval(heartbeatTimer);
     console.log(JSON.stringify({validationSubmitted:claim.spec.id,fence:claim.fence}));
     // No complete(), report, memory admission or subsequent claim. Human
     // publication of the signed candidate is a separate guarded transition.
     break;
    }
    let result;
    if(claim.spec.kind==='collective-mission'){
     if(claim.spec.council)await new Council(store,claim.spec.council.ledgerId,root).assertExecution(claim.spec.council,claim.spec.collectivePlan,policy.repository,policy.storeId);
     const config=JSON.parse(readFileSync(join(directory,'public.json'),'utf8')) as {humanPublic?:unknown};
     if(typeof config.humanPublic!=='string')throw new Error('Ancla de memoria ausente');
     const memoryStoreId=claim.spec.kind==='collective-mission'&&claim.spec.eden?edenMemoryStoreId(claim.spec.eden.organizationId):'console-memory';
     const memoryState=await new Memory(store,memoryStoreId,config.humanPublic).snapshot();
     const facts:CollectiveMemoryFact[]=memoryState.records.filter((r):r is typeof r&{confidence:'verified'|'reviewed'}=>r.scope==='collective'&&r.status==='valid'&&(r.confidence==='verified'||r.confidence==='reviewed')).map(r=>({id:r.id,scope:'collective',confidence:r.confidence,fact:r.fact,sourceHash:r.source.digest}));
     // Presupuesto bloqueado: nunca arrancar proveedor ni reutilizar grants históricos.
     result=await executeCollectiveSpec(claim.spec,policy.repository,facts,null,async(task,status,resultHash)=>{await queue.progress(key.signed({...command('progress',claim.spec.id,claim.fence),progress:{taskId:task.id,agentId:task.agentId,status,startedAt:null,completedAt:null,resultHash}}));});
     if(claim.spec.council)await new Council(store,claim.spec.council.ledgerId,root).assertExecution(claim.spec.council,claim.spec.collectivePlan,policy.repository,policy.storeId);
    }else result=executeSpec(claim.spec,policy.repository);
    await queue.complete(key.signed({...command('complete',claim.spec.id,claim.fence),result}));if(heartbeatTimer)clearInterval(heartbeatTimer);console.log(JSON.stringify({completed:claim.spec.id,fence:claim.fence}));
   }catch{if(heartbeatTimer)clearInterval(heartbeatTimer);console.log(JSON.stringify({discarded:claim.spec.id}));break;}
  }
 }finally{await store.close();}
}
// Sin Codex, servidor de red, scheduler, variables de proveedor o permisos de shell.
main().catch(()=>{console.error('Trabajador detenido: bootstrap o estado no válido');process.exitCode=1;});
