import {digest, fingerprint, verifySigned, type Signed} from '../genesis/model.js';

export type CycleState='DRAFT'|'REVIEW_REQUIRED'|'AUTHORIZED'|'RUNNING'|'VERIFYING'|'MEASURED'|'COMPLETED'|'REJECTED'|'BLOCKED'|'SUSPENDED'|'CANCELLED'|'UNKNOWN';
export type CycleCommandKind='open'|'submit-review'|'authorize'|'start'|'begin-verification'|'measure'|'complete'|'reject'|'block'|'suspend'|'cancel'|'recover';
export interface CycleCommand {
 kind:CycleCommandKind;cycleId:string;nonce:string;objectiveHash?:string;planVersion?:number;evidenceRefs?:string[];createdAt?:number;expiresAt?:number;humanAuthority?:string;reason?:string;
}
export interface CycleEvent {seq:number;kind:CycleCommandKind;from:CycleState|null;to:CycleState;command:Signed<CycleCommand>;previous:string;hash:string}
export interface OperatingCycle {
 kind:'supervised-operating-cycle';id:string;objectiveHash:string;planVersion:number;evidenceRefs:string[];authorityPublicKey:string;authorityFingerprint:string;createdAt:number;expiresAt:number;state:CycleState;suspendedFrom:CycleState|null;nonces:string[];events:CycleEvent[];stateHash:string;
}
const hash=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const nonce=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(value);
const id=(value:unknown):value is string=>typeof value==='string'&&/^CHX017-[A-Z0-9-]{1,56}$/.test(value);
function refs(value:unknown):value is string[]{return Array.isArray(value)&&value.length<=32&&value.every(hash)&&new Set(value).size===value.length;}
function projection(c:OperatingCycle):Omit<OperatingCycle,'stateHash'>{const {stateHash:_stateHash,...body}=c;return body;}
function transition(from:CycleState,kind:CycleCommandKind):CycleState|null{
 const table:Partial<Record<CycleState,Partial<Record<CycleCommandKind,CycleState>>>>={
  DRAFT:{'submit-review':'REVIEW_REQUIRED',reject:'REJECTED',block:'BLOCKED',cancel:'CANCELLED',suspend:'SUSPENDED'},
  REVIEW_REQUIRED:{authorize:'AUTHORIZED',reject:'REJECTED',block:'BLOCKED',cancel:'CANCELLED',suspend:'SUSPENDED'},
  AUTHORIZED:{start:'RUNNING',reject:'REJECTED',block:'BLOCKED',cancel:'CANCELLED',suspend:'SUSPENDED'},
  RUNNING:{'begin-verification':'VERIFYING',block:'BLOCKED',cancel:'CANCELLED',suspend:'SUSPENDED'},
  VERIFYING:{measure:'MEASURED',block:'BLOCKED',cancel:'CANCELLED',suspend:'SUSPENDED'},
  MEASURED:{complete:'COMPLETED',block:'BLOCKED',cancel:'CANCELLED',suspend:'SUSPENDED'},
  SUSPENDED:{recover:'UNKNOWN'},
 };
 return table[from]?.[kind]??null;
}
function append(c:OperatingCycle,command:Signed<CycleCommand>,from:CycleState|null,to:CycleState):void{
 const body={seq:c.events.length+1,kind:command.payload.kind,from,to,command,previous:c.events.at(-1)?.hash??'ROOT'};
 c.events.push({...body,hash:digest(body)});c.nonces.push(command.payload.nonce);
}
function validateCommand(command:Signed<CycleCommand>,authority:string,cycleId:string):void{
 verifySigned(command,authority);const p=command.payload;
 if(!p||p.cycleId!==cycleId||!nonce(p.nonce)||p.kind==='open')throw new Error('Comando de ciclo fuera de alcance');
 if(p.evidenceRefs!==undefined&&!refs(p.evidenceRefs))throw new Error('Referencias de evidencia inválidas');
}
export function openCycle(command:Signed<CycleCommand>,authorityPublicKey:string):OperatingCycle{
 verifySigned(command,authorityPublicKey);const p=command.payload;
 if(p.kind!=='open'||!id(p.cycleId)||!hash(p.objectiveHash)||!Number.isSafeInteger(p.planVersion)||!refs(p.evidenceRefs)||p.evidenceRefs.length===0||!Number.isSafeInteger(p.createdAt)||!Number.isSafeInteger(p.expiresAt)||!p.humanAuthority||fingerprint(authorityPublicKey)!==p.humanAuthority||!nonce(p.nonce))throw new Error('Apertura de ciclo fuera de alcance');
 const planVersion=p.planVersion!,createdAt=p.createdAt!,expiresAt=p.expiresAt!,objectiveHash=p.objectiveHash!,evidenceRefs=p.evidenceRefs!,humanAuthority=p.humanAuthority!;
 if(planVersion<1||expiresAt<=createdAt)throw new Error('Apertura de ciclo fuera de alcance');
 const cycle:OperatingCycle={kind:'supervised-operating-cycle',id:p.cycleId,objectiveHash,planVersion,evidenceRefs:[...evidenceRefs],authorityPublicKey,authorityFingerprint:humanAuthority,createdAt,expiresAt,state:'DRAFT',suspendedFrom:null,nonces:[],events:[],stateHash:''};
 append(cycle,command,null,'DRAFT');cycle.stateHash=digest(projection(cycle));return cycle;
}
export function transitionCycle(input:OperatingCycle,command:Signed<CycleCommand>,now:number):OperatingCycle{
 if(!verifyCycle(input)||!Number.isSafeInteger(now))throw new Error('Ciclo inválido');const cycle=structuredClone(input);validateCommand(command,cycle.authorityPublicKey,cycle.id);
 const p=command.payload;if(cycle.nonces.includes(p.nonce))throw new Error('Replay de ciclo');if(now>cycle.expiresAt&&p.kind!=='recover')throw new Error('Ciclo caducado');
 const to=transition(cycle.state,p.kind);if(!to)throw new Error('Transición de ciclo inválida');
 if(p.kind==='measure'&&(!p.evidenceRefs||p.evidenceRefs.length===0))throw new Error('Medición sin evidencia');
 if(p.kind==='recover'&&cycle.suspendedFrom===null)throw new Error('Recuperación sin suspensión');
 const from=cycle.state;cycle.state=to==='UNKNOWN'?(cycle.suspendedFrom??'UNKNOWN'):to;if(p.kind==='suspend')cycle.suspendedFrom=from;else if(p.kind==='recover')cycle.suspendedFrom=null;
 if(p.evidenceRefs){const merged=[...new Set([...cycle.evidenceRefs,...p.evidenceRefs])];if(merged.length>32)throw new Error('Límite de evidencias del ciclo');cycle.evidenceRefs=merged;}
 append(cycle,command,from,cycle.state);cycle.stateHash=digest(projection(cycle));return cycle;
}
export function verifyCycle(cycle:OperatingCycle):boolean{
 try{
  if(cycle.kind!=='supervised-operating-cycle'||!id(cycle.id)||!hash(cycle.objectiveHash)||!Number.isSafeInteger(cycle.planVersion)||cycle.planVersion<1||!refs(cycle.evidenceRefs)||!cycle.evidenceRefs.length||!Number.isSafeInteger(cycle.createdAt)||!Number.isSafeInteger(cycle.expiresAt)||cycle.expiresAt<=cycle.createdAt||cycle.authorityFingerprint!==fingerprint(cycle.authorityPublicKey)||cycle.stateHash!==digest(projection(cycle))||cycle.nonces.length!==new Set(cycle.nonces).size||cycle.events.length!==cycle.nonces.length)return false;
  let previous='ROOT';let state:CycleState|null=null;let suspendedResume:CycleState|null=null;let expectedEvidence:string[]=[];
  for(const event of cycle.events){
   if(event.seq!==1+cycle.events.indexOf(event)||event.previous!==previous||event.kind!==event.command.payload.kind||event.hash!==digest({seq:event.seq,kind:event.kind,from:event.from,to:event.to,command:event.command,previous:event.previous})||event.command.payload.nonce!==cycle.nonces[event.seq-1]||!nonce(event.command.payload.nonce)||event.command.payload.cycleId!==cycle.id) return false;
   verifySigned(event.command,cycle.authorityPublicKey);
   if(event.seq===1){
    const p=event.command.payload;
    if(event.kind!=='open'||event.from!==null||event.to!=='DRAFT'||p.objectiveHash!==cycle.objectiveHash||p.planVersion!==cycle.planVersion||!refs(p.evidenceRefs)||p.evidenceRefs.length===0||p.createdAt!==cycle.createdAt||p.expiresAt!==cycle.expiresAt||p.humanAuthority!==cycle.authorityFingerprint)return false;
    expectedEvidence=[...p.evidenceRefs];
    state='DRAFT';
   }else{if(event.from!==state|| (event.kind==='recover' ? event.from!=='SUSPENDED'||event.to!==suspendedResume : transition(state!,event.kind)!==event.to))return false;if(event.command.payload.evidenceRefs){const merged=[...new Set([...expectedEvidence,...event.command.payload.evidenceRefs])];if(merged.length>32)return false;expectedEvidence=merged;}if(event.kind==='suspend')suspendedResume=event.from;else if(event.kind==='recover')suspendedResume=null;state=event.to;}
   previous=event.hash;
  }
  if(state!==cycle.state||JSON.stringify(expectedEvidence)!==JSON.stringify(cycle.evidenceRefs))return false;
  if(cycle.state==='SUSPENDED')return suspendedResume!==null&&cycle.suspendedFrom===suspendedResume;
  return suspendedResume===null&&cycle.suspendedFrom===null;
 }catch{return false;}
}
