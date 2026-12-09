import {EDEN_JOB,type EdenManifest} from '../mandatum/operational.js';
import{writeFileSync,readdirSync,existsSync}from'node:fs';
import{join}from'node:path';
import{randomBytes,randomUUID}from'node:crypto';
import{cpus,freemem,totalmem}from'node:os';
import{performance}from'node:perf_hooks';
import type{DocumentStore}from'../persistence/store.js';
import{KeyVault}from'../custody/vault.js';
import{digest,verifySigned,type Signed}from'../genesis/model.js';
import type{Keys}from'./service.js';
import type{Certificate}from'../custody/types.js';
import{OperationQueue,type Policy}from'../operation/queue.js';
import{FileStop}from'../operation/stop.js';
import{makeCollectiveSpec,makeSpec,type StaticTaskKind}from'../operation/tasks.js';
import type{CollectivePlan}from'../collective/planner.js';
import{launchWorker}from'../operation/runtime.js';
import{Conscience}from'../conscience/engine.js';
import{LocalProvider}from'../conscience/providers.js';
import type{State}from'../conscience/types.js';
import {Council,type CouncilLink} from '../council/engine.js';
interface Pointer{queueId:string}
export class ConsoleOperation{
 private edenStarting=false;
 private edenProcess:{queueId:string;worker:ReturnType<typeof launchWorker>}|undefined;
 private workers:ReturnType<typeof launchWorker>[]=[];
 constructor(private readonly store:DocumentStore,private readonly directory:string,private readonly root:string){}
 private async pointer(){const row=await this.store.read<Signed<Pointer>>('operation-pointer');if(!row)return undefined;verifySigned(row.state,this.root);return row.state.payload;}
 async current(){const p=await this.pointer();return p?new OperationQueue(this.store,p.queueId,this.root,new FileStop(join(this.directory,'operation-stop',p.queueId))):undefined;}
 async view(){const queue=await this.current();return{queue:queue?await queue.snapshot():null,processes:this.workers.map(w=>({pid:w.pid,alive:w.alive,failed:w.failed})),resources:{cpus:cpus().length,totalRam:totalmem(),freeRam:freemem(),nodeRss:process.memoryUsage().rss},workerIndependent:true};}
 async open(keys:Keys,cert:Signed<Certificate>,eden=false){
  const old=await this.current();if(old)await old.emergencyStop(keys.root.signed({kind:'emergency-stop',nonce:randomUUID()}));for(const w of this.workers)w.stop();await Promise.all(this.workers.map(w=>w.done));
  const queueId='console-operation-'+randomUUID(),queue=new OperationQueue(this.store,queueId,this.root,new FileStop(join(this.directory,'operation-stop',queueId))),now=Date.now();
  // Nueva cola comienza en época 1, con misma clave/rol/presupuesto: no hereda grants anteriores.
  const initial=keys.root.signed({...cert.payload,epoch:1});
  const p:Policy={kind:'operation-policy',id:'OPERACION-VENTANA-'+randomUUID().toUpperCase(),storeId:queueId,repository:process.cwd(),opensAt:now-1,endsAt:Math.min(now+(eden?300000:1799999),cert.payload.notAfter),leaseMs:eden?10000:1500,unitLimit:eden?1:12,maxJobs:eden?1:12,maxAttempts:eden?1:12,maxTokens:0,testMode:false};
  await queue.initialize(initial,keys.human.signed(p));writeFileSync(join(this.directory,'operation-root.public.pem'),this.root);
  await this.store.transact<Signed<Pointer>,void>('operation-pointer',()=>({state:keys.root.signed({queueId}),result:undefined}));
 }
 async propose(keys:Keys,id:string,kind:StaticTaskKind){const q=await this.current();if(!q)throw new Error('Abrir ventana primero');const s=await q.snapshot();await q.propose(keys.human.signed({kind:'propose-job',spec:makeSpec(id,kind,s.policy.payload.repository),nonce:randomUUID()}));}
 async proposeCollective(keys:Keys,plan:CollectivePlan,council?:CouncilLink){const q=await this.current();if(!q)throw new Error('Abrir ventana primero');await q.propose(keys.human.signed({kind:'propose-job',spec:makeCollectiveSpec(plan,council),nonce:randomUUID()}));}
 async authorize(keys:Keys,id:string){const q=await this.current();if(!q)throw new Error('Cola inexistente');const s=await q.snapshot(),j=s.jobs[id];if(!j)throw new Error();
  if(j.spec.kind==='collective-mission'&&j.spec.council)await new Council(this.store,j.spec.council.ledgerId,this.root).assertExecution(j.spec.council,j.spec.collectivePlan,s.policy.payload.repository,s.policy.payload.storeId);
  // La autorización es exclusivamente determinista; no crea ni renueva saldo IA.
  await q.authorize(keys.human.signed({kind:'authorize-job',jobId:id,specHash:digest(j.spec),epoch:s.certificates.at(-1)!.payload.epoch,expiresAt:Math.min(Date.now()+600000,s.policy.payload.endsAt,s.certificates.at(-1)!.payload.notAfter),maxAttempts:j.spec.kind==='collective-mission'&&j.spec.council?1:2,nonce:randomUUID()}));}
 async start(keys:Keys){const q=await this.current();if(!q||freemem()<128_000_000)throw new Error('Sin cola o RAM');this.workers=this.workers.filter(w=>w.alive);if(this.workers.length>=2)throw new Error('Dos procesos máximo');const s=await q.snapshot();const workerId='worker-'+randomUUID(),passphrase=randomBytes(32).toString('hex'),k=KeyVault.create(join(this.directory,'workers',workerId+'.pem'),passphrase);await q.register(keys.human.signed({kind:'register-worker',workerId,agentId:'CHX-05',publicKey:k.publicKey,nonce:randomUUID()}));const w=launchWorker({directory:this.directory,database:'console.sqlite',queueId:s.policy.payload.storeId,workerId,passphrase,maxRunMs:Object.values(s.jobs).some(j=>j.spec.kind==='collective-mission'&&j.spec.council)?30000:Math.max(1,Math.min(1800000,s.policy.payload.endsAt-Date.now()))});this.workers.push(w);return w.pid;}
 async prepareEden(keys:Keys,cert:Signed<Certificate>,manifest:EdenManifest){
  await this.open(keys,cert,true);const q=(await this.current())!,state=await q.snapshot(),workerId='worker-'+randomUUID(),queueId=state.policy.payload.storeId;
  const passphrase=digest(keys.root.signed({kind:'eden-worker-vault-domain-v1',queueId,workerId})),worker=KeyVault.create(join(this.directory,'workers',workerId+'.pem'),passphrase);
  await q.register(keys.human.signed({kind:'register-worker',workerId,agentId:'CHX-05',publicKey:worker.publicKey,nonce:randomUUID()}));
  const spec={id:EDEN_JOB as typeof EDEN_JOB,kind:'eden-diagnostic' as const,expectedResultHash:digest(manifest)};await q.propose(keys.human.signed({kind:'propose-job',spec,nonce:randomUUID()}));
  return{manifest,queueId,workerId,workerPublic:worker.publicKey,specHash:digest(spec),certificateHash:digest(cert)};
 }
 async startEden(keys:Keys,queueId:string,workerId:string,expiresAt:number){if(this.edenStarting)throw Error('EDEN worker starting');this.edenStarting=true;try{
  this.workers=this.workers.filter(w=>w.alive);if(this.workers.length||Date.now()>=expiresAt)throw Error('EDEN worker unavailable');const current=await this.current();if(!current||(await current.snapshot()).policy.payload.storeId!==queueId)throw Error('EDEN queue changed');
  const passphrase=digest(keys.root.signed({kind:'eden-worker-vault-domain-v1',queueId,workerId}));const w=launchWorker({directory:this.directory,database:'console.sqlite',queueId,workerId,passphrase,maxRunMs:Math.max(1,Math.min(30000,expiresAt-Date.now()))});this.workers.push(w);this.edenProcess={queueId,worker:w};return w.pid;}finally{this.edenStarting=false;}
 }
 private edenQueue(queueId:string){if(!/^console-operation-[a-f0-9-]{36}$/.test(queueId))throw Error('EDEN queue outside scope');return new OperationQueue(this.store,queueId,this.root,new FileStop(join(this.directory,'operation-stop',queueId)));}
 async reconcileEden(queueId:string){await this.edenQueue(queueId).reconcileEden();}
 async cancelEden(keys:Keys,queueId:string){const q=this.edenQueue(queueId);new FileStop(join(this.directory,'operation-stop',queueId)).trigger();if(this.edenProcess?.queueId===queueId){this.edenProcess.worker.stop();await this.edenProcess.worker.done;}const s=await q.snapshot();if(s.jobs[EDEN_JOB]&&['proposed','queued','running'].includes(s.jobs[EDEN_JOB]!.status))await q.control(keys.human.signed({kind:'cancel',jobId:EDEN_JOB,nonce:randomUUID()}));}
 private latchAll(){const parent=join(this.directory,'operation-stop');if(existsSync(parent))for(const entry of readdirSync(parent,{withFileTypes:true}))if(entry.isDirectory()&&/^console-operation-[a-f0-9-]{36}$/.test(entry.name))new FileStop(join(parent,entry.name)).trigger();}
 async stop(keys:Keys){this.latchAll();await this.cancelInference(keys);const q=await this.current();if(q)await q.emergencyStop(keys.root.signed({kind:'emergency-stop',nonce:randomUUID()}));for(const w of this.workers)w.stop();await Promise.all(this.workers.map(w=>w.done));}
 private async cancelInference(keys:Keys,onlyMission?:string){const row=await this.store.read('chx008-inference');if(!row)return;const engine=new Conscience(this.store,'chx008-inference',this.root,new LocalProvider('llama-cpp','http://127.0.0.1:11435'));const state=row.state as State;for(const missionId of Object.keys(state.missions)){if(onlyMission&&missionId!==onlyMission)continue;const mission=state.missions[missionId];if(mission?.status==='authorized')await engine.control(keys.human.signed({kind:'cancel',missionId,nonce:randomUUID()}));}}
 async resume(keys:Keys){const q=await this.current();if(q)await q.control(keys.human.signed({kind:'resume',nonce:randomUUID()}));}
 async cancel(keys:Keys,id:string){const q=await this.current();if(!q)throw new Error();await q.control(keys.human.signed({kind:'cancel',jobId:id,nonce:randomUUID()}));const missionId='CONSCIENCIA-008-'+digest(id).slice(0,40).toUpperCase();await this.cancelInference(keys,missionId);}
 async renew(keys:Keys,certificate:Certificate){const q=await this.current();if(q){const s=await q.snapshot();await q.renew(keys.root.signed({kind:'renew-certificate',nonce:randomUUID(),certificate:keys.root.signed({...certificate,epoch:s.certificates.length+1})}));}}
 async close(){this.latchAll();for(const w of this.workers)w.stop();const start=performance.now();await Promise.race([Promise.all(this.workers.map(w=>w.done)),new Promise<void>(r=>{setTimeout(r,5000).unref();})]);return performance.now()-start<5000;}
}
