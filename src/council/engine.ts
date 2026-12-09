import {IntegrityStore,defaultReferenceDirectory} from '../persistence/integrity.js';
import {readFileSync,realpathSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import type {DocumentStore} from '../persistence/store.js';
import {digest,verifySigned,fingerprint,type Signed} from '../genesis/model.js';
import {createToolRegistry,type CollectiveMemoryFact} from '../collective/tools.js';
import type {CollectivePlan} from '../collective/planner.js';
import {PURPOSES,CRITERIA,evaluateCycle,cycleValid,constitutionalVeto,executionPlan,type Observation,type Cycle} from './model.js';

export interface CouncilPolicy {kind:'council-policy';id:string;authority:string;constitutionHash:string;purposesHash:string;criteriaHash:string;expiresAt:number;maxCycles:8;maxTokens:0}
export interface CouncilLink {ledgerId:string;cycleId:string;proposalId:string;authorizationHash:string}
export interface Authorization {kind:'authorize';cycleId:string;proposalId:string;queueId:string;planHash:string;observationHash:string;expiresAt:number;nonce:string}
interface Event {seq:number;kind:string;subjectHash:string;previous:string;hash:string}
export interface SupervisorConflict {kind:'supervisor-conflict';cycleId:string;reason:'personal-interest'|'proponent-benefit'|'other';nonce:string}
export interface CouncilState {supervisorConflicts?:Record<string,Signed<SupervisorConflict>>;schema:1;policy:Signed<CouncilPolicy>;purposes:typeof PURPOSES;cycles:Record<string,Cycle>;grants:Record<string,Signed<Authorization>>;cancelled:string[];learning:Record<string,string>;nonces:string[];events:Event[]}
type Signer=<T>(payload:T)=>Signed<T>;
type Observe={kind:'observe';id:string;observations:Observation[];strategy:Cycle['strategy'];nonce:string;at:number;learnedKeys:string[]};
type Control={kind:'cancel';cycleId:string;nonce:string}|{kind:'learning';cycleId:string;memoryId:string;nonce:string};
const token=(s:string)=>typeof s==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(s);
export function sourceHash(repository:string,path:string):string {
 if(!['CONSTITUTION.md','src/operation/runtime.ts','package.json'].includes(path))throw new Error('Fuente fuera de alcance');
 const file=join(realpathSync(repository),path);
 if(lstatSync(file).isSymbolicLink()||realpathSync(file).toLowerCase()!==resolve(repository,path).toLowerCase()||!lstatSync(file).isFile()||lstatSync(file).size>131072)throw new Error('Fuente indirecta o demasiado grande');
 return createHash('sha256').update(readFileSync(file)).digest('hex');
}
export function verifyCouncil(input:Signed<CouncilState>,root:string):boolean {
 try {
  verifySigned(input,root);const s=input.payload,p=s.policy.payload;verifySigned(s.policy,root);
  if(!Number.isSafeInteger(p.expiresAt)||!token(p.id)||!/^[a-f0-9]{64}$/.test(p.constitutionHash)||s.schema!==1||p.kind!=='council-policy'||p.maxTokens!==0||p.maxCycles!==8||p.purposesHash!==digest(PURPOSES)||p.criteriaHash!==digest(CRITERIA)||digest(s.purposes)!==digest(PURPOSES)||Object.keys(s.cycles).length>8||new Set(s.nonces).size!==s.nonces.length||s.nonces.length>128||s.events.length!==s.nonces.length||fingerprint(p.authority)===fingerprint(root))return false;
  for(const [id,c] of Object.entries(s.cycles))if(c.id!==id||!cycleValid(c))return false;
  for(const grant of Object.values(s.grants)){verifySigned(grant,p.authority);const a=grant.payload,c=s.cycles[a.cycleId],proposal=c?.proposals.find(p=>p.id===a.proposalId);if(a.kind!=='authorize'||!token(a.queueId)||!proposal||proposal.status!=='recommended'||a.planHash!==digest(executionPlan(c!.id,proposal))||a.observationHash!==proposal.observationHash)return false;}
  for(const [id,c] of Object.entries(s.supervisorConflicts??{})){verifySigned(c,p.authority);if(c.payload.kind!=='supervisor-conflict'||c.payload.cycleId!==id||!s.cycles[id]||!['personal-interest','proponent-benefit','other'].includes(c.payload.reason))return false;}
  let previous='ROOT',seq=0;for(const {hash,...event} of s.events){if(event.seq!==++seq||event.previous!==previous||hash!==digest(event))return false;previous=hash;}
  return true;
 }catch{return false;}
}
export class Council {
 private readonly store:DocumentStore;
 constructor(store:DocumentStore,readonly id:string,private readonly root:string,private readonly clock:()=>number=Date.now){const context=fingerprint(root);this.store=store instanceof IntegrityStore?store:new IntegrityStore(store,defaultReferenceDirectory(context),context);}
 async initialize(policy:Signed<CouncilPolicy>,signer:Signer){
  verifySigned(policy,this.root);const p=policy.payload;
  if(p.id!==this.id||p.expiresAt<=this.clock()||p.expiresAt>this.clock()+3600000||p.constitutionHash!==sourceHash('.','CONSTITUTION.md'))throw new Error('Política del Consejo fuera de alcance');
  await this.store.transact<Signed<CouncilState>,void>(this.id,row=>{if(row)throw new Error('No reiniciar Consejo');const proof=signer<CouncilState>({schema:1,policy,purposes:PURPOSES,cycles:{},grants:{},cancelled:[],learning:{},nonces:[],events:[]});if(!verifyCouncil(proof,this.root))throw new Error('Firmante o política inválidos');return{state:proof,result:undefined};});
 }
 async snapshot(){const row=await this.store.read<Signed<CouncilState>>(this.id);if(!row||!verifyCouncil(row.state,this.root))throw new Error('Integridad del Consejo inválida');return row.state;}
 private async change<T>(command:Signed<{kind:string;nonce:string}>,signer:Signer,fn:(s:CouncilState)=>T){
  return this.store.transact<Signed<CouncilState>,T>(this.id,row=>{
   if(!row||!verifyCouncil(row.state,this.root))throw new Error('Consejo alterado');const s=row.state.payload;
   verifySigned(command,s.policy.payload.authority);
   if(command.payload.kind!=='cancel'&&s.policy.payload.constitutionHash!==sourceHash('.','CONSTITUTION.md'))throw new Error('Constitución distinta a la política anclada');
   if(!token(command.payload.nonce)||s.nonces.includes(command.payload.nonce)||s.nonces.length>=128||(s.policy.payload.expiresAt<=this.clock()&&!['cancel','supervisor-conflict'].includes(command.payload.kind)))throw new Error('Replay o política vencida');
   s.nonces.push(command.payload.nonce);const result=fn(s);
   const event={seq:s.events.length+1,kind:command.payload.kind,subjectHash:digest(command),previous:s.events.at(-1)?.hash??'ROOT'};s.events.push({...event,hash:digest(event)});
   const proof=signer(s);if(!verifyCouncil(proof,this.root))throw new Error('Invariante del Consejo inválida');return{state:proof,result};
  });
 }
 async observe(input:Signed<Observe>,signer:Signer){const c=structuredClone(input);return this.change(c,signer,s=>{
  if(c.payload.kind!=='observe'||c.payload.id.startsWith('ALBEDRIO-EDEN-')||s.cycles[c.payload.id]||Object.keys(s.cycles).length>=8||Math.abs(c.payload.at-this.clock())>1000||c.payload.learnedKeys.length>8)throw new Error('Ciclo repetido o fuera de límites');
  const prior=Object.values(s.cycles).filter(x=>x.expiresAt>this.clock()&&x.strategy===c.payload.strategy).flatMap(x=>x.proposals.map(p=>p.effectKey));
  const cycle=evaluateCycle(c.payload.id,c.payload.observations,c.payload.at,c.payload.strategy,[...new Set([...prior,...c.payload.learnedKeys])]);s.cycles[cycle.id]=cycle;return cycle;
 });}
 async authorize(input:Signed<Authorization>,signer:Signer):Promise<CouncilLink>{const c=structuredClone(input);return this.change(c,signer,s=>{
  const a=c.payload,cycle=s.cycles[a.cycleId],p=cycle?.proposals.find(p=>p.id===a.proposalId);
  if(a.kind!=='authorize'||!token(a.queueId)||!p||p.status!=='recommended'||constitutionalVeto(p)||cycle!.observations.some(o=>o.source.kind!=='real')||s.supervisorConflicts?.[a.cycleId]||this.clock()<cycle!.createdAt||s.cancelled.includes(a.cycleId)||s.grants[a.cycleId]||a.expiresAt<=this.clock()||!Number.isSafeInteger(a.expiresAt)||a.expiresAt>Math.min(p.expiresAt,s.policy.payload.expiresAt)||a.planHash!==digest(executionPlan(a.cycleId,p))||a.observationHash!==p.observationHash)throw new Error('Recomendación no es una autorización o está vetada');
  this.checkSources(cycle!,'.');s.grants[a.cycleId]=c;return{ledgerId:this.id,cycleId:a.cycleId,proposalId:p.id,authorizationHash:digest(c)};
 });}
 private checkSources(cycle:Cycle,repository:string){for(const o of cycle.observations)if(o.source.kind==='real'&&sourceHash(repository,o.source.path)!==o.source.sha256)throw new Error('Evidencia modificada desde observación');}
 async assertExecution(link:CouncilLink,plan:CollectivePlan,repository:string,queueId:string){
  const s=(await this.snapshot()).payload,p=s.policy.payload,c=s.cycles[link.cycleId],proposal=c?.proposals.find(p=>p.id===link.proposalId),grant=s.grants[link.cycleId];
  if(link.cycleId.startsWith('ALBEDRIO-EDEN-')||link.ledgerId!==this.id||grant?.payload.queueId!==queueId||!proposal||proposal.status!=='recommended'||constitutionalVeto(proposal)||!grant||digest(grant)!==link.authorizationHash||grant.payload.proposalId!==proposal.id||s.supervisorConflicts?.[c!.id]||this.clock()<c!.createdAt||s.cancelled.includes(c!.id)||this.clock()>=Math.min(c!.expiresAt,grant.payload.expiresAt,p.expiresAt)||digest(plan)!==grant.payload.planHash||p.constitutionHash!==sourceHash(repository,'CONSTITUTION.md'))throw new Error('Veto o autorización del Consejo no vigente');
  this.checkSources(c!,repository);
 }
 async declareConflict(input:Signed<SupervisorConflict>,signer:Signer){const c=structuredClone(input);await this.change(c,signer,s=>{if(c.payload.kind!=='supervisor-conflict'||!s.cycles[c.payload.cycleId]||!['personal-interest','proponent-benefit','other'].includes(c.payload.reason)||s.supervisorConflicts?.[c.payload.cycleId])throw new Error('Declaración de conflicto inválida o repetida');s.supervisorConflicts??={};s.supervisorConflicts[c.payload.cycleId]=c;});}
 async control(input:Signed<Control>,signer:Signer){const c=structuredClone(input);await this.change(c,signer,s=>{
  const cycle=s.cycles[c.payload.cycleId];if(!cycle)throw new Error('Ciclo desconocido');
  if(c.payload.kind==='cancel'){if(!s.cancelled.includes(cycle.id))s.cancelled.push(cycle.id);}
  else if(c.payload.kind==='learning'){if(!token(c.payload.memoryId)||s.learning[cycle.id])throw new Error('Aprendizaje duplicado');s.learning[cycle.id]=c.payload.memoryId;}
  else throw new Error('Control desconocido');
 });}
}
export async function observeAuthorized(repository:string,memory:readonly CollectiveMemoryFact[]=[]):Promise<Observation[]> {
 const tools=createToolRegistry(),context={repository,missionId:'CHX008-ALBEDRIO-OBSERVE',reportDirectory:'var/console/reports',memory};
 const result=await tools.execute('analyze-source','CHX-04',{path:'src/operation/runtime.ts'},context);
 const output=result.output as {findings:unknown[]};
 return[{id:'WORKER-DIAGNOSTIC-GAP',domain:'CHX-10',source:{kind:'real',path:'src/operation/runtime.ts',sha256:sourceHash(repository,'src/operation/runtime.ts'),toolId:'analyze-source',observedAt:Date.now()},need:output.findings.length>0,effect:'read-local',target:'runtime',evidenceQuality:5,utility:4,impact:3,urgency:2,risk:1,cost:1,confidence:5}];
}
