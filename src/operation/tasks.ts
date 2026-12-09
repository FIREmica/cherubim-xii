import{readFileSync,realpathSync,lstatSync}from'node:fs';
import{join,resolve}from'node:path';
import{createHash}from'node:crypto';
import{digest}from'../genesis/model.js';
import{classify}from'../memory/engine.js';
import{executeCollectiveMission,verifyCollectiveExecution,type CollectiveExecution}from'../collective/engine.js';
import{validatePlan,type CollectivePlan}from'../collective/planner.js';
import type{CollectiveMemoryFact}from'../collective/tools.js';
import type {CouncilLink} from '../council/engine.js';
import { validEdenMissionBinding, type EdenMissionBinding } from '../eden/memory.js';
export const EDEN_VALIDATION_JOB='OPERACION-EDEN-VALIDATION-0001';
export const isEdenValidation=(id:string)=>id.startsWith('OPERACION-EDEN-VALIDATION-');
export type StaticTaskKind='synthetic-priority'|'local-doc-inventory';
export type TaskKind=StaticTaskKind|'collective-mission';
export type Spec=
 |{id:'OPERACION-EDEN-0001';kind:'eden-diagnostic';expectedResultHash:string}
 |{id:string;kind:StaticTaskKind;expectedResultHash:string}
 |{id:string;kind:'collective-mission';expectedResultHash:string;collectivePlan:CollectivePlan;council?:CouncilLink;eden?:EdenMissionBinding};
export interface Result{synthetic:boolean;label?:'urgent'|'routine';files?:{path:string;bytes:number;sha256:string}[];collective?:CollectiveExecution}
function calculate(kind:StaticTaskKind,repository:string):Result{
 if(kind==='synthetic-priority')return{synthetic:true,label:classify({subject:'storage server',state:'offline',impact:'blocked'})};
 if(kind!=='local-doc-inventory')throw new Error('Tarea fuera del alcance');
 const root=realpathSync(repository);const files=['CONSTITUTION.md','package.json'].map(path=>{
  const file=join(root,path);if(lstatSync(file).isSymbolicLink()||realpathSync(file).toLowerCase()!==resolve(root,path).toLowerCase()||!lstatSync(file).isFile()||lstatSync(file).size>131072)throw new Error('Archivo fuera del alcance');
  const bytes=readFileSync(file);return{path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 });return{synthetic:false,files};
}
export function makeSpec(id:string,kind:StaticTaskKind,repository:string):Extract<Spec,{kind:StaticTaskKind}>{if(!/^OPERACION-[A-Z0-9-]{1,50}$/.test(id))throw new Error('ID inválida');return{id,kind,expectedResultHash:digest(calculate(kind,repository))};}
export function makeCollectiveSpec(plan:CollectivePlan,council?:CouncilLink,eden?:EdenMissionBinding):Extract<Spec,{kind:'collective-mission'}>{if(!validatePlan(plan)||!/^CHX008-[A-Z0-9-]{1,60}$/.test(plan.missionId)||(council&&eden)||(eden&&(!validEdenMissionBinding(eden)||!plan.missionId.startsWith('CHX008-EDEN-'))))throw new Error('Plan o vínculo EDEN inválido');return{id:plan.missionId,kind:'collective-mission',expectedResultHash:digest(plan),collectivePlan:structuredClone(plan),...(council?{council:structuredClone(council)}:{}),...(eden?{eden:structuredClone(eden)}:{})};}
export function validateSpec(spec:Spec):boolean{
 if(!spec||typeof spec!=='object'||typeof spec.id!=='string'||typeof spec.expectedResultHash!=='string'||!/^[a-f0-9]{64}$/.test(spec.expectedResultHash))return false;
 if(spec.kind==='eden-diagnostic')return spec.id==='OPERACION-EDEN-0001'&&Object.keys(spec).sort().join(',')==='expectedResultHash,id,kind';
 if(spec.kind==='collective-mission'){
  const keys=Object.keys(spec).sort().join(',');
  if(spec.council?.cycleId.startsWith('ALBEDRIO-EDEN-')||(spec.council&&spec.eden))return false;
  if(spec.eden&&(!validEdenMissionBinding(spec.eden)||!spec.id.startsWith('CHX008-EDEN-')))return false;
  if(spec.council&&(Object.keys(spec.council).sort().join(',')!=='authorizationHash,cycleId,ledgerId,proposalId'||spec.council.ledgerId!=='console-council'||!/^ALBEDRIO-[A-Z0-9-]{1,48}$/.test(spec.council.cycleId)||!/^INI-[A-F0-9]{20}$/.test(spec.council.proposalId)||!/^[a-f0-9]{64}$/.test(spec.council.authorizationHash)))return false;
  if(spec.id.startsWith('CHX008-ALBEDRIO-')&&!spec.council)return false;
  const expectedKeys=['collectivePlan','expectedResultHash','id','kind',...(spec.council?['council']:[]),...(spec.eden?['eden']:[])].sort().join(',');
  return keys===expectedKeys&&!!spec.collectivePlan&&spec.collectivePlan.missionId===spec.id&&validatePlan(spec.collectivePlan)&&spec.expectedResultHash===digest(spec.collectivePlan);
 }
 return Object.keys(spec).sort().join(',')==='expectedResultHash,id,kind'&&/^OPERACION-[A-Z0-9-]{1,50}$/.test(spec.id)&&['synthetic-priority','local-doc-inventory'].includes(spec.kind);
}
export function canExecuteSpec(spec:Spec):boolean{return validateSpec(spec)&&(spec.kind!=='collective-mission'||!!spec.collectivePlan?.executable);}
export function verifySpecResult(spec:Spec,result:Result):boolean{
 if(!canExecuteSpec(spec)||spec.kind==='eden-diagnostic')return false;
 if(spec.kind==='collective-mission')return !!spec.collectivePlan&&!!result.collective&&verifyCollectiveExecution(spec.collectivePlan,result.collective);
 return digest(result)===spec.expectedResultHash;
}
export function executeSpec(spec:Exclude<Spec,{kind:'collective-mission'}>,repository:string):Result{
 if(!validateSpec(spec)||spec.kind==='eden-diagnostic')throw new Error('Spec inválida o requiere autoridad EDEN');
 const result=calculate(spec.kind,repository);if(digest(result)!==spec.expectedResultHash)throw new Error('Entrada modificada desde aprobación');return result;
}
export async function executeCollectiveSpec(spec:Extract<Spec,{kind:'collective-mission'}>,repository:string,memory:readonly CollectiveMemoryFact[]=[],liveEvidence:{evidence:string;tokens:number}|null=null,onTask?:((task:{id:string;agentId:string},status:'running'|'completed'|'blocked',resultHash:string|null)=>void|Promise<void>)|null):Promise<Result>{
 if(!canExecuteSpec(spec))throw new Error('Spec inválida o pendiente de revisión');
 return{synthetic:false,collective:await executeCollectiveMission(spec.collectivePlan,repository,memory,undefined,liveEvidence,onTask)};
}
