import{mkdirSync,existsSync,openSync,closeSync,writeFileSync,readFileSync,statSync}from'node:fs';
import{resolve,join}from'node:path';
import{randomBytes,randomUUID,createHash}from'node:crypto';
import{performance}from'node:perf_hooks';
import{setTimeout as pause}from'node:timers/promises';
import{SQLiteStore}from'../persistence/store.js';
import{KeyVault}from'../custody/vault.js';
import type{Certificate}from'../custody/types.js';
import{digest}from'../genesis/model.js';
import{OperationQueue,type Policy,type Grant,type WorkerCommand}from'./queue.js';
import{FileStop}from'./stop.js';
import{makeSpec,executeSpec,type StaticTaskKind}from'./tasks.js';
import{launchWorker}from'./runtime.js';
const targetState=()=>['CONSTITUTION.md','package.json'].map(path=>({path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex'),bytes:statSync(path).size,mtimeMs:statSync(path).mtimeMs}));
async function main(){
 const directory=resolve('var/operacion-0001');mkdirSync(directory,{recursive:true});closeSync(openSync(join(directory,'run.lock'),'wx'));
 const pass=randomBytes(32).toString('hex'),root=KeyVault.create(join(directory,'root.pem'),pass),human=KeyVault.create(join(directory,'human.pem'),pass),a=KeyVault.create(join(directory,'workers/a.pem'),pass),b=KeyVault.create(join(directory,'workers/b.pem'),pass);writeFileSync(join(directory,'operation-root.public.pem'),root.publicKey);
 const startedAt=Date.now(),monotonic=performance.now();let store=new SQLiteStore(join(directory,'operation.sqlite'));
 const stop=new FileStop(join(directory,'operation-stop','operation-0001')),queue=new OperationQueue(store,'operation-0001',root.publicKey,stop);
 const cert:Certificate={kind:'human-key',id:human.id,publicKey:human.publicKey,role:'human-supervisor',epoch:1,notBefore:startedAt-1000,notAfter:startedAt+180000,globalUnits:8};
 const policy:Policy={kind:'operation-policy',id:'OPERACION-0001',storeId:'operation-0001',repository:resolve('.'),opensAt:startedAt,endsAt:startedAt+180000,leaseMs:600,unitLimit:8,maxJobs:8,maxAttempts:8,maxTokens:0,testMode:true};
 await queue.initialize(root.signed(cert),human.signed(policy));for(const[id,key]of[['a',a],['b',b]] as const)await queue.register(human.signed({kind:'register-worker',workerId:id,agentId:'CHX-05',publicKey:key.publicKey,nonce:randomUUID()}));
 const processes:ReturnType<typeof launchWorker>[]=[];const spawn=(workerId:'a'|'b',holdMs=0)=>{const p=launchWorker({directory,database:'operation.sqlite',queueId:'operation-0001',workerId,passphrase:pass,holdMs});processes.push(p);return p;};
 const authorize=async(id:string,kind:StaticTaskKind,expiresAt=Date.now()+30000)=>{const spec=makeSpec(id,kind,policy.repository);await queue.propose(human.signed({kind:'propose-job',spec,nonce:randomUUID()}));const grant:Grant={kind:'authorize-job',jobId:id,specHash:digest(spec),epoch:1,expiresAt,maxAttempts:2,nonce:randomUUID()};await queue.authorize(human.signed(grant));return spec;};
 const cycles:{id:string;jobId:string;passed:boolean;detail:unknown}[]=[];const processReceipts:unknown[]=[];let runError:string|null=null,expiredAttempt:unknown=null,expiredCertificateRejected=false,targetsBefore:ReturnType<typeof targetState>=[],targetsAfter:ReturnType<typeof targetState>=[],staleRejected=false;
 try{
  // Ciclo 1: dos procesos compiten por una sola misión; una sola publicación.
  const one='OPERACION-0001-CYCLE1';await authorize(one,'synthetic-priority');const p1=spawn('a'),p2=spawn('b');processReceipts.push({cycle:1,pid:p1.pid,...await p1.done,events:p1.events},{cycle:1,pid:p2.pid,...await p2.done,events:p2.events});
  const s1=await queue.snapshot();cycles.push({id:'cycle-1',jobId:one,passed:s1.jobs[one]?.status==='completed'&&s1.jobs[one]?.attempts===1,detail:{contenders:2,resultCount:s1.jobs[one]?.result?1:0}});
  // Ciclo 2: lectura REAL, fallo abrupto después de heartbeat y recuperación con fence nuevo.
  const two='OPERACION-0001-CYCLE2';targetsBefore=targetState();const readSpec=await authorize(two,'local-doc-inventory');const crashed=spawn('a',2000);const first=await crashed.waitFor(e=>e['heartbeat']===two);crashed.stop();processReceipts.push({cycle:2,interrupted:true,pid:crashed.pid,...await crashed.done,events:crashed.events});await pause(650);
  const recovered=spawn('b',700);const second=await recovered.waitFor(e=>e['claimed']===two);
  const stale:WorkerCommand={kind:'complete',workerId:'a',jobId:two,fence:Number(first['fence']),nonce:randomUUID(),result:executeSpec(readSpec,policy.repository)};
  try{await queue.complete(a.signed(stale));}catch{staleRejected=true;}
  processReceipts.push({cycle:2,recovered:true,pid:recovered.pid,...await recovered.done,events:recovered.events});targetsAfter=targetState();const s2=await queue.snapshot();cycles.push({id:'cycle-2',jobId:two,passed:s2.jobs[two]?.status==='completed'&&s2.jobs[two]?.attempts===2&&staleRejected&&Number(second['fence'])>Number(first['fence'])&&digest(targetsBefore)===digest(targetsAfter),detail:{oldFence:first['fence'],newFence:second['fence'],staleRejected,readOnlyUnchanged:digest(targetsBefore)===digest(targetsAfter)}});
  // Ciclo 3: cancelación mientras otro proceso mantiene heartbeat.
  const three='OPERACION-0001-CYCLE3';await authorize(three,'synthetic-priority');const cancelled=spawn('a',2000);await cancelled.waitFor(e=>e['heartbeat']===three);await queue.control(human.signed({kind:'cancel',jobId:three,nonce:randomUUID()}));processReceipts.push({cycle:3,pid:cancelled.pid,...await cancelled.done,events:cancelled.events});const s3=await queue.snapshot();cycles.push({id:'cycle-3',jobId:three,passed:s3.jobs[three]?.status==='cancelled'&&s3.jobs[three]?.result===null,detail:{noResult:s3.jobs[three]?.result===null}});
  const expiredId='OPERACION-0001-EXPIRED',spec=makeSpec(expiredId,'synthetic-priority',policy.repository);await queue.propose(human.signed({kind:'propose-job',spec,nonce:randomUUID()}));const attempt=human.signed<Grant>({kind:'authorize-job',jobId:expiredId,specHash:digest(spec),epoch:1,expiresAt:Date.now()-1,maxAttempts:1,nonce:randomUUID()});let rejected=false;try{await queue.authorize(attempt);}catch{rejected=true;}expiredAttempt={attempt,rejected,at:Date.now()};
  await queue.authorize(human.signed({...attempt.payload,expiresAt:Date.now()+250,nonce:randomUUID()}));await pause(300);await queue.claim(b.signed({kind:'claim',workerId:'b',jobId:'',fence:0,nonce:randomUUID()}));
  try{await new OperationQueue(store,'expired-certificate',root.publicKey,stop).initialize(root.signed({...cert,notBefore:Date.now()-2000,notAfter:Date.now()-1}),human.signed({...policy,storeId:'expired-certificate'}));}catch{expiredCertificateRejected=true;}
  await queue.renew(root.signed({kind:'renew-certificate',nonce:randomUUID(),certificate:root.signed({...cert,epoch:2,notAfter:Date.now()+600000})}));
  await queue.emergencyStop(root.signed({kind:'emergency-stop',nonce:randomUUID()}));
 }catch(e){runError=e instanceof Error?e.message:'Fallo operativo no determinado';}
 finally{for(const p of processes)p.stop();await Promise.all(processes.map(p=>p.done));}
 try{
  const beforeClose=await queue.snapshot();await store.close();store=new SQLiteStore(join(directory,'operation.sqlite'));const reopened=new OperationQueue(store,'operation-0001',root.publicKey,stop);const state=await reopened.snapshot(),endedAt=Date.now(),elapsedMs=performance.now()-monotonic;
  const proof=root.signed({schema:'CHX-OPERATION-1',startedAt,endedAt,elapsedMs,maxWindowMs:1800000,cycles,processReceipts,queue:state,expiredAttempt,expiredCertificateRejected,staleRejected,targetsBefore,targetsAfter,persisted:digest(beforeClose)===digest(state),allProcessesStopped:processes.every(p=>!p.alive),stopMarkers:stop.snapshot(),tokens:0,runError});writeFileSync(join(directory,'evidence.json'),JSON.stringify(proof)+'\n',{flag:'wx'});writeFileSync(join(directory,'trusted-root.public.pem'),root.publicKey,{flag:'wx'});
  console.log(JSON.stringify({mission:'OPERACION-0001',cycles:cycles.map(c=>({id:c.id,passed:c.passed})),elapsedMs,tokens:0,persisted:proof.payload.persisted,allProcessesStopped:proof.payload.allProcessesStopped,runError}));if(runError||cycles.length!==3||cycles.some(c=>!c.passed)||!proof.payload.persisted||!proof.payload.allProcessesStopped||elapsedMs>1800000)process.exitCode=1;
 }finally{await store.close();}
}
if(existsSync('var/operacion-0001/run.lock')||existsSync('docs/evidence/OPERACION-0001.json'))throw new Error('Ventana ya iniciada; recuperar evidencia sin reiniciar presupuesto');
main().catch(()=>{console.error('Demostración detenida; revisar evidencia y estado local, no repetir automáticamente');process.exitCode=1;});
