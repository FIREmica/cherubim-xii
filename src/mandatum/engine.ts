import {AGENTS} from '../core/registry.js';
import {PURPOSES,evaluateCycle,CRITERIA,type Observation,type Cycle} from '../council/model.js';
import {observeAuthorized,sourceHash} from '../council/engine.js';
import {digest,verifySigned,fingerprint,type Signed} from '../genesis/model.js';
import {IntegrityStore,inspectIntegrityDocument,type ReadonlyInspection} from '../persistence/integrity.js';
import {existsSync,lstatSync,readdirSync,realpathSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import type {DiagnosticCandidate} from './diagnostic.js';
import {bindingFromQueue,grantFor,replayAuthority,validateAuthority,stageFor,diagnosticCandidate,type StageKind,type AuthorityLedger,type EdenGrant,type EdenStage,type AuthorityView} from './authority.js';
import type {QueueState} from '../operation/queue.js';
import {EDEN_VALIDATION_JOB} from '../operation/tasks.js';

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
interface EdenCommand {kind:'eden-prepare'|'eden-refresh';id:'EDEN-0001';mandatesHash:string;at:number;nonce:string;snapshotHash:string}
export interface EdenPreview {id:'EDEN-0001';mandatesHash:string;observations:Observation[];constitutionHash:string;decisions:{agentId:string;stance:'observe'|'abstain';reason:string}[];council:Cycle;conventional:Cycle;selectedProposalId:string|null;executionAuthorized:false;modelCalls:0;status:'review-required'|'abstained';expiresAt:number;metrics:{observationCount:number;CouncilEvaluations:number;conventionalEvaluations:number;CouncilProposals:number;conventionalProposals:number}}
type Event=Signed<Command|EdenCommand>;
export interface MandatumState {schema:1;catalogHash:string;records:RecordState[];commands:Event[];eden:EdenPreview|null;previewHistory?:EdenPreview[]}
type Signer=<T>(payload:T)=>Signed<T>;
interface Aggregate {proof:Signed<MandatumState>;authority:AuthorityLedger|null}
type Stored=Signed<MandatumState>|Aggregate;
export type MandatumReadonlyRead =
 | {status:'available';revision:number;stateHash:string;proof:Signed<MandatumState>;authorityPresent:boolean;signatureVerification:'valid-under-supplied-keys';trustBoundary:'structural-only'}
 | {status:'indeterminate';reason:'prepared-transaction'|'reference-changed'}
 | {status:'unknown';reason:'unsupported-instance'|'missing-document'|'invalid-state'|'read-failed'|'unsupported-base'|'restore-quarantine'|'missing-reference'|'invalid-reference'|'unsafe-reference'|'reference-mismatch'};
const readonlyMandatumReaders=new WeakMap<object,()=>Promise<MandatumReadonlyRead>>();
export async function readMandatumReadonly(source:unknown):Promise<MandatumReadonlyRead>{
 if(typeof source!=='object'||source===null)return{status:'unknown',reason:'unsupported-instance'};
 const read=readonlyMandatumReaders.get(source);if(!read)return{status:'unknown',reason:'unsupported-instance'};
 try{return await read();}catch{return{status:'unknown',reason:'read-failed'};}
}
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
 verifySigned(proof,root);const s=proof.payload;if(fingerprint(root)===fingerprint(human)||!sameKeys(s,s.previewHistory?'catalogHash,commands,eden,previewHistory,records,schema':'catalogHash,commands,eden,records,schema')||(s.previewHistory?.length??0)>8||s.schema!==1||s.catalogHash!==catalogHash||s.commands.length<1||s.commands.length>128)return false;
 let records:RecordState[]=[],eden:EdenPreview|null=null,last=0;const used=new Set<string>();
 for(const event of s.commands){verifySigned(event,human);const c=event.payload;if(!Number.isSafeInteger(c.at)||c.at<last||!nonce(c.nonce)||used.has(c.nonce))return false;last=c.at;used.add(c.nonce);
  if(c.kind==='mandatum')records=applyRecords(records,c);
  else if(c.kind==='eden-prepare'||c.kind==='eden-refresh'){if((c.kind==='eden-prepare'&&eden)||(c.kind==='eden-refresh'&&!eden)||!s.eden||!sameKeys(c,'at,id,kind,mandatesHash,nonce,snapshotHash'))return false;const frozen=[...(s.previewHistory??[]),s.eden].find(p=>digest(p)===c.snapshotHash);if(!frozen)return false;const {snapshotHash,...base}=c;eden=preview(records,base,frozen.observations,frozen.constitutionHash);if(snapshotHash!==digest(eden))return false;}
  else return false;
 }
 return (s.previewHistory?.length??0)===Math.max(0,s.commands.filter(c=>c.payload.kind==='eden-prepare'||c.payload.kind==='eden-refresh').length-1)&&digest(records)===digest(s.records)&&digest(eden)===digest(s.eden);
}catch{return false;}}
function loadStored(value:Stored,root:string,human:string):Aggregate{const aggregate='proof'in value?value:{proof:value,authority:null};if(!sameKeys(aggregate,'authority,proof')||!verifyMandatum(aggregate.proof,root,human))throw Error('Mandatos alterados');validateAuthority(aggregate.authority,aggregate.proof.payload,root,human);return aggregate;}
export class Mandatum{
 constructor(private readonly store:IntegrityStore,private readonly root:string,private readonly human:string,private readonly clock=Date.now){if(!(store instanceof IntegrityStore)||store.context!==fingerprint(root)||fingerprint(root)===fingerprint(human))throw Error('Ancla o autoridad inválida');const verificationRoot=root,verificationHuman=human;readonlyMandatumReaders.set(this,async()=>{const inspected:ReadonlyInspection<Stored>=await inspectIntegrityDocument<Stored>(store,'console-mandatum');if(inspected.status==='indeterminate')return{status:'indeterminate',reason:inspected.reason};if(inspected.status==='unknown')return{status:'unknown',reason:inspected.reason};try{const aggregate=loadStored(inspected.state,verificationRoot,verificationHuman);return{status:'available',revision:inspected.revision,stateHash:inspected.stateHash,proof:structuredClone(aggregate.proof),authorityPresent:aggregate.authority!==null,signatureVerification:'valid-under-supplied-keys',trustBoundary:'structural-only'};}catch{return{status:'unknown',reason:'invalid-state'};}});}
 private load(value:Stored):Aggregate{return loadStored(value,this.root,this.human);}
 async view():Promise<Signed<MandatumState>|null>{const row=await this.store.read<Stored>('console-mandatum');return row?this.load(row.state).proof:null;}
 async authorityView():Promise<AuthorityView|null>{const row=await this.store.read<Stored>('console-mandatum');if(!row)return null;const a=this.load(row.state);return a.authority?replayAuthority(a.authority,a.proof.payload,this.root,this.human,this.clock()):null;}
 // Reserve only the authority commitment. Queue execution remains disabled.
 async authorizeEden(input:Signed<EdenGrant>){
  const g=structuredClone(input);verifySigned(g,this.human);const now=this.clock();
  if(!Number.isSafeInteger(g.payload.issuedAt)||g.payload.issuedAt>now||now-g.payload.issuedAt>60000||g.payload.expiresAt<=now)throw Error('Grant expired');
  if(!/^console-operation-[A-Za-z0-9-]{1,60}$/.test(g.payload.queueId))throw Error('Queue id outside scope');
  return this.store.transactGuarded<Stored,QueueState,AuthorityView>('console-mandatum',g.payload.queueId,(row,queue)=>{
   const now=this.clock();if(!queue||g.payload.issuedAt>now||now-g.payload.issuedAt>60000)throw Error('Queue unavailable or grant expired');
   const binding=bindingFromQueue(queue.state,g.payload.workerId,this.root,this.human,now);
   const fixture=queue.state.jobs[EDEN_VALIDATION_JOB];if(!fixture||fixture.status!=='queued'||fixture.attempts!==0||fixture.lease!==null)throw Error('Validation lease must be unclaimed');
   if(!row)throw Error('Mandates absent');const a=this.load(row.state),s=a.proof.payload,e=s.eden;
   if(a.authority||!e||s.records.some(r=>r.status!=='active')||digest(s.records)!==e.mandatesHash||this.clock()>=g.payload.expiresAt||digest(g.payload)!==digest(grantFor(e,binding,g.payload.issuedAt,g.payload.expiresAt,g.payload.nonce,g.payload.diagnostic)))throw Error('Grant unavailable');
   this.checkFrozen(e);this.checkStop(g.payload.queueId);const authority:AuthorityLedger={binding,grant:g,events:[]};
   const result=replayAuthority(authority,s,this.root,this.human,this.clock());
   return{state:{proof:a.proof,authority},result};
  });
 }
 private checkStop(queueId:string){
  if(!/^console-operation-[A-Za-z0-9-]{1,60}$/.test(queueId))throw Error('Queue scope');
  const dir=join(dirname(this.store.directory),'operation-stop',queueId);
  for(const p of [dirname(dir),dir])if(existsSync(p)&&(lstatSync(p).isSymbolicLink()||!lstatSync(p).isDirectory()||realpathSync(p).toLowerCase()!==resolve(p).toLowerCase()))throw Error('Unsafe stop latch');
  if(existsSync(dir)&&readdirSync(dir).length)throw Error('External stop latched');
 }
 private checkFrozen(e:EdenPreview){if(sourceHash('.','CONSTITUTION.md')!==e.constitutionHash||e.observations.some(o=>sourceHash('.',o.source.path)!==o.source.sha256))throw Error('EDEN frozen sources changed');}
 // No root private key is required by the worker. Signed events and the existing
 // integrity anchor protect the envelope. This method never invokes a tool.
 async advanceEden(input:Signed<EdenStage>){
  const event=structuredClone(input);
  // Routing hint only. The authoritative grant and the guarded queue
  // are re-read under the same SQL transaction before any commitment.
  const before=await this.store.read<Stored>('console-mandatum');if(!before)throw Error('Mandates absent');
  const previous=this.load(before.state).authority;if(!previous)throw Error('Grant absent');
  return this.store.transactGuarded<Stored,QueueState,AuthorityView>('console-mandatum',previous.grant.payload.queueId,(row,q)=>{
   if(!row)throw Error('Mandates absent');const a=this.load(row.state),l=a.authority,s=a.proof.payload,now=this.clock();
   if(!l||!s.eden||digest(l.grant)!==digest(previous.grant))throw Error('Grant absent or changed');
   if(event.payload.kind!=='cancel'){
    if(!q)throw Error('Queue unavailable');
    const b=bindingFromQueue(q.state,l.grant.payload.workerId,this.root,this.human,now);
    if(digest(b)!==l.grant.payload.bindingHash)throw Error('Queue binding changed');
    const j=q.state.jobs[EDEN_VALIDATION_JOB];if(!j?.lease||j.status!=='running'||j.attempts!==1||j.lease.workerId!==l.grant.payload.workerId||j.fence!==event.payload.fence||j.lease.fence!==event.payload.fence||j.lease.until<=now)throw Error('Validation lease inactive');
   }
   const current=replayAuthority(l,s,this.root,this.human,now);
   if(['published','cancelled','revoked','expired'].includes(current.status)||!Number.isSafeInteger(event.payload.at)||event.payload.at>now||now-event.payload.at>60000)throw Error('Authority inactive');
   if(event.payload.kind!=='cancel'){this.checkFrozen(s.eden);this.checkStop(l.grant.payload.queueId);}
   const authority={...l,events:[...l.events,event]};
   const result=replayAuthority(authority,s,this.root,this.human,now);
   if(result.status==='revoked'||result.status==='expired')throw Error('Authority inactive');
   return{state:{proof:a.proof,authority},result};
  });
 }
 // Existing worker may only exercise a signed, controlled diagnostic fixture.
 // A real source is never accepted by this path and publication remains human.
 async runValidationWorker(queueId:string,workerId:string,fence:number,publicKey:string,signer:Signer):Promise<void>{
  const load=async()=>{const row=await this.store.read<Stored>('console-mandatum');if(!row)throw Error('Mandates absent');const a=this.load(row.state),l=a.authority;if(!l||!l.grant.payload.diagnostic||l.grant.payload.queueId!==queueId||l.grant.payload.workerId!==workerId||l.binding.registration.payload.publicKey!==publicKey)throw Error('No signed diagnostic fixture');return l;};
  const step=async(kind:StageKind,candidateHash:string|null=null)=>{const l=await load();await this.advanceEden(signer(stageFor(l,kind,fence,this.clock(),randomUUID(),candidateHash)));};
  await step('claim');await step('begin');
  const l=await load(),candidate=diagnosticCandidate(l.grant.payload.diagnostic!);
  await step('submit',candidate.resultHash);
 }
 async publishedValidationCandidate():Promise<DiagnosticCandidate|null>{
  const row=await this.store.read<Stored>('console-mandatum');if(!row)return null;const a=this.load(row.state),l=a.authority;
  if(!l?.grant.payload.diagnostic)return null;
  const status=replayAuthority(l,a.proof.payload,this.root,this.human,this.clock());
  if(status.status!=='published')return null;
  const c=diagnosticCandidate(l.grant.payload.diagnostic);if(c.resultHash!==status.publishedHash)throw Error('Published candidate mismatch');return c;
 }
 private async update<T>(event:Event,signer:Signer,apply:(s:MandatumState)=>T,refresh=false){const c=structuredClone(event);verifySigned(c,this.human);if(!nonce(c.payload.nonce)||!Number.isSafeInteger(c.payload.at)||c.payload.at>this.clock()||this.clock()-c.payload.at>60000)throw Error('Orden vencida');
 const change=(row:import('../persistence/store.js').Versioned<Stored>|undefined,operational?:import('../persistence/store.js').Versioned<unknown>)=>{const a=row?this.load(row.state):null;if(refresh&&(operational||a?.authority))throw Error('EDEN authorization already exists; no refresh');const s:MandatumState=a?structuredClone(a.proof.payload):{schema:1,catalogHash,records:[],commands:[],eden:null};if(c.payload.at>this.clock()||this.clock()-c.payload.at>60000||s.commands.length>=128||s.commands.some(x=>x.payload.nonce===c.payload.nonce))throw Error('Replay o límite');const result=apply(s);s.commands.push(c);const state=signer(s);if(!verifyMandatum(state,this.root,this.human))throw Error('Invariante MANDATUM');validateAuthority(a?.authority??null,state.payload,this.root,this.human);return{state:{proof:state,authority:a?.authority??null},result};};
 return refresh?this.store.transactGuarded<Stored,unknown,T>('console-mandatum','console-eden-0001',(row,operational)=>change(row,operational)):this.store.transact<Stored,T>('console-mandatum',row=>change(row));}
 async apply(event:Signed<Command>,signer:Signer){const c=structuredClone(event);return this.update(c,signer,s=>{s.records=applyRecords(s.records,c.payload);return s.records;});}
 async planEden(at=this.clock(),refresh=false):Promise<EdenPreview>{
  const before=await this.view();if(!before||(!refresh&&before.payload.eden)||!Number.isSafeInteger(at)||at>this.clock()||this.clock()-at>60000)throw Error('EDEN no disponible');
  const records=before.payload.records,constitutionHash=sourceHash('.','CONSTITUTION.md');
  const active=records.every(r=>r.status==='active');
  const source=active?sourceHash('.','src/operation/runtime.ts'):null;
  const observations=active?await observeAuthorized('.'):[];for(const o of observations){if(source!==o.source.sha256||sourceHash('.',o.source.path)!==source)throw Error('Fuente modificada');o.source.observedAt=at;}
  if(sourceHash('.','CONSTITUTION.md')!==constitutionHash)throw Error('Constitucion modificada');
  return preview(records,{kind:'eden-prepare',id:'EDEN-0001',mandatesHash:digest(records),at,nonce:'preview'},observations,constitutionHash);
 }
 async refreshEden(event:Signed<EdenCommand>,proposed:EdenPreview,signer:Signer){const c=structuredClone(event),p=structuredClone(proposed);verifySigned(c,this.human);if(c.payload.kind!=='eden-refresh'||!sameKeys(c.payload,'at,id,kind,mandatesHash,nonce,snapshotHash')||c.payload.snapshotHash!==digest(p)||digest(await this.planEden(c.payload.at,true))!==digest(p))throw Error('EDEN refresh snapshot invalid');return this.update(c,signer,s=>{if(!s.eden||(s.previewHistory?.length??0)>=8)throw Error('EDEN refresh unavailable');let stale=s.eden.expiresAt<=this.clock()||s.eden.mandatesHash!==digest(s.records);try{this.checkFrozen(s.eden);}catch{stale=true;}if(!stale)throw Error('EDEN preview still current');this.checkFrozen(p);s.previewHistory=[...(s.previewHistory??[]),s.eden];s.eden=p;return p;},true);}
 async prepareEden(event:Signed<EdenCommand>,proposed:EdenPreview,signer:Signer){
  const c=structuredClone(event),p=structuredClone(proposed);verifySigned(c,this.human);if(c.payload.kind!=='eden-prepare'||!sameKeys(c.payload,'at,id,kind,mandatesHash,nonce,snapshotHash')||c.payload.snapshotHash!==digest(p)||!Number.isSafeInteger(c.payload.at)||c.payload.at>this.clock()||this.clock()-c.payload.at>60000)throw Error('Orden EDEN invalida o vencida');
  const observed=await this.planEden(c.payload.at);if(digest(observed)!==c.payload.snapshotHash)throw Error('Snapshot distinto');
  return this.update(c,signer,s=>{if(s.eden)throw Error('EDEN ya preparado');const {snapshotHash,...base}=c.payload;const next=preview(s.records,base,p.observations,p.constitutionHash);if(digest(next)!==snapshotHash||sourceHash('.','CONSTITUTION.md')!==p.constitutionHash||p.observations.some(o=>sourceHash('.',o.source.path)!==o.source.sha256))throw Error('Snapshot alterado');s.eden=next;return next;});
 }
}
