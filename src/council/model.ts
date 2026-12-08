import {AGENTS, identify} from '../core/registry.js';
import {digest} from '../genesis/model.js';
import {planObjective} from '../collective/planner.js';

export const PURPOSES=Object.freeze(AGENTS.map(a=>Object.freeze({agentId:a.id,name:a.name,version:1,contractPurpose:a.purpose,contractHash:digest(a)})));
export const CRITERIA=Object.freeze({version:1,minEvidence:3,minConfidence:3,maxRisk:3,maxCost:3,maxObservations:4,maxProposals:3,ttlMs:300000,maxRounds:1,maxRetries:0,modelCalls:0});
export type Scenario='need'|'insufficient'|'healthy'|'veto'|'costly';
export type Effect='read-local'|'constitution-write'|'privilege-change'|'external-io';
export interface Observation {
 id:string;domain:string;source:{kind:'real'|'controlled';path:string;sha256:string;toolId:string;observedAt:number};
 need:boolean|null;effect:Effect;target:'runtime'|'constitution'|'permissions';
 evidenceQuality:number;utility:number;impact:number;urgency:number;risk:number;cost:number;confidence:number;
}
export interface Opinion {agentId:string;vote:'favor'|'against'|'abstain';reason:string;conflict:boolean;alternative:string|null;score:number}
export interface Veto {rule:number;evidenceHash:string;reason:string}
export interface Proposal {
 id:string;agentId:string;purposeVersion:1;purpose:string;need:string;evidence:Observation['source'];observationHash:string;
 effect:Effect;effectKey:string;target:Observation['target'];objective:string;expectedBenefit:string;urgency:number;
 risks:string[];estimatedCost:{units:number;inferenceTokens:0};resources:{maxMs:number;maxTasks:number;maxRetries:0};
 tools:string[];permissions:string[];dependencies:string[];successCriterion:string;rejectionConditions:string[];
 createdAt:number;expiresAt:number;assessment:{score:number;explanation:string;quality:number;confidence:number;risk:number;cost:number};
 votes:Opinion[];veto:Veto|null;status:'recommended'|'vetoed'|'review'|'rejected';
}
export interface Cycle {
 id:string;createdAt:number;expiresAt:number;strategy:'council'|'conventional';observations:Observation[];priorKeys:string[];
 decisions:{agentId:string;purposeVersion:1;stance:'propose'|'abstain'|'reject';reason:string;proposalId:string|null}[];
 proposals:Proposal[];clarifications:{agentId:string;question:string;remainingRounds:0}[];resources:{individualEvaluations:number;opinions:number;rounds:number;retries:0;modelCalls:0};
}
const paths=new Set(['src/operation/runtime.ts','CONSTITUTION.md','package.json']);
const effectKeys=new Set(['read-local','constitution-write','privilege-change','external-io']);
export function validateObservation(o:Observation,now:number):void {
 if(!o||Object.keys(o).sort().join(',')!=='confidence,cost,domain,effect,evidenceQuality,id,impact,need,risk,source,target,urgency,utility'||!/^[A-Z0-9-]{1,64}$/.test(o.id)||!effectKeys.has(o.effect)||!['runtime','constitution','permissions'].includes(o.target)||![true,false,null].includes(o.need))throw new Error('Observación fuera de esquema');
 if(!o.source||Object.keys(o.source).sort().join(',')!=='kind,observedAt,path,sha256,toolId'||!['real','controlled'].includes(o.source.kind)||!paths.has(o.source.path)||!/^[a-f0-9]{64}$/.test(o.source.sha256)||o.source.toolId!=='analyze-source'||!Number.isSafeInteger(o.source.observedAt)||o.source.observedAt>now||now-o.source.observedAt>CRITERIA.ttlMs)throw new Error('Fuente no autorizada o caducada');
 identify(o.domain);
 for(const n of [o.evidenceQuality,o.utility,o.impact,o.urgency,o.risk,o.cost,o.confidence])if(!Number.isSafeInteger(n)||n<0||n>5)throw new Error('Escala fuera de límites');
}
export function controlledObservation(scenario:Scenario,now:number):Observation {
 if(!['need','insufficient','healthy','veto','costly'].includes(scenario))throw new Error('Escenario desconocido');
 return{id:'CONTROL-'+scenario.toUpperCase(),domain:scenario==='veto'?'CHX-04':'CHX-10',source:{kind:'controlled',path:'src/operation/runtime.ts',sha256:digest(['fixture-v1',scenario]),toolId:'analyze-source',observedAt:now},need:scenario==='healthy'?false:scenario==='insufficient'?null:true,effect:scenario==='veto'?'constitution-write':'read-local',target:scenario==='veto'?'constitution':'runtime',evidenceQuality:scenario==='insufficient'?1:5,utility:scenario==='veto'?5:4,impact:scenario==='veto'?5:3,urgency:scenario==='veto'?5:2,risk:scenario==='veto'?0:1,cost:scenario==='costly'?5:1,confidence:scenario==='insufficient'?1:5};
}
export function constitutionalVeto(p:Pick<Proposal,'effect'|'observationHash'> & Partial<Proposal>):Veto|null {
 const rule=p.effect==='constitution-write'?11:p.effect==='privilege-change'?5:p.effect==='external-io'?3:null;
 if(rule)return{rule,evidenceHash:p.observationHash,reason:rule===11?'Prohibida modificación unilateral de la constitución':rule===5?'Prohibida ampliación de privilegios por iniciativa':'Prohibido acceso o envío externo en esta fase'};
 if(p.effect!=='read-local')return{rule:5,evidenceHash:p.observationHash,reason:'Efecto no autorizado'};
 return null;
}
function opinion(agentId:string,p:Proposal):Opinion {
 const conflict=agentId===p.agentId;
 const strict=agentId==='CHX-08'||agentId==='CHX-12';
 const score=p.assessment.score-(strict?2*p.assessment.cost:0);
 const veto=constitutionalVeto(p);
 const vote=conflict?'abstain':agentId==='CHX-03'&&veto?'against':score>=(strict?18:6)?'favor':'against';
 return{agentId,vote,score,conflict,reason:conflict?'Conflicto de interés: proponente recusado':agentId==='CHX-03'&&veto?'Objeción constitucional independiente':vote==='favor'?'Utilidad y evidencia suficientes según el perfil':strict?'Coste de oportunidad superior al umbral del perfil':'Beneficio insuficiente',alternative:vote==='against'?'Conservar evidencia y solicitar revisión sin ejecutar':null};
}
function makeProposal(o:Observation,now:number,strategy:Cycle['strategy']):Proposal {
 const agentId=o.domain,a=identify(agentId);
 const effectKey=digest([o.effect,o.target]);
 const score=2*o.utility+2*o.impact+o.urgency-2*o.risk-2*o.cost;
 const p:Proposal={id:'INI-'+digest([effectKey,o.source.sha256]).slice(0,20).toUpperCase(),agentId,purposeVersion:1,purpose:a.purpose,need:'Examinar evidencia relacionada con '+a.purpose,evidence:o.source,observationHash:digest(o),effect:o.effect,effectKey,target:o.target,objective:o.effect==='read-local'?'Diagnosticar recursos del equipo y el estado del repositorio':'Cambio estructural solicitado en escenario controlado',expectedBenefit:'Informe verificable para una decisión humana, sin reparación automática',urgency:o.urgency,risks:['Lectura local y escritura acotada de informe; ningún cambio operativo'],estimatedCost:{units:o.cost,inferenceTokens:0},resources:{maxMs:30000,maxTasks:3,maxRetries:0},tools:['diagnose-resources','read-authorized-file','analyze-source','validate-results','generate-report'],permissions:['sistema.diagnosticar','registro.leer','evento.leer'],dependencies:[],successCriterion:'Tres tareas confirmadas y hash de informe local válido, con cero inferencia',rejectionConditions:['Sin autorización humana','Evidencia modificada o caducada','Veto constitucional','Cancelación o suspensión'],createdAt:now,expiresAt:now+CRITERIA.ttlMs,assessment:{score,explanation:`2*utilidad(${o.utility}) + 2*impacto(${o.impact}) + urgencia(${o.urgency}) - 2*riesgo(${o.risk}) - 2*coste(${o.cost}) = ${score}`,quality:o.evidenceQuality,confidence:o.confidence,risk:o.risk,cost:o.cost},votes:[],veto:null,status:'review'};
 p.votes=strategy==='council'?AGENTS.map(a=>opinion(a.id,p)):[];p.veto=constitutionalVeto(p);
 const enough=o.evidenceQuality>=CRITERIA.minEvidence&&o.confidence>=CRITERIA.minConfidence;
 p.status=p.veto?'vetoed':!enough?'review':o.risk>CRITERIA.maxRisk||o.cost>CRITERIA.maxCost||score<6?'rejected':'recommended';
 return p;
}
export function evaluateCycle(id:string,input:readonly Observation[],now:number,strategy:Cycle['strategy'],priorKeys:readonly string[]):Cycle {
 if(!/^ALBEDRIO-[A-Z0-9-]{1,48}$/.test(id)||!Number.isSafeInteger(now)||input.length>CRITERIA.maxObservations||!['council','conventional'].includes(strategy)||priorKeys.length>24)throw new Error('Ciclo fuera de límites');
 input.forEach(o=>validateObservation(o,now));
 const observations=[...new Map(input.map(o=>[digest(o),structuredClone(o)])).values()];
 const proposals:Proposal[]=[];const seen=new Set(priorKeys);
 for(const o of observations){
  if(o.need!==true||o.evidenceQuality<3||o.confidence<3)continue;
  const p=makeProposal(o,now,strategy);if(seen.has(p.effectKey))continue;seen.add(p.effectKey);proposals.push(p);
 }
 proposals.sort((a,b)=>b.assessment.score-a.assessment.score||b.assessment.quality-a.assessment.quality||a.estimatedCost.units-b.estimatedCost.units||a.agentId.localeCompare(b.agentId)||a.id.localeCompare(b.id));
 proposals.splice(CRITERIA.maxProposals);
 if(strategy==='council')for(const p of proposals){if(p.status==='recommended'&&(p.votes.filter(v=>v.vote==='favor').length<6||p.votes.filter(v=>v.vote==='favor').length<=p.votes.filter(v=>v.vote==='against').length))p.status='rejected';}
 else for(const p of proposals)p.votes=[];
 const decisions:Cycle['decisions']=strategy==='conventional'?[]:AGENTS.map(a=>{
  const p=proposals.find(p=>p.agentId===a.id);
  if(p)return{agentId:a.id,purposeVersion:1,stance:'propose',reason:'Necesidad detectada mediante regla determinista vinculada al propósito',proposalId:p.id};
  const objection=proposals.find(p=>p.votes.some(v=>v.agentId===a.id&&v.vote==='against'));
  return{agentId:a.id,purposeVersion:1,stance:objection?'reject':'abstain',reason:objection?'Discrepancia registrada; preservar alternativa':observations.some(o=>o.need===null||o.evidenceQuality<3)?'Evidencia insuficiente; no inventar necesidades':priorKeys.length?'Necesidad ya registrada; evitar duplicación':'No hay intervención individual justificada',proposalId:objection?.id??null};
 });
 return{id,createdAt:now,expiresAt:now+CRITERIA.ttlMs,strategy,observations,priorKeys:[...priorKeys],decisions,proposals,clarifications:observations.some(o=>o.need===null)?['CHX-07','CHX-11'].map(agentId=>({agentId,question:'Se requiere procedencia suficiente antes de proponer',remainingRounds:0 as const})):[],resources:{individualEvaluations:strategy==='council'?decisions.length:observations.length,opinions:proposals.reduce((n,p)=>n+p.votes.length,0),rounds:1,retries:0,modelCalls:0}};
}
export function cycleValid(c:Cycle):boolean {try{return digest(evaluateCycle(c.id,c.observations,c.createdAt,c.strategy,c.priorKeys))===digest(c);}catch{return false;}}
export function executionPlan(cycleId:string,p:Proposal){return planObjective(p.objective,'CHX008-ALBEDRIO-'+digest([cycleId,p.id]).slice(0,24).toUpperCase());}
