import{readFileSync,realpathSync,existsSync}from'node:fs';
import{join,sep}from'node:path';
import{randomUUID}from'node:crypto';
import{performance}from'node:perf_hooks';
import{setTimeout as pause}from'node:timers/promises';
import{SQLiteStore}from'../persistence/store.js';
import{KeyVault}from'../custody/vault.js';
import{OperationQueue,type WorkerCommand}from'./queue.js';
import{FileStop}from'./stop.js';
import{executeCollectiveSpec,executeSpec}from'./tasks.js';
import{Memory}from'../memory/engine.js';
import type{CollectiveMemoryFact}from'../collective/tools.js';
import{verifyAIProof}from'../conscience/rules.js';
import type{SignedAIProof}from'../conscience/types.js';
export interface Bootstrap{directory:string;database:'operation.sqlite'|'console.sqlite';queueId:string;workerId:string;passphrase:string;holdMs?:number}
async function main(){
 let input='';for await(const chunk of process.stdin){input+=String(chunk);if(input.length>16384)throw new Error('Bootstrap excede límite');}const b=JSON.parse(input) as Bootstrap;
 const directory=realpathSync(b.directory);if(!directory.startsWith(realpathSync('var')+sep)||!['operation.sqlite','console.sqlite'].includes(b.database)||!/^[a-z0-9-]{1,64}$/.test(b.workerId)||!/^[a-zA-Z0-9-]{1,80}$/.test(b.queueId))throw new Error('Bootstrap fuera del proyecto');
 const root=readFileSync(join(directory,'operation-root.public.pem'),'utf8'),key=KeyVault.open(join(directory,'workers',b.workerId+'.pem'),b.passphrase);b.passphrase='';input='';
 const store=new SQLiteStore(join(directory,b.database)),queue=new OperationQueue(store,b.queueId,root,new FileStop(join(directory,'operation-stop',b.queueId)));
 try{
 const initial=await queue.snapshot(),policy=initial.policy.payload;
 if(!initial.workers[b.workerId]||initial.workers[b.workerId]!.registration.payload.publicKey!==key.publicKey||!Number.isSafeInteger(b.holdMs??0)||(b.holdMs??0)<0||(b.holdMs??0)>2000||((b.holdMs??0)>0&&!policy.testMode))throw new Error('Trabajador no registrado o fallo no autorizado');
 const start=performance.now(),deadline=Math.min(1800000,policy.endsAt-Date.now());let idleStart=performance.now();
 const command=(kind:WorkerCommand['kind'],jobId='',fence=0):WorkerCommand=>({kind,workerId:b.workerId,jobId,fence,nonce:randomUUID()});
  while(performance.now()-start<deadline){
   let claim;try{claim=await queue.claim(key.signed(command('claim')));}catch{console.log(JSON.stringify({stopped:true}));break;}
   if(!claim){const s=await queue.snapshot();if(!Object.values(s.jobs).some(j=>['queued','running'].includes(j.status))||performance.now()-idleStart>3000)break;await pause(100);continue;}
   idleStart=performance.now();console.log(JSON.stringify({claimed:claim.spec.id,fence:claim.fence,pid:process.pid}));
   try{
    const holdStart=performance.now();do{await queue.heartbeat(key.signed(command('heartbeat',claim.spec.id,claim.fence)));console.log(JSON.stringify({heartbeat:claim.spec.id,fence:claim.fence}));if(performance.now()-holdStart>=(b.holdMs??0))break;await pause(Math.max(50,Math.floor(policy.leaseMs/3)));}while(performance.now()-start<deadline);
    let result;
    if(claim.spec.kind==='collective-mission'){
     const config=JSON.parse(readFileSync(join(directory,'public.json'),'utf8')) as {humanPublic?:unknown};
     if(typeof config.humanPublic!=='string')throw new Error('Ancla de memoria ausente');
     const memoryState=await new Memory(store,'console-memory',config.humanPublic).snapshot();
     const facts:CollectiveMemoryFact[]=memoryState.records.filter((r):r is typeof r&{confidence:'verified'|'reviewed'}=>r.scope==='collective'&&r.status==='valid'&&(r.confidence==='verified'||r.confidence==='reviewed')).map(r=>({id:r.id,scope:'collective',confidence:r.confidence,fact:r.fact,sourceHash:r.source.digest}));
    let liveEvidence:null|{evidence:string;tokens:number}=null;
    try{
     const proofPath=join(process.cwd(),'docs','evidence','CHX008-LIVE-0001.json');
     const keyPath=join(process.cwd(),'docs','evidence','CHX008_LIVE_ROOT.public.pem');
     if(existsSync(proofPath)&&existsSync(keyPath)){
      const proof=JSON.parse(readFileSync(proofPath,'utf8')) as SignedAIProof;
      if(verifyAIProof(proof,readFileSync(keyPath,'utf8'))){
       const known=Object.values(proof.payload.state.calls).reduce((sum,call)=>sum+(call.usage?call.usage.inputTokens+call.usage.outputTokens:0),0);
       liveEvidence={evidence:'CHX008-LIVE-0001',tokens:known};
      }
     }
    }catch{}
    result=await executeCollectiveSpec(claim.spec,policy.repository,facts,liveEvidence);
    }else result=executeSpec(claim.spec,policy.repository);
    await queue.complete(key.signed({...command('complete',claim.spec.id,claim.fence),result}));console.log(JSON.stringify({completed:claim.spec.id,fence:claim.fence}));
   }catch{console.log(JSON.stringify({discarded:claim.spec.id}));break;}
  }
 }finally{await store.close();}
}
// Sin Codex, servidor de red, scheduler, variables de proveedor o permisos de shell.
main().catch(()=>{console.error('Trabajador detenido: bootstrap o estado no válido');process.exitCode=1;});
