import {AGENTS} from '../core/registry.js';
import {PURPOSES,evaluateCycle,CRITERIA,type Observation,type Cycle} from '../council/model.js';
import {observeAuthorized,sourceHash} from '../council/engine.js';
import {digest,verifySigned,fingerprint,type Signed} from '../genesis/model.js';
import {IntegrityStore} from '../persistence/integrity.js';

const descriptions=[
 ['CUSTODIA','Preservar identidades y accesos','Preserve identities and access','Concesiones inválidas detectadas','Invalid grants detected'],
 ['CUSTODIA','Detectar amenazas sin contener automáticamente','Detect threats without automatic containment','Alertas sustentadas','Evidence-backed alerts'],
 ['CUSTODIA','Verificar constitución y permisos','Check constitution and permissions','Veto respetado','Veto respected'],
 ['MINISTERIUM','Proponer soluciones aisladas','Propose isolated solutions','Candidatos verificables','Verifiable candidates'],
 ['MINISTERIUM','Ejecutar solo misiones concedidas','Execute only granted missions','Resultados únicos','Unique results'],
 ['MINISTERIUM','Diagnosticar y proponer recuperación','Diagnose and propose recovery','Fallos clasificados','Classified failures'],
 ['FOEDUS','Preservar conocimiento revisado','Preserve reviewed knowledge','Procedencia y ACL válidas','Valid provenance and ACL'],
 ['FOEDUS','Planificar objetivos y dependencias','Plan objectives and dependencies','Planes revisables','Reviewable plans'],
 ['FOEDUS','Coordinar y comunicar resultados','Coordinate and communicate results','Mensajes trazables','Traceable messages'],
 ['VIGILANTIA','Observar anomalías operativas','Observe operational anomalies','Necesidades con evidencia','Evidence-backed needs'],
 ['VIGILANTIA','Investigar fuentes permitidas','Investigate permitted sources','Hallazgos sustentados','Supported findings'],
 ['VIGILANTIA','Evaluar resultados y mejoras','Evaluate outcomes and improvements','Comparaciones verificables','Verifiable comparisons']
] as const;
export const MANDATES=Object.freeze(AGENTS.map((a,i)=>Object.freeze({
 agentId:a.id,name:a.name,contractHash:PURPOSES[i]!.contractHash,contractPurpose:a.purpose,
 order:descriptions[i]![0],responsibility:descriptions[i]![1],responsibilityEn:descriptions[i]![2],
 metric:descriptions[i]![3],metricEn:descriptions[i]![4],
 permissions:Object.freeze([...a.permissions]),jurisdiction:'local-authorized-project',
 observationTools:Object.freeze(a.id==='CHX-10'?['analyze-source (Council host; not a direct grant)']:[]),
 resources:Object.freeze(a.id==='CHX-10'?['src/operation/runtime.ts']:[]),
 dependencies:Object.freeze(['Council XII','Human supervisor']),memory:'existing ACL and human admission only',
 abstention:'no sufficient evidence or mandate inactive',maxTokens:0 as const,maxWindowMs:300000,maxMissions:1,
 executionAuthority:false as const,supervisor:'human' as const
})));
type MandateStatus='active'|'suspended'|'revoked';
interface RecordState {agentId:string;version:number;status:MandateStatus;definitionHash:string}
type Action='assign'|'review'|'suspend'|'resume'|'revoke';
interface Command {kind:'mandatum';action:Action;agentId:string;expectedVersion:number|null;at:number;nonce:string;catalogHash:string}
interface EdenCommand {kind:'eden-prepare';id:'EDEN-0001';mandatesHash:string;at:number;nonce:string;snapshotHash:string}
export interface EdenPreview {id:'EDEN-0001';mandatesHash:string;observations:Observation[];constitutionHash:string;decisions:{agentId:string;stance:'observe'|'abstain';reason:string}[];council:Cycle;conventional:Cycle;selectedProposalId:string|null;executionAuthorized:false;modelCalls:0;status:'review-required'|'abstained';expiresAt:number;metrics:{observationCount:number;CouncilEvaluations:number;conventionalEvaluations:number;CouncilProposals:number;conventionalProposals:number}}
type Event=Signed<Command|EdenCommand>;
export interface MandatumState {schema:1;catalogHash:string;records:RecordState[];commands:Event[];eden:EdenPreview|null}
type Signer=<T>(payload:T)=>Signed<T>;
const catalogHash=digest(MANDATES);
const nonce=(n:string)=>typeof n==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(n);
const sameKeys=(o:object,keys:string)=>Object.keys(o).sort().join(',')===keys;
export function command(action:Action,agentId:string,expectedVersion:number|null,at:number,n:string):Command{return{kind:'mandatum',action,agentId,expectedVersion,at,nonce:n,catalogHash}}
function validateCommand(c:Command){if(!sameKeys(c,'action,agentId,at,catalogHash,expectedVersion,kind,nonce')||c.catalogHash!==catalogHash||!['assign','review','suspend','resume','revoke'].includes(c.action))throw Error('Mandato fuera de esquema');}
function applyRecords(records:RecordState[],c:Command):RecordState[]{
 validateCommand(c);
 if(c.action==='assign'){if(records.length||c.agentId!=='ALL'||c.expectedVersion!==null)throw Error('Asignación ya realizada o inválida');return MANDATES.map(m=>({agentId:m.agentId,version:1,status:'active',definitionHash:digest(m)}))}
 const old=records.find(r=>r.agentId===c.agentId);
 if(!old||old.version!==c.expectedVersion||old.status==='revoked')throw Error('Versión o estado de mandato inválido');
 if((c.action==='review'&&old.status!=='active')||(c.action==='suspend'&&old.status!=='active')||(c.action==='resume'&&old.status!=='suspended'))throw Error('Transición denegada');
 const status:MandateStatus=c.action==='suspend'?'suspended':c.action==='revoke'?'revoked':'active';
 return records.map(r=>r.agentId===old.agentId?{...r,version:r.version+1,status}:r);
}
function preview(records:RecordState[],c:Omit<EdenCommand,'snapshotHash'>,observations:Observation[],constitutionHash:string):EdenPreview{
 if(!sameKeys(c,'at,id,kind,mandatesHash,nonce')||c.id!=='EDEN-0001'||records.length!==12||c.mandatesHash!==digest(records)||observations.length>1||!/^[a-f0-9]{64}$/.test(constitutionHash))throw Error('Plan EDEN inválido');
 // Fuente única del Consejo actual: no se habilitan rutas ni efectos nuevos.
 for(const o of observations)if(o.source.kind!=='real'||o.domain!=='CHX-10'||o.source.path!=='src/operation/runtime.ts'||o.effect!=='read-local'||o.target!=='runtime')throw Error('Observación EDEN fuera de alcance');
 // En esta etapa no se delibera con un mandato no vigente: abstencion conservadora.
 const eligible=records.every(r=>r.status==='active')?observations:[];
 const decisions=records.map(r=>({agentId:r.agentId,stance:(eligible.some(o=>o.domain===r.agentId&&o.need===true)?'observe':'abstain') as 'observe'|'abstain',reason:r.status!=='active'?'mandate-inactive':eligible.some(o=>o.domain===r.agentId&&o.need===true)?'authorized-observation':eligible.length===0?'no-eligible-observation':'no-role-specific-evidence'}));
 const council=evaluateCycle('ALBEDRIO-EDEN-0001',eligible,c.at,'council',[]);
 const conventional=evaluateCycle('ALBEDRIO-EDEN-0001',eligible,c.at,'conventional',[]);
 const selected=council.proposals.find(p=>p.status==='recommended'&&!p.veto);
 return{id:c.id,mandatesHash:c.mandatesHash,observations:structuredClone(observations),constitutionHash,decisions,council,conventional,selectedProposalId:selected?.id??null,executionAuthorized:false,modelCalls:0,status:selected?'review-required':'abstained',expiresAt:c.at+CRITERIA.ttlMs,metrics:{observationCount:eligible.length,CouncilEvaluations:council.resources.individualEvaluations,conventionalEvaluations:conventional.resources.individualEvaluations,CouncilProposals:council.proposals.length,conventionalProposals:conventional.proposals.length}};
}
export function verifyMandatum(proof:Signed<MandatumState>,root:string,human:string):boolean{try{
 verifySigned(proof,root);const s=proof.payload;if(fingerprint(root)===fingerprint(human)||!sameKeys(s,'catalogHash,commands,eden,records,schema')||s.schema!==1||s.catalogHash!==catalogHash||s.commands.length<1||s.commands.length>128)return false;
 let records:RecordState[]=[],eden:EdenPreview|null=null,last=0;const used=new Set<string>();
 for(const event of s.commands){verifySigned(event,human);const c=event.payload;if(!Number.isSafeInteger(c.at)||c.at<last||!nonce(c.nonce)||used.has(c.nonce))return false;last=c.at;used.add(c.nonce);
  if(c.kind==='mandatum')records=applyRecords(records,c);
  else if(c.kind==='eden-prepare'){if(eden||!s.eden||!sameKeys(c,'at,id,kind,mandatesHash,nonce,snapshotHash'))return false;const {snapshotHash,...base}=c;eden=preview(records,base,s.eden.observations,s.eden.constitutionHash);if(snapshotHash!==digest(eden))return false;}
  else return false;
 }
 return digest(records)===digest(s.records)&&digest(eden)===digest(s.eden);
}catch{return false;}}
export class Mandatum{
 constructor(private readonly store:IntegrityStore,private readonly root:string,private readonly human:string,private readonly clock=Date.now){if(!(store instanceof IntegrityStore)||store.context!==fingerprint(root)||fingerprint(root)===fingerprint(human))throw Error('Ancla o autoridad inválida')}
 async view():Promise<Signed<MandatumState>|null>{const row=await this.store.read<Signed<MandatumState>>('console-mandatum');if(!row)return null;if(!verifyMandatum(row.state,this.root,this.human))throw Error('Mandatos alterados');return row.state;}
 private async update<T>(event:Event,signer:Signer,apply:(s:MandatumState)=>T){const c=structuredClone(event);verifySigned(c,this.human);if(!nonce(c.payload.nonce)||!Number.isSafeInteger(c.payload.at)||c.payload.at>this.clock()||this.clock()-c.payload.at>60000)throw Error('Orden vencida');
 return this.store.transact<Signed<MandatumState>,T>('console-mandatum',row=>{if(row&&!verifyMandatum(row.state,this.root,this.human))throw Error('Mandatos alterados');const s:MandatumState=row?structuredClone(row.state.payload):{schema:1,catalogHash,records:[],commands:[],eden:null};if(s.commands.length>=128||s.commands.some(x=>x.payload.nonce===c.payload.nonce))throw Error('Replay o límite');const result=apply(s);s.commands.push(c);const state=signer(s);if(!verifyMandatum(state,this.root,this.human))throw Error('Invariante MANDATUM');return{state,result};});}
 async apply(event:Signed<Command>,signer:Signer){const c=structuredClone(event);return this.update(c,signer,s=>{s.records=applyRecords(s.records,c.payload);return s.records;});}
 async planEden(at=this.clock()):Promise<EdenPreview>{
  const before=await this.view();if(!before||before.payload.eden||!Number.isSafeInteger(at)||at>this.clock()||this.clock()-at>60000)throw Error('EDEN no disponible');
  const records=before.payload.records,constitutionHash=sourceHash('.','CONSTITUTION.md');
  const active=records.every(r=>r.status==='active');
  const source=active?sourceHash('.','src/operation/runtime.ts'):null;
  const observations=active?await observeAuthorized('.'):[];for(const o of observations){if(source!==o.source.sha256||sourceHash('.',o.source.path)!==source)throw Error('Fuente modificada');o.source.observedAt=at;}
  if(sourceHash('.','CONSTITUTION.md')!==constitutionHash)throw Error('Constitucion modificada');
  return preview(records,{kind:'eden-prepare',id:'EDEN-0001',mandatesHash:digest(records),at,nonce:'preview'},observations,constitutionHash);
 }
 async prepareEden(event:Signed<EdenCommand>,proposed:EdenPreview,signer:Signer){
  const c=structuredClone(event),p=structuredClone(proposed);verifySigned(c,this.human);if(!sameKeys(c.payload,'at,id,kind,mandatesHash,nonce,snapshotHash')||c.payload.snapshotHash!==digest(p)||!Number.isSafeInteger(c.payload.at)||c.payload.at>this.clock()||this.clock()-c.payload.at>60000)throw Error('Orden EDEN invalida o vencida');
  const observed=await this.planEden(c.payload.at);if(digest(observed)!==c.payload.snapshotHash)throw Error('Snapshot distinto');
  return this.update(c,signer,s=>{if(s.eden)throw Error('EDEN ya preparado');const {snapshotHash,...base}=c.payload;const next=preview(s.records,base,p.observations,p.constitutionHash);if(digest(next)!==snapshotHash||sourceHash('.','CONSTITUTION.md')!==p.constitutionHash||p.observations.some(o=>sourceHash('.',o.source.path)!==o.source.sha256))throw Error('Snapshot alterado');s.eden=next;return next;});
 }
}
