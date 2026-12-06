import type { DocumentStore } from '../persistence/store.js';
import { identify } from '../core/registry.js';
import { digest, fingerprint, verifySigned, type Signed } from '../genesis/model.js';
import { contentHash, verifyMemorySnapshot, type Memory } from '../memory/engine.js';
export interface Mandate {kind:'evolution-mandate';id:string;storeId:string;baseSha:string;proposerId:string;proposerKey:string;reviewerId:string;reviewerKey:string;allowedFiles:string[];maxExperiments:number;maxTokens:number;expiresAt:number;nonce:string}
export interface Proposal {kind:'improvement';id:string;missionId:string;baseSha:string;patchHash:string;files:string[];deficiency:'query-alias-miss';impact:number;risk:number;effort:number;nonce:string}
export interface Metrics {correct:number;total:number;errors:number;latencyMs:number;tokens:number}
export interface Evaluation {kind:'evaluation';candidateId:string;attempt:number;baseSha:string;patchHash:string;files:string[];before:Metrics;after:Metrics;regressions:string[];suitePassed:boolean;restored:boolean;worktreeClean:boolean;nonce:string}
type Control={kind:'approve-experiment'|'approve-incorporation'|'recover'|'reject'|'suspend';candidateId:string;patchHash:string;nonce:string};
export interface Learning {kind:'validated-learning';candidateId:string;evaluationHash:string;conclusion:'query-alias-recommended'|'regression-rejected';memoryRef:{id:string;version:number;contentHash:string};nonce:string}
interface Candidate {proposal:Signed<Proposal>;score:number;status:'proposed'|'approved'|'running'|'recommended'|'rejected';attempt:number;reservedTokens:number;evaluation:Signed<Evaluation>|null;incorporation:Signed<Control>|null;learning:Signed<Learning>|null}
interface Event {seq:number;kind:string;subjectHash:string;previous:string;hash:string}
export interface Ledger {mandate:Signed<Mandate>;candidates:Record<string,Candidate>;nonces:string[];events:Event[];attempts:number;suspended:boolean;stateHash:string}
const token=(s:string)=>typeof s==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(s);
const hash=(s:string)=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function validFile(f:string):boolean{return ['src/memory/engine.ts','tests/fixtures/evolution-regression.json'].includes(f);}
export function priority(p:{impact:number;risk:number;effort:number}):number{if([p.impact,p.risk,p.effort].some(n=>!Number.isInteger(n)||n<1||n>5))throw new Error('Prioridad inválida');return p.impact*(6-p.risk)/p.effort;}
function projection(s:Ledger){const{stateHash:_hash,...body}=s;return body;}
function valid(s:Ledger,authority:string):boolean{
 try{verifySigned(s.mandate,authority);if(s.stateHash!==digest(projection(s)))return false;let previous='ROOT',seq=0;
  for(const {hash,...e}of s.events){if(e.seq!==++seq||e.previous!==previous||hash!==digest(e))return false;previous=hash;}
  for(const [id,c]of Object.entries(s.candidates)){verifySigned(c.proposal,s.mandate.payload.proposerKey);if(c.proposal.payload.id!==id)return false;if(c.evaluation)verifySigned(c.evaluation,s.mandate.payload.reviewerKey);if(c.incorporation)verifySigned(c.incorporation,authority);if(c.learning)verifySigned(c.learning,authority);}
  return true;
 }catch{return false;}
}
export const verifyEvolutionLedger=valid;
export class Evolution {
 private stopped=false;
 constructor(private readonly store:DocumentStore,private readonly id:string,private readonly authority:string){}
 async initialize(input:Signed<Mandate>):Promise<void>{
  const command=structuredClone(input);verifySigned(command,this.authority);const m=command.payload;identify(m.proposerId);identify(m.reviewerId);
  if(m.kind!=='evolution-mandate'||m.storeId!==this.id||!/^EVOLUCION-[0-9]{4}$/.test(m.id)||!/[a-f0-9]{40}/.test(m.baseSha)||m.baseSha.length!==40||fingerprint(m.proposerKey)===fingerprint(this.authority)||fingerprint(m.reviewerKey)===fingerprint(this.authority)||fingerprint(m.proposerKey)===fingerprint(m.reviewerKey)||m.proposerId!=='CHX-12'||m.reviewerId!=='CHX-10'||!m.allowedFiles.length||m.allowedFiles.some(f=>!validFile(f))||!Number.isInteger(m.maxExperiments)||m.maxExperiments<1||m.maxExperiments>4||!Number.isSafeInteger(m.maxTokens)||m.maxTokens<0||m.maxTokens>3000||!Number.isSafeInteger(m.expiresAt)||m.expiresAt<=Date.now()||!token(m.nonce))throw new Error('Mandato fuera del alcance');
  await this.store.transact<Ledger,void>(this.id,current=>{if(current)throw new Error('No reiniciar presupuesto');const state:Ledger={mandate:command,candidates:{},nonces:[m.nonce],events:[],attempts:0,suspended:false,stateHash:''};state.stateHash=digest(projection(state));return{state,result:undefined};});
 }
 private async change<T>(kind:string,subject:unknown,fn:(s:Ledger)=>T):Promise<T>{return this.store.transact<Ledger,T>(this.id,current=>{
  if(!current||!valid(current.state,this.authority)||current.state.mandate.payload.storeId!==this.id)throw new Error('Integridad de evolución inválida');const s=current.state,result=fn(s);
  const e={seq:s.events.length+1,kind,subjectHash:digest(subject),previous:s.events.at(-1)?.hash??'ROOT'};s.events.push({...e,hash:digest(e)});s.stateHash=digest(projection(s));return{state:s,result};
 });}
 private nonce(s:Ledger,n:string){if(!token(n)||s.nonces.includes(n)||s.nonces.length>=128)throw new Error('Replay o límite de operaciones');s.nonces.push(n);}
 private active(s:Ledger){if(this.stopped||s.suspended||s.mandate.payload.expiresAt<=Date.now())throw new Error('Evolución suspendida o caducada');}
 async propose(input:Signed<Proposal>):Promise<void>{const command=structuredClone(input);await this.change('proposal.registered',digest(command),s=>{
  this.active(s);verifySigned(command,s.mandate.payload.proposerKey);const p=command.payload,m=s.mandate.payload;
  if(p.kind!=='improvement'||!token(p.id)||s.candidates[p.id]||p.missionId!==m.id||p.baseSha!==m.baseSha||!hash(p.patchHash)||!p.files.length||p.files.some(f=>!m.allowedFiles.includes(f))||new Set(p.files).size!==p.files.length||p.deficiency!=='query-alias-miss')throw new Error('Propuesta fuera de competencia');
  const score=priority(p);this.nonce(s,p.nonce);s.candidates[p.id]={proposal:command,score,status:'proposed',attempt:0,reservedTokens:0,evaluation:null,incorporation:null,learning:null};
 });}
 async control(input:Signed<Control>):Promise<void>{
  const command=structuredClone(input);verifySigned(command,this.authority);if(command.payload.kind==='suspend')this.stopped=true;
  await this.change('human.'+command.payload.kind,digest(command),s=>{
   const p=command.payload;this.nonce(s,p.nonce);if(p.kind==='suspend'){s.suspended=true;return;}if(p.kind!=='recover'&&p.kind!=='reject')this.active(s);const c=s.candidates[p.candidateId];
   if(!c||c.proposal.payload.patchHash!==p.patchHash)throw new Error('Candidato o hash desconocido');
   if(p.kind==='approve-experiment'){if(c.status!=='proposed')throw new Error('Estado inválido');c.status='approved';}
   else if(p.kind==='approve-incorporation'){if(c.status!=='recommended'||!c.evaluation||!c.evaluation.payload.restored||c.incorporation)throw new Error('No incorporar candidato fallido');c.incorporation=command;}
   else if(p.kind==='recover'||p.kind==='reject'){if(!['proposed','approved','running','recommended'].includes(c.status))throw new Error('Estado terminal');c.status='rejected';}
   else throw new Error('Control desconocido');
  });
 }
 async start(id:string):Promise<number>{return this.change('experiment.reserved',id,s=>{
  this.active(s);const c=s.candidates[id],m=s.mandate.payload;
  if(!c||c.status!=='approved'||s.attempts>=m.maxExperiments)throw new Error('Experimento sin permiso o presupuesto');
  const used=Object.values(s.candidates).reduce((n,c)=>n+(c.evaluation?c.evaluation.payload.before.tokens+c.evaluation.payload.after.tokens:c.reservedTokens),0);
  if(used>m.maxTokens||(used===m.maxTokens&&m.maxTokens>0))throw new Error('Presupuesto agotado');
  c.reservedTokens=m.maxTokens-used;c.status='running';c.attempt=++s.attempts;return c.attempt;
 });}
 async evaluate(input:Signed<Evaluation>):Promise<void>{const command=structuredClone(input);await this.change('experiment.evaluated',digest(command),s=>{
  verifySigned(command,s.mandate.payload.reviewerKey);const e=command.payload,c=s.candidates[e.candidateId];
  if(!c||c.status!=='running'||e.kind!=='evaluation'||e.attempt!==c.attempt||e.baseSha!==s.mandate.payload.baseSha||e.patchHash!==c.proposal.payload.patchHash||digest(e.files)!==digest(c.proposal.payload.files))throw new Error('Recibo no corresponde al experimento');
  for(const m of [e.before,e.after])if(!Number.isSafeInteger(m.total)||m.total<1||!Number.isSafeInteger(m.correct)||m.correct<0||m.correct>m.total||!Number.isSafeInteger(m.errors)||m.errors<0||!Number.isSafeInteger(m.tokens)||m.tokens<0||!Number.isFinite(m.latencyMs)||m.latencyMs<0)throw new Error('Métrica inválida');
  if(e.before.tokens+e.after.tokens>c.reservedTokens)throw new Error('Consumo excede reserva');this.nonce(s,e.nonce);c.evaluation=command;c.reservedTokens=0;
  c.status=!this.stopped&&!s.suspended&&s.mandate.payload.expiresAt>Date.now()&&e.before.total===e.after.total&&e.after.correct>e.before.correct&&e.after.errors<=e.before.errors&&!e.regressions.length&&e.suitePassed&&e.restored&&e.worktreeClean?'recommended':'rejected';
 });}
 async learn(input:Signed<Learning>,memory:Memory):Promise<void>{
  const command=structuredClone(input);verifySigned(command,this.authority);
  const snapshot=await memory.snapshot(),l=command.payload;
  const record=snapshot.records.find(r=>r.id===l.memoryRef.id&&r.version===l.memoryRef.version);
  if(!verifyMemorySnapshot(snapshot,this.authority)||!record||record.status!=='valid'||record.confidence!=='verified'||record.expiresAt<=Date.now()||snapshot.versions[record.id]!==record.version||record.source.digest!==l.evaluationHash)throw new Error('Memoria de aprendizaje no validada');
  const reference={id:record.id,version:record.version,contentHash:contentHash(record)};
  await this.change('learning.validated',digest(command),s=>{this.active(s);const l=command.payload,c=s.candidates[l.candidateId];
   if(l.kind!=='validated-learning'||!c?.evaluation||c.learning||l.evaluationHash!==digest(c.evaluation)||digest(l.memoryRef)!==digest(reference)||!token(reference.id)||!Number.isSafeInteger(reference.version)||reference.version<1||!hash(reference.contentHash)||l.conclusion!==(c.status==='recommended'?'query-alias-recommended':c.status==='rejected'?'regression-rejected':''))throw new Error('Aprendizaje no validado');
   this.nonce(s,l.nonce);c.learning=command;
  });
 }
 async snapshot():Promise<Ledger>{const row=await this.store.read<Ledger>(this.id);if(!row||!valid(row.state,this.authority)||row.state.mandate.payload.storeId!==this.id)throw new Error('Ledger inválido');return row.state;}
}
