import{realpathSync}from'node:fs';
import type{DocumentStore}from'../persistence/store.js';
import{digest,verifySigned,type Signed}from'../genesis/model.js';
import{fingerprint}from'../genesis/model.js';
import{validateCertificate,validateRenewal}from'../custody/verify.js';
import type{Certificate,Renewal}from'../custody/types.js';
import type{StopLatch}from'./stop.js';
import{canExecuteSpec,executeSpec,validateSpec,verifySpecResult,EDEN_VALIDATION_JOB,isEdenValidation,type Spec,type Result}from'./tasks.js';
export interface Policy{kind:'operation-policy';id:string;storeId:string;repository:string;opensAt:number;endsAt:number;leaseMs:number;unitLimit:number;maxJobs:number;maxAttempts:number;maxTokens:0;testMode:boolean}
export interface Registration{kind:'register-worker';workerId:string;agentId:'CHX-05';publicKey:string;nonce:string}
export interface Grant{kind:'authorize-job';jobId:string;specHash:string;epoch:number;expiresAt:number;maxAttempts:number;nonce:string}
export interface WorkerCommand{kind:'claim'|'heartbeat'|'complete'|'progress';workerId:string;jobId:string;fence:number;nonce:string;result?:Result;progress?:TaskProgress}
export interface TaskProgress{taskId:string;agentId:string;status:'pending'|'running'|'completed'|'blocked';startedAt:number|null;completedAt:number|null;resultHash:string|null}
export interface Claim{workerId:string;fence:number;spec:Spec;until:number}
export interface Job{spec:Spec;status:'proposed'|'queued'|'running'|'completed'|'cancelled'|'expired';grant:Signed<Grant>|null;attempts:number;fence:number;lease:Claim|null;progress:Record<string,TaskProgress>;result:Result|null;completion:Signed<WorkerCommand>|null}
interface Event{seq:number;at:number;kind:string;subjectHash:string;previous:string;hash:string}
export interface QueueState{certificates:Signed<Certificate>[];policy:Signed<Policy>;workers:Record<string,{registration:Signed<Registration>;heartbeatAt:number}>;jobs:Record<string,Job>;units:number;attempts:number;nextFence:number;paused:boolean;emergency:boolean;nonces:string[];events:Event[];lastTime:number;stateHash:string}
const token=(s:string)=>typeof s==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(s);
function projection(s:QueueState){const{stateHash:_hash,...body}=s;return body;}
export function verifyQueue(s:QueueState,root:string):boolean{
 try{
  s.certificates.forEach((c,i)=>{validateCertificate(c,root);if(c.payload.epoch!==i+1)throw new Error();});verifySigned(s.policy,s.certificates[0]!.payload.publicKey);if(s.stateHash!==digest(projection(s))||new Set(s.nonces).size!==s.nonces.length)return false;
  let previous='ROOT',seq=0;for(const{hash,...e}of s.events){if(e.seq!==++seq||e.previous!==previous||hash!==digest(e))return false;previous=hash;}
  for(const w of Object.values(s.workers))verifySigned(w.registration,s.certificates[0]!.payload.publicKey);
  let units=0;for(const[id,j]of Object.entries(s.jobs)){units+=j.attempts;if(id!==j.spec.id||!validateSpec(j.spec)||(isEdenValidation(id)&&(!s.policy.payload.testMode||id!==EDEN_VALIDATION_JOB||j.spec.kind!=='synthetic-priority'||(j.grant&&j.grant.payload.maxAttempts!==1)||j.result!==null||j.completion!==null))||(j.progress===undefined?j.spec.kind==='collective-mission':!j.progress||typeof j.progress!=='object'||Array.isArray(j.progress)||Object.keys(j.progress).length>12))return false;if(j.spec.kind==='collective-mission'){const taskIds=new Set(j.spec.collectivePlan.tasks.map(t=>t.id));if(Object.keys(j.progress).length!==taskIds.size)return false;for(const p of Object.values(j.progress)){const task=j.spec.collectivePlan.tasks.find(t=>t.id===p.taskId);if(!task||p.agentId!==task.agentId||!['pending','running','completed','blocked'].includes(p.status)||[p.startedAt,p.completedAt].some(n=>n!==null&&!Number.isSafeInteger(n)))return false;}}if(j.grant){const c=s.certificates.find(c=>c.payload.epoch===j.grant!.payload.epoch);if(!c)return false;verifySigned(j.grant,c.payload.publicKey);if(j.grant.payload.specHash!==digest(j.spec))return false;}if(j.result){if(j.status!=='completed'||!verifySpecResult(j.spec,j.result)||!j.completion)return false;const w=s.workers[j.completion.payload.workerId];if(!w)return false;verifySigned(j.completion,w.registration.payload.publicKey);if(digest(j.completion.payload.result)!==digest(j.result))return false;}else if(j.status==='completed')return false;}
  return units===s.units&&units===s.attempts&&units<=s.policy.payload.unitLimit;
 }catch{return false;}
}
export class OperationQueue{
 private stopped=false;
 constructor(private readonly store:DocumentStore,private readonly id:string,private readonly root:string,private readonly stop:StopLatch,private readonly clock:()=>number=Date.now){}
 async initialize(certificate:Signed<Certificate>,input:Signed<Policy>){
  const cert=structuredClone(certificate),policy=structuredClone(input);validateCertificate(cert,this.root);verifySigned(policy,cert.payload.publicKey);const p=policy.payload,now=this.clock();
  if(cert.payload.epoch!==1||cert.payload.notBefore>now||cert.payload.notAfter<=now||p.kind!=='operation-policy'||p.storeId!==this.id||!/^OPERACION-[A-Z0-9-]{1,50}$/.test(p.id)||realpathSync(p.repository)!==realpathSync('.')||!Number.isSafeInteger(p.opensAt)||!Number.isSafeInteger(p.endsAt)||p.opensAt>now||p.endsAt<=now||p.endsAt-p.opensAt>1800000||p.endsAt>cert.payload.notAfter||!Number.isInteger(p.leaseMs)||p.leaseMs<250||p.leaseMs>10000||!Number.isInteger(p.unitLimit)||p.unitLimit<1||p.unitLimit>Math.min(32,cert.payload.globalUnits)||!Number.isInteger(p.maxJobs)||p.maxJobs<1||p.maxJobs>16||!Number.isInteger(p.maxAttempts)||p.maxAttempts<1||p.maxAttempts>32||p.maxTokens!==0||typeof p.testMode!=='boolean')throw new Error('Política operativa fuera de alcance');
  await this.store.transact<QueueState,void>(this.id,row=>{if(row)throw new Error('No reiniciar cola o presupuesto');const s:QueueState={certificates:[cert],policy,workers:{},jobs:{},units:0,attempts:0,nextFence:0,paused:false,emergency:false,nonces:[],events:[],lastTime:now,stateHash:''};s.stateHash=digest(projection(s));return{state:s,result:undefined};});
 }
 private nonce(s:QueueState,n:string){if(!token(n)||s.nonces.includes(n)||s.nonces.length>=1024)throw new Error('Replay o límite');s.nonces.push(n);}
 private async change<T>(kind:string,subject:unknown,fn:(s:QueueState)=>T):Promise<T>{
  const result=await this.store.transact<QueueState,{ok:true;value:T}|{ok:false}>(this.id,row=>{
   if(!row||!verifyQueue(row.state,this.root)||row.state.policy.payload.storeId!==this.id)throw new Error('Integridad de cola inválida');const original=structuredClone(row.state);let s=row.state;let outcome:{ok:true;value:T}|{ok:false};
   try{outcome={ok:true,value:fn(s)};}catch{s=original;outcome={ok:false};}
   const e={seq:s.events.length+1,at:this.clock(),kind:outcome.ok?kind:'operation.denied',subjectHash:digest(subject),previous:s.events.at(-1)?.hash??'ROOT'};s.events.push({...e,hash:digest(e)});s.lastTime=Math.max(s.lastTime,this.clock());s.stateHash=digest(projection(s));return{state:s,result:outcome};
  });if(!result.ok)throw new Error('Operación de cola denegada');return result.value;
 }
 private active(s:QueueState){const now=this.clock(),cert=s.certificates.at(-1)!.payload,p=s.policy.payload;if(this.stopped||this.stop.snapshot().length||s.paused||s.emergency||now<s.lastTime||now<p.opensAt||now>=p.endsAt||now<cert.notBefore||now>=cert.notAfter)throw new Error('Operación detenida o vencida');}
 private human<T>(s:QueueState,c:Signed<T>){verifySigned(c,s.certificates.at(-1)!.payload.publicKey);}
 private worker(s:QueueState,c:Signed<WorkerCommand>){const w=s.workers[c.payload.workerId];if(!w)throw new Error('Trabajador desconocido');verifySigned(c,w.registration.payload.publicKey);return w;}
 async register(input:Signed<Registration>){const c=structuredClone(input);await this.change('worker.registered',digest(c),s=>{this.active(s);this.human(s,c);const r=c.payload;if(r.kind!=='register-worker'||!token(r.workerId)||r.agentId!=='CHX-05'||s.workers[r.workerId]||Object.keys(s.workers).length>=4||[this.root,s.certificates[0]!.payload.publicKey].some(p=>fingerprint(p)===fingerprint(r.publicKey)))throw new Error();this.nonce(s,r.nonce);s.workers[r.workerId]={registration:c,heartbeatAt:0};});}
 async propose(input:Signed<{kind:'propose-job';spec:Spec;nonce:string}>){const c=structuredClone(input);await this.change('job.proposed',digest(c),s=>{this.active(s);this.human(s,c);if(c.payload.kind!=='propose-job'||!validateSpec(c.payload.spec)||(isEdenValidation(c.payload.spec.id)&&(!s.policy.payload.testMode||c.payload.spec.id!==EDEN_VALIDATION_JOB||c.payload.spec.kind!=='synthetic-priority'))||s.jobs[c.payload.spec.id]||Object.keys(s.jobs).length>=s.policy.payload.maxJobs)throw new Error();if(c.payload.spec.kind!=='collective-mission')executeSpec(c.payload.spec,s.policy.payload.repository); const progress:Record<string,TaskProgress>={};if(c.payload.spec.kind==='collective-mission')for(const task of c.payload.spec.collectivePlan.tasks)progress[task.id]={taskId:task.id,agentId:task.agentId,status:'pending',startedAt:null,completedAt:null,resultHash:null};
 this.nonce(s,c.payload.nonce);s.jobs[c.payload.spec.id]={spec:c.payload.spec,status:'proposed',grant:null,attempts:0,fence:0,lease:null,progress,result:null,completion:null};});}
 async authorize(input:Signed<Grant>){const c=structuredClone(input);await this.change('job.authorized',digest(c),s=>{this.active(s);this.human(s,c);const g=c.payload,j=s.jobs[g.jobId],cert=s.certificates.at(-1)!.payload;if(g.kind!=='authorize-job'||!j||j.status!=='proposed'||!canExecuteSpec(j.spec)||g.specHash!==digest(j.spec)||g.epoch!==cert.epoch||!Number.isSafeInteger(g.expiresAt)||g.expiresAt<=this.clock()||g.expiresAt>Math.min(s.policy.payload.endsAt,cert.notAfter)||!Number.isInteger(g.maxAttempts)||g.maxAttempts<1||g.maxAttempts>3||(isEdenValidation(g.jobId)&&g.maxAttempts!==1))throw new Error();this.nonce(s,g.nonce);j.grant=c;j.status='queued';});}
 async claim(input:Signed<WorkerCommand>):Promise<Claim|null>{const c=structuredClone(input);return this.change('lease.claimed',digest(c),s=>{
  this.active(s);const w=this.worker(s,c);if(c.payload.kind!=='claim')throw new Error();this.nonce(s,c.payload.nonce);const now=this.clock();w.heartbeatAt=now;
  for(const j of Object.values(s.jobs)){
   if(!j.grant||!['queued','running'].includes(j.status))continue;
   if(j.grant.payload.expiresAt<=now){j.status='expired';j.lease=null;j.fence=++s.nextFence;continue;}
   if(j.status==='running'&&j.lease&&j.lease.until>now)continue;
   if(j.attempts>=j.grant.payload.maxAttempts){j.status='cancelled';j.lease=null;continue;}
   if(s.units>=s.policy.payload.unitLimit||s.attempts>=s.policy.payload.maxAttempts)throw new Error('Presupuesto agotado');
   j.status='running';j.fence=++s.nextFence;j.attempts++;s.units++;s.attempts++;j.lease={workerId:c.payload.workerId,fence:j.fence,spec:j.spec,until:Math.min(now+s.policy.payload.leaseMs,j.grant.payload.expiresAt,s.policy.payload.endsAt,s.certificates.at(-1)!.payload.notAfter)};return j.lease;
  }return null;
 });}
 private lease(s:QueueState,c:Signed<WorkerCommand>){this.active(s);const w=this.worker(s,c),j=s.jobs[c.payload.jobId];if(!j||j.status!=='running'||!j.lease||j.lease.workerId!==c.payload.workerId||j.fence!==c.payload.fence||j.lease.until<=this.clock()||!j.grant||j.grant.payload.expiresAt<=this.clock())throw new Error('Lease obsoleto');return{w,j};}
 async heartbeat(input:Signed<WorkerCommand>){const c=structuredClone(input);await this.change('worker.heartbeat',digest(c),s=>{const{w,j}=this.lease(s,c);if(c.payload.kind!=='heartbeat')throw new Error();this.nonce(s,c.payload.nonce);w.heartbeatAt=this.clock();j.lease!.until=Math.min(this.clock()+s.policy.payload.leaseMs,j.grant!.payload.expiresAt,s.policy.payload.endsAt,s.certificates.at(-1)!.payload.notAfter);});}
 async progress(input:Signed<WorkerCommand>):Promise<void>{const c=structuredClone(input);await this.change('task.progress',digest(c),s=>{
  const{j}=this.lease(s,c);if(c.payload.kind!=='progress'||!c.payload.progress||j.spec.kind!=='collective-mission')throw new Error();
  const p=c.payload.progress,task=j.spec.collectivePlan.tasks.find(t=>t.id===p.taskId&&t.agentId===p.agentId);if(!task||!['running','completed','blocked'].includes(p.status)||Object.keys(j.progress).length>12)throw new Error();
  this.nonce(s,c.payload.nonce);const now=this.clock();j.progress[p.taskId]={...p,startedAt:p.status==='running'?now:j.progress[p.taskId]?.startedAt??now,completedAt:p.status==='completed'||p.status==='blocked'?now:null,resultHash:p.resultHash??null};
 });}
 async complete(input:Signed<WorkerCommand>){const c=structuredClone(input);return this.change('result.committed',digest(c),s=>{
  this.worker(s,c);if(isEdenValidation(c.payload.jobId))throw new Error('Validation job has no direct publication');const existing=s.jobs[c.payload.jobId];if(existing?.completion&&digest(existing.completion)===digest(c))return existing.result;
  const{j}=this.lease(s,c);if(c.payload.kind!=='complete'||!c.payload.result||!verifySpecResult(j.spec,c.payload.result))throw new Error();this.nonce(s,c.payload.nonce);j.result=c.payload.result;j.completion=c;j.status='completed';j.lease=null;return j.result;
 });}
 async control(input:Signed<{kind:'cancel'|'pause'|'resume'|'emergency-stop';jobId?:string;nonce:string}>){
  const c=structuredClone(input);const snapshot=await this.snapshot();this.human(snapshot,c);const captured=this.stop.snapshot();if(c.payload.kind==='emergency-stop'){this.stopped=true;this.stop.trigger();}
  await this.change('human.'+c.payload.kind,digest(c),s=>{
   this.human(s,c);this.nonce(s,c.payload.nonce);const kind=c.payload.kind;
   if(kind==='resume'){const p=s.policy.payload,cert=s.certificates.at(-1)!.payload;if(this.clock()>=Math.min(p.endsAt,cert.notAfter)||this.clock()<s.lastTime)throw new Error();s.paused=false;s.emergency=false;}
   else if(kind==='cancel'){const j=s.jobs[c.payload.jobId??''];if(!j||!['proposed','queued','running'].includes(j.status))throw new Error();j.status='cancelled';j.lease=null;j.fence=++s.nextFence;}
   else if(kind==='pause'||kind==='emergency-stop'){s.paused=true;s.emergency=kind==='emergency-stop';for(const j of Object.values(s.jobs))if(j.status==='running'){j.status='queued';j.lease=null;j.fence=++s.nextFence;}}
   else throw new Error();
  });if(c.payload.kind==='resume'){this.stop.clear(captured);this.stopped=false;}
 }
 async renew(input:Signed<Renewal>){const c=structuredClone(input);verifySigned(c,this.root);await this.change('certificate.renewed',digest(c),s=>{if(c.payload.kind!=='renew-certificate')throw new Error();validateRenewal(s.certificates.at(-1)!.payload,c.payload.certificate,this.root);this.nonce(s,c.payload.nonce);s.certificates.push(c.payload.certificate);});}
 async emergencyStop(input:Signed<{kind:'emergency-stop';nonce:string}>){const c=structuredClone(input);verifySigned(c,this.root);if(c.payload.kind!=='emergency-stop'||!token(c.payload.nonce))throw new Error('Parada inválida');this.stopped=true;this.stop.trigger();await this.change('root.emergency-stop',digest(c),s=>{this.nonce(s,c.payload.nonce);s.emergency=true;s.paused=true;for(const j of Object.values(s.jobs))if(j.status==='running'){j.status='queued';j.lease=null;j.fence=++s.nextFence;}});}
 async snapshot(){const row=await this.store.read<QueueState>(this.id);if(!row||!verifyQueue(row.state,this.root)||row.state.policy.payload.storeId!==this.id)throw new Error('Cola inválida');return row.state;}
}
