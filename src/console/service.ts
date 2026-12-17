import {OperationalEden,edenNeedKey,freezeEden,checkManifest,EDEN_JOB,type OperationalGrant,type EdenManifest} from '../mandatum/operational.js';
import {IntegrityStore} from '../persistence/integrity.js';
import type {DocumentStore} from '../persistence/store.js';
import {ConsoleCouncil} from './council.js';
import {Mandatum,MANDATES,command as mandateCommand} from '../mandatum/engine.js';
import type {Scenario,Cycle} from '../council/model.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { SQLiteStore } from '../persistence/store.js';
import { KeyVault } from '../custody/vault.js';
import { Custody, custodyPlan, type Certificate, type MissionGrant } from '../custody/engine.js';
import { verifyLedger } from '../custody/verify.js';
import type { Ledger } from '../custody/types.js';
import { Memory, contentHash, type Lease, type Proposal, type MemoryState, type Scope, type Fact } from '../memory/engine.js';
import { AGENTS, identify } from '../core/registry.js';
import { digest, verifySigned, fingerprint, type Signed } from '../genesis/model.js';
import { verifyEvolutionEvidence, type EvolutionProof } from '../evolution/evidence.js';
import { readIncorporation } from './evidence.js';
import {Colloquium}from'../colloquium/engine.js';
import {CorrectionReview}from'../colloquium/correction.js';
import {LivePilot,makePilotPlan,makeAutocorrectionPlan,pilotGrant,PILOT_ENDPOINT,AUTOCORRECTION_DOC,LEARNING_DOC,HYBRID_DOC,makeHybridPlan,deterministicHybridReference}from'../colloquium/pilot.js';
import {LocalConversationProvider}from'../conscience/providers.js';
import type {ColloquiumRealGrantPayload}from'../colloquium/engine.js';
import {ConsoleOperation} from './operation.js';
import {planObjective}from'../collective/planner.js';
import {verifyAIProof}from'../conscience/rules.js';
import {EdenOrganizations} from '../eden/organizations.js';
import {EdenDeveloper,type DeveloperLanguage} from '../eden/developer.js';
import {buildEdenDelivery,type EdenDeliveryBundle} from '../eden/delivery.js';
import {toEdenMissionContract,toEdenOrganizationProfile} from '../eden/product-contract.js';
import {edenMemoryStoreId} from '../eden/memory.js';
interface Config {rootPublic:string;humanPublic:string;certificate:Signed<Certificate>}
export interface Keys {root:KeyVault;human:KeyVault;agents:Map<string,KeyVault>}
interface Event {at:number;kind:string;reference:string}
interface Meta {suspended:boolean;events:Event[];reviews:{id:string;patchHash:string;at:number;signature:Signed<{kind:string;id:string;patchHash:string;at:number}>}[]}
export class ConsoleService {
 private data:DocumentStore;get store(){return this.data;}private config:Config|undefined;private settingUp=false;private stopped=false;
 private operationController:ConsoleOperation|undefined;
 private councilController:ConsoleCouncil|undefined;
 private colloquiumController:Colloquium|undefined;
 private pilotController:LivePilot|undefined;
 private coordinatedController:LivePilot|undefined;
 private comparisonController:LivePilot|undefined;
 private hybridController:LivePilot|undefined;
 private hybridPilot(){if(!this.config)throw new Error('Configurar primero');return this.hybridController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel),HYBRID_DOC);}
 private learningController:LivePilot|undefined;
 private learningPilot(){if(!this.config)throw new Error('Configurar primero');return this.learningController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel),LEARNING_DOC);}
 private autocorrectionController:LivePilot|undefined;
 private autocorrection(){if(!this.config)throw new Error('Configurar primero');return this.autocorrectionController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel),AUTOCORRECTION_DOC);}
 private corrections(){if(!this.config)throw new Error('Configurar primero');return new CorrectionReview(this.store,this.config.humanPublic);}
 private structuredController:LivePilot|undefined;
 private structured(){if(!this.config)throw new Error('Configurar primero');return this.structuredController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel),'chx009t-live-pilot-0004');}
 private comparison(){if(!this.config)throw new Error('Configurar primero');return this.comparisonController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel),'chx009t-live-pilot-0003');}
 private coordinated(){if(!this.config)throw new Error('Configurar primero');return this.coordinatedController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel),'chx009t-live-pilot-0002');}
 private pilot(){if(!this.config)throw new Error('Configurar primero');return this.pilotController??=new LivePilot(this.store,this.config.humanPublic,new LocalConversationProvider(PILOT_ENDPOINT,this.colloquiumApiKey,this.colloquiumModel));}
 private colloquium(){if(!this.config)throw new Error('Configurar primero');return this.colloquiumController??=new Colloquium(this.store);}
 private mandatum(){if(!this.config||!(this.store instanceof IntegrityStore))throw new Error('Integrity required');return new Mandatum(this.store,this.config.rootPublic,this.config.humanPublic);}
 private organizations(){if(!this.config||!(this.store instanceof IntegrityStore))throw new Error('Integrity required');return new EdenOrganizations(this.store,this.config.rootPublic,this.config.humanPublic);}
 private developer(){if(!this.config||!(this.store instanceof IntegrityStore))throw new Error('Integrity required');return new EdenDeveloper(this.store,this.config.rootPublic,this.config.humanPublic);}
 private eden(){if(!this.config||!(this.store instanceof IntegrityStore))throw Error('Integrity required');return new OperationalEden(this.store,this.config.rootPublic,this.config.humanPublic);}
 private async mandatumView(){const proof=await this.mandatum().view();const preparation=await this.store.read<Signed<{manifest:EdenManifest;queueId:string;workerId:string;workerPublic:string;specHash:string;certificateHash:string}>>('console-eden-preparation');if(preparation)verifySigned(preparation.state,this.config!.humanPublic);return{preparationHash:preparation?digest(preparation.state.payload.manifest):null,operational:await this.eden().view(),preparation:preparation?.state.payload??null,catalog:MANDATES,proof,mandatesHash:proof?digest(proof.payload.records):null,previewCurrent:!!proof?.payload.eden&&proof.payload.eden.mandatesHash===digest(proof.payload.records)&&proof.payload.eden.expiresAt>Date.now()};}
 private council(){if(!this.config)throw new Error('Configurar primero');return this.councilController??=new ConsoleCouncil(this.store,this.config.rootPublic,this.config.humanPublic,this.operation());}
 private operation(){if(!this.config)throw new Error('Configurar primero');return this.operationController??=new ConsoleOperation(this.store,this.directory,this.config.rootPublic);}
 constructor(readonly directory:string,private readonly colloquiumApiKey?:string,private readonly colloquiumModel='qwen2.5-0.5b-instruct'){mkdirSync(directory,{recursive:true});this.data=new SQLiteStore(join(directory,'console.sqlite'));if(existsSync(join(directory,'public.json'))){this.config=JSON.parse(readFileSync(join(directory,'public.json'),'utf8')) as Config;this.data=new IntegrityStore(this.data,join(directory,'integrity-reference'),fingerprint(this.config.rootPublic));}}
 configured(){return !!this.config&&!this.settingUp;}
 private custody(){if(!this.config)throw new Error('Sin configurar');return new Custody(this.store,'console-custody',this.config.rootPublic);}
 private memory(){if(!this.config)throw new Error('Sin configurar');return new Memory(this.store,'console-memory',this.config.humanPublic);}
 private organizationMemory(organizationId:string){if(!this.config)throw new Error('Sin configurar');return new Memory(this.store,edenMemoryStoreId(organizationId),this.config.humanPublic);}
 private async ensureOrganizationMemory(organizationId:string){const memory=this.organizationMemory(organizationId),id=edenMemoryStoreId(organizationId),row=await this.store.read<MemoryState>(id);if(!row){try{await memory.initialize();}catch(error){if(!(await this.store.read<MemoryState>(id)))throw error;}}await memory.snapshot();return memory;}
 async setup(passphrase:string){
  if(this.config||this.settingUp||passphrase.length<24||passphrase.length>128)throw new Error('Configuración denegada');this.settingUp=true;
  try{
   const root=KeyVault.create(join(this.directory,'root.pem'),passphrase),human=KeyVault.create(join(this.directory,'human.pem'),passphrase);
   for(const agent of AGENTS)KeyVault.create(join(this.directory,agent.id+'.pem'),passphrase);
   const certificate=root.signed<Certificate>({kind:'human-key',id:human.id,role:'human-supervisor',publicKey:human.publicKey,epoch:1,notBefore:Date.now()-1000,notAfter:Date.now()+86400000,globalUnits:128});
   this.config={rootPublic:root.publicKey,humanPublic:human.publicKey,certificate};this.data=new IntegrityStore(this.data,join(this.directory,'integrity-reference'),fingerprint(root.publicKey));await this.custody().initialize(certificate);await this.memory().initialize();
   await this.store.transact<Signed<Meta>,void>('console-meta',current=>{if(current)throw new Error('No sobrescribir');return{state:root.signed<Meta>({suspended:false,events:[{at:Date.now(),kind:'console.initialized',reference:'local'}],reviews:[]}),result:undefined};});
   writeFileSync(join(this.directory,'public.json'),JSON.stringify(this.config)+'\n',{flag:'wx'});
  }catch(error){this.config=undefined;throw error;}finally{this.settingUp=false;}
 }
 unlock(passphrase:string):Keys{
  if(existsSync(join(this.directory,'RESTORE_QUARANTINE.json'))||!this.config||this.settingUp||passphrase.length>128)throw new Error('Autenticación denegada');
  const root=KeyVault.open(join(this.directory,'root.pem'),passphrase),human=KeyVault.open(join(this.directory,'human.pem'),passphrase);
  if(root.publicKey!==this.config.rootPublic||human.publicKey!==this.config.humanPublic)throw new Error('Ancla incorrecta');
  return{root,human,agents:new Map(AGENTS.map(a=>[a.id,KeyVault.open(join(this.directory,a.id+'.pem'),passphrase)]))};
 }
 private async meta(){const row=await this.store.read<Signed<Meta>>('console-meta');if(!row||!this.config)throw new Error('Estado no inicializado');verifySigned(row.state,this.config.rootPublic);return row.state;}
 private async change(keys:Keys,kind:string,reference:string,fn:(m:Meta)=>void=()=>{}){
  await this.store.transact<Signed<Meta>,void>('console-meta',row=>{if(!row||!this.config)throw new Error('Estado inválido');verifySigned(row.state,this.config.rootPublic);const m=row.state.payload;if(m.events.length>=256)throw new Error('Límite de consola');fn(m);m.events.push({at:Date.now(),kind,reference});return{state:keys.root.signed(m),result:undefined};});
 }
 async security(kind:string){await this.store.transact<{events:{kind:string;at:number}[]},void>('console-security',row=>({state:{events:[...(row?.state.events??[]).slice(-127),{kind,at:Date.now()}]},result:undefined}));}
 private async active(){if(this.stopped||(await this.meta()).payload.suspended)throw new Error('Consola suspendida');}
 private missionId(id:string){if(!/^MANIFESTACION-[A-Z0-9-]{1,40}$/.test(id))throw new Error('Identificador fuera de alcance');return 'CUSTODIA-'+id;}
 private async ledger(){const row=await this.store.read<Ledger>('console-custody');if(!row||!this.config||!verifyLedger(row.state,this.config.rootPublic))throw new Error('Integridad de motor inválida');return row.state;}
 private proposals(){const proof=JSON.parse(readFileSync('docs/evidence/EVOLUCION-0001.json','utf8')) as EvolutionProof;const key=readFileSync('docs/evidence/EVOLUCION_ROOT.public.pem','utf8');if(!verifyEvolutionEvidence(proof,key))throw new Error('Evidencia de evolución inválida');return Object.entries(proof.payload.state.candidates).map(([id,c])=>({id,status:c.status,patchHash:c.proposal.payload.patchHash,score:c.score,before:c.evaluation?.payload.before.correct,after:c.evaluation?.payload.after.correct,total:c.evaluation?.payload.after.total,source:'EVOLUCION-0001',historical:true}));}
 async state(readOnly:boolean){
  const ledger=await this.ledger(),meta=await this.meta(),memory=await this.memory().snapshot();
  const operationController=this.operation(),operation=await operationController.view();
  const registry=await this.organizations().view();
  const memories=await Promise.all(registry.organizations.map(async organization=>{const memory=await this.ensureOrganizationMemory(organization.id),snapshot=await memory.snapshot();return{organizationId:organization.id,records:snapshot.records.filter(record=>!readOnly||record.scope==='collective').map(record=>({id:record.id,version:record.version,scope:record.scope,owner:record.owner,fact:record.fact,status:record.status,confidence:record.confidence,expiresAt:record.expiresAt,source:record.source.id}))};}));
  const edenOrganizations={...registry,memories,organizations:await Promise.all(registry.organizations.map(async organization=>({...organization,missions:await Promise.all(organization.missions.map(async mission=>{const boundQueue=mission.engineQueueId?await operationController.viewQueue(mission.engineQueueId):undefined,job=mission.engineExecutionId?boundQueue?.jobs[mission.engineExecutionId]:undefined;
    if(mission.engineStatus==='prepared'&&job&&(job.spec.kind!=='collective-mission'||!job.spec.eden||job.spec.eden.organizationId!==organization.id||job.spec.eden.missionId!==mission.id||digest(job.spec)!==mission.engineSpecHash))throw new Error('Vínculo de ejecución EDEN alterado');
    let delivery:EdenDeliveryBundle|null=null,deliveryStatus:'not-ready'|'pending-human-review'|'unverifiable'='not-ready';
    if(job?.status==='completed'){
     try{
      const collectiveResult=job.result?.collective;
      if(job.spec.kind!=='collective-mission'||!collectiveResult||!job.completion)throw new Error('Resultado colectivo ausente');
      const plan=job.spec.collectivePlan;
      const completedAt=plan.tasks.map(task=>{
       const progress=job.progress?.[task.id],result=collectiveResult.tasks.find(item=>item.taskId===task.id);
       if(!progress||progress.status!=='completed'||progress.agentId!==task.agentId||progress.resultHash!==result?.resultHash||progress.completedAt===null||!Number.isSafeInteger(progress.completedAt))throw new Error('Progreso de tarea incompleto');
       return progress.completedAt;
      });
      if(completedAt.length!==plan.tasks.length||completedAt.length===0)throw new Error('No hay evidencia de finalización');
      const issuedAt=Math.max(...completedAt);
      delivery=buildEdenDelivery(toEdenOrganizationProfile(organization),toEdenMissionContract(organization,mission),plan,collectiveResult,issuedAt);
      deliveryStatus='pending-human-review';
     }catch{delivery=null;deliveryStatus='unverifiable';}
    }
    return{...mission,queueStatus:job?.status??(mission.engineStatus==='prepared'?'missing':null),grantStatus:job?.grant?'issued':'not-issued',grantId:job?.grant?digest(job.grant):null,grantHash:job?.grant?digest(job.grant):null,result:job?.result??null,delivery,deliveryStatus};}))}))) };
  const colloquium={...await this.colloquium().view(),pilot:await this.pilot().view(),coordinated:await this.coordinated().view(),comparison:await this.comparison().view(),structured:await this.structured().view(),autocorrection:await this.autocorrection().view(),corrections:await this.corrections().view(),learningPilot:await this.learningPilot().view(),learningReady:await this.learningPilot().learningReady(),hybridPilot:await this.hybridPilot().view(),hybridPlan:makeHybridPlan(),hybridPlanHash:digest(makeHybridPlan()),hybridReference:deterministicHybridReference()};
  let liveTokens=0,liveEvidence=false;
  for(const [evidence,keyFile] of [
   ['CHX008-LIVE-0001.json','CHX008_LIVE_ROOT.public.pem'],
   ['CHX008-CONSOLIDATION-LIVE-0001.json','CHX008_CONSOLIDATION_ROOT.public.pem'],
  ]){
   const proof=JSON.parse(readFileSync('docs/evidence/'+evidence,'utf8')) as Parameters<typeof verifyAIProof>[0];
   const key=readFileSync('docs/evidence/'+keyFile,'utf8');
   if(!verifyAIProof(proof,key))throw new Error('Evidencia histórica IA inválida');
   liveEvidence=true;
   liveTokens+=Object.values(proof.payload.state.calls).reduce((sum,call)=>sum+(call.usage?call.usage.inputTokens+call.usage.outputTokens:0),0);
  }
  const missions=Object.values(ledger.missions).map(m=>({id:m.plan.id.replace(/^CUSTODIA-/,''),engineId:m.plan.id,status:m.status,route:m.plan.tasks.length===12?'all':'identity',outputs:m.outputs,grant:m.grant?{id:m.grant.payload.id,expiresAt:m.grant.payload.expiresAt}:null,metrics:m.metrics,resultDigest:digest(m.outputs)}));
  const activity=new Map<string,{status:string;task:string|null;tools:string[]}>();
  for(const job of Object.values(operation.queue?.jobs??{})){
   const plan=job.spec.kind==='collective-mission'?job.spec.collectivePlan:null;if(!plan)continue;
   for(const task of plan.tasks){
    const progress=job.progress?.[task.id];
    const status=progress?.status==='completed'||job.result?.collective?.tasks.some(result=>result.taskId===task.id) ? 'completed'
     :progress?.status==='running'?'active'
     :progress?.status==='blocked'||job.status==='cancelled'||job.status==='expired'?'stopped'
     :job.status==='proposed'&&!plan.executable?'blocked':'pending';
    activity.set(task.agentId,{status,task:task.title,tools:[...task.tools]});
   }
  }
  return{
   colloquium,
   edenOrganizations,
   developerScans:await this.developer().view(),
   council:await this.council().view(),
   mandatum:await this.mandatumView(),
   operation,
   role:readOnly?'observer':'supervisor',
   suspended:this.stopped||meta.payload.suspended,
   missions,
   agents:AGENTS.map(a=>{
    const current=activity.get(a.id);
    return{
     id:a.id,name:a.name,order:a.order,purpose:a.purpose,
     completed:missions.reduce((n,m)=>n+m.outputs.filter(o=>o.agentId===a.id).length,0),
     implementation:'synthetic-adapter',
     modelConnected:false,
     status:current?.status??'available',
     task:current?.task??null,
     tools:current?.tools??[],
    };
   }),
   memory:memory.records.filter(r=>!readOnly||r.scope==='collective').map(r=>({id:r.id,version:r.version,scope:r.scope,owner:r.owner,fact:r.fact,status:r.status,confidence:r.confidence,expiresAt:r.expiresAt,source:r.source.id})),
   proposals:this.proposals(),
   incorporation:readIncorporation(),
   reviews:meta.payload.reviews.map(({signature:_signature,...r})=>r),
   approvals:missions.filter(m=>m.grant).map(m=>({missionId:m.id,...m.grant})),
   budget:{modelTokens:liveTokens,unknownTokens:null,inferenceBlockedReason:'presupuesto histórico sin conciliar',inferenceEnabled:false,providerStatus:liveEvidence?'stopped-with-verified-evidence':'not-connected',phaseCeiling:3000,units:ledger.globalUnits,unitLimit:ledger.certificates[0]!.payload.globalUnits},
   audit:ledger.events,
   consoleAudit:meta.payload.events,
   securityAudit:(await this.store.read<{events:Event[]}>('console-security'))?.state.events??[],
   diagnostics:{integrity:true,sqlite:true,externalConnections:false,certificateExpiresAt:ledger.certificates.at(-1)!.payload.notAfter},
  };
 }
   async developerScan(input:Record<string,unknown>,keys:Keys){
   await this.active();
   if(Object.keys(input).some(k=>!['code','fileName','language','organizationId'].includes(k))||typeof input['code']!=='string'||typeof input['fileName']!=='string'||typeof input['language']!=='string')throw new TypeError('Solicitud de verificaci?n inv?lida');
   if(input['organizationId']!==undefined&&typeof input['organizationId']!=='string')throw new TypeError('Organizaci?n inv?lida');
   const organizationId=typeof input['organizationId']==='string'?input['organizationId']:'';let organizationName='';
   if(organizationId){const org=(await this.organizations().view()).organizations.find(item=>item.id===organizationId);if(!org||org.status!=='active')throw new Error('La organizaci?n no existe, est? pausada o no est? activa');organizationName=org.name;}
   return this.developer().scan({code:input['code'],fileName:input['fileName'],language:input['language'] as DeveloperLanguage,organizationId,organizationName},keys.human.signed.bind(keys.human),keys.root.signed.bind(keys.root));
  }
async action(input:Record<string,unknown>,keys:Keys){
  const kind=input['kind'];if(typeof kind!=='string')throw new TypeError('Acción inválida');
  const allowed:Record<string,string[]>={'mandatum-assign':['kind'],'eden-org-create':['kind','name','sector','brief','summary','plan','monthlyBudget','tools','resources','commercialGoals','successMetrics','risks'],'eden-org-approve':['kind','id','revision'],'eden-org-pause':['kind','id','revision'],'eden-org-resume':['kind','id','revision'],'eden-mission-propose':['kind','orgId','revision','title','objective','area','guardianId','priority','successCriteria','budgetTokens'],'eden-mission-approve':['kind','orgId','revision','missionId'],'eden-mission-prepare':['kind','orgId','revision','missionId'],'eden-mission-authorize':['kind','orgId','missionId'],'eden-mission-execute':['kind','orgId','missionId'],'eden-mission-cancel':['kind','orgId','missionId'],'eden-memory-propose':['kind','orgId','memoryId','agentId','scope','subject','state','impact'],'eden-memory-admit':['kind','orgId','memoryId'],'mandatum-control':['kind','id','version','decision'],'mandatum-eden-preview':['kind','mandatesHash'],'mandatum-eden-refresh':['kind','mandatesHash'],'mandatum-eden-freeze':['kind','expectedPattern'],'mandatum-eden-authorize':['kind','manifestHash'],'mandatum-eden-run':['kind'],'mandatum-eden-publish':['kind'],'mandatum-eden-reconcile':['kind'],'mandatum-eden-cancel':['kind'],'mandatum-eden-reject':['kind','reason'],'mandatum-eden-learn':['kind'],'mandatum-eden-inspect':['kind','candidateHash'],'council-conflict':['kind','id'],'council-open':['kind'],'council-observe':['kind','id','scenario','strategy'],'council-authorize':['kind','id','proposalId'],'council-cancel':['kind','id'],'council-learn':['kind','id'],'council-admit':['kind','id'],create:['kind','id','route'],authorize:['kind','id'],execute:['kind','id'],cancel:['kind','id'],suspend:['kind'],recover:['kind'],'memory-propose':['kind','id','agentId','scope','shared','subject','state','impact'],'memory-admit':['kind','id'],review:['kind','id'],'operation-open':['kind'],'operation-propose':['kind','id','taskKind'],'operation-collective-propose':['kind','id','objective'],'operation-authorize':['kind','id'],'operation-start':['kind'],'operation-cancel':['kind','id'],'operation-stop':['kind'],'operation-resume':['kind'],'certificate-renew':['kind'],'colloquium-ask':['kind','question'],'colloquium-cancel':['kind'],'colloquium-propose':['kind','question'],'colloquium-authorize-real':['kind','nonce'],'colloquium-pilot-authorize':['kind','question','nonce'],'colloquium-pilot-run':['kind'],'colloquium-pilot-cancel':['kind'],'colloquium-coordinated-authorize':['kind','nonce'],'colloquium-coordinated-run':['kind'],'colloquium-coordinated-cancel':['kind'],'colloquium-comparison-authorize':['kind','nonce'],'colloquium-comparison-run':['kind'],'colloquium-comparison-cancel':['kind'],'colloquium-autocorrection-authorize':['kind','question','nonce'],'colloquium-autocorrection-run':['kind'],'colloquium-autocorrection-cancel':['kind'],'colloquium-quarantine-inspect':['kind'],'colloquium-correction-propose':['kind'],'colloquium-correction-review':['kind','decision'],'colloquium-correction-learn':['kind'],'colloquium-learning-authorize':['kind','nonce'],'colloquium-learning-run':['kind'],'colloquium-learning-cancel':['kind'],'colloquium-learning-inspect':['kind'],'colloquium-hybrid-authorize':['kind','nonce'],'colloquium-hybrid-run':['kind'],'colloquium-hybrid-cancel':['kind'],'colloquium-hybrid-inspect':['kind'],'colloquium-structured-authorize':['kind','nonce'],'colloquium-structured-run':['kind'],'colloquium-structured-cancel':['kind']};
  if(!Object.hasOwn(allowed,kind)||Object.keys(input).some(k=>!allowed[kind]!.includes(k)))throw new TypeError('Acción fuera de alcance');
  const id=typeof input['id']==='string'?input['id']:'';
  if(kind==='suspend'){this.stopped=true;await this.hybridPilot().cancel(true);await this.learningPilot().cancel(true);await this.autocorrection().cancel(true);await this.pilot().cancel(true);await this.coordinated().cancel(true);await this.comparison().cancel(true);await this.structured().cancel(true);await this.operation().stop(keys);await this.colloquium().suspend();await this.change(keys,'console.suspended','human',m=>{m.suspended=true;});return;}
  if(kind==='recover'){await this.learningPilot().recover();await this.autocorrection().recover();await this.ledger();await this.memory().snapshot();await this.pilot().recover();await this.coordinated().recover();await this.comparison().recover();await this.structured().recover();await this.colloquium().recover();await this.change(keys,'console.recovered','human',m=>{m.suspended=false;});this.stopped=false;return;}
  if(kind==='operation-stop'){await this.operation().stop(keys);await this.change(keys,'operation.stopped','human');return;}
  if(kind==='certificate-renew'){
   const cert=(await this.ledger()).certificates.at(-1)!.payload;const next={...cert,epoch:cert.epoch+1,notBefore:Date.now()-1000,notAfter:Date.now()+86400000};
   await this.custody().renew(keys.root.signed({kind:'renew-certificate',nonce:randomUUID(),certificate:keys.root.signed(next)}));await this.operation().renew(keys,next);await this.change(keys,'certificate.renewed','same-key-scope-budget');return;
  }
  if(kind==='colloquium-autocorrection-cancel'){await this.autocorrection().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='colloquium-structured-cancel'){await this.structured().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='colloquium-comparison-cancel'){await this.comparison().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='colloquium-coordinated-cancel'){await this.coordinated().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='colloquium-pilot-cancel'){await this.pilot().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='colloquium-hybrid-cancel'){await this.hybridPilot().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='mandatum-eden-cancel'){const view=await this.eden().view();if(view){await this.operation().cancelEden(keys,view.grant.queueId);if(!['failed','cancelled','published'].includes(view.status))await this.eden().humanStage('cancel',keys.human.signed.bind(keys.human));await this.operation().reconcileEden(view.grant.queueId);}return;}
  await this.active();
   const organizations=this.organizations(),humanSign=keys.human.signed.bind(keys.human),rootSign=keys.root.signed.bind(keys.root);
   if(kind==='eden-org-create'){const record=await organizations.create(input,humanSign,rootSign);await this.ensureOrganizationMemory(record.id);return{organizationId:record.id,revision:record.revision};}
   if(kind==='eden-org-approve'){const record=await organizations.approve(id,Number(input['revision']),humanSign,rootSign);return{organizationId:record.id,revision:record.revision};}
   if(kind==='eden-org-pause'){
    const current=(await organizations.view()).organizations.find(item=>item.id===id);
    if(!current||current.revision!==Number(input['revision'])||current.status!=='active')throw new Error('La organización cambió o no está activa; actualice antes de pausar');
    let cancelledMissions=0;
    for(const mission of current.missions){
     if(!mission.engineExecutionId||!mission.engineQueueId)continue;
     const queue=await this.operation().viewQueue(mission.engineQueueId),job=queue?.jobs[mission.engineExecutionId];
     if(job&&['proposed','queued','running'].includes(job.status)){
      try{await this.operation().cancel(keys,mission.engineExecutionId,mission.engineQueueId);cancelledMissions++;}
      catch(error){const latest=await this.operation().viewQueue(mission.engineQueueId),status=latest?.jobs[mission.engineExecutionId]?.status;if(!status||!['completed','cancelled','expired'].includes(status))throw error;}
     }
    }
    const record=await organizations.pause(id,Number(input['revision']),humanSign,rootSign);return{organizationId:record.id,revision:record.revision,cancelledMissions};
   }
   if(kind==='eden-org-resume'){const record=await organizations.resume(id,Number(input['revision']),humanSign,rootSign);return{organizationId:record.id,revision:record.revision};}
   if(kind==='eden-mission-propose'){const orgId=String(input['orgId']??'');const record=await organizations.proposeMission(orgId,Number(input['revision']),input,humanSign,rootSign);return{organizationId:record.id,revision:record.revision,mission:record.missions.at(-1)};}
   if(kind==='eden-mission-approve'){const orgId=String(input['orgId']??'');const record=await organizations.approveMission(orgId,Number(input['revision']),String(input['missionId']??''),humanSign,rootSign);return{organizationId:record.id,revision:record.revision,mission:record.missions.find(item=>item.id===input['missionId'])};}
   if(kind==='eden-mission-prepare'){
    const orgId=String(input['orgId']??''),missionId=String(input['missionId']??''),org=(await organizations.view()).organizations.find(item=>item.id===orgId),mission=org?.missions.find(item=>item.id===missionId);
    if(!org||org.status!=='active'||!mission||mission.status!=='approved-for-engine-review')throw new Error('La organización o misión no está aprobada');
    if(mission.engineStatus==='prepared'&&mission.engineExecutionId&&mission.engineQueueId){const queue=await this.operation().viewQueue(mission.engineQueueId),job=queue?.jobs[mission.engineExecutionId];if(job&&digest(job.spec)===mission.engineSpecHash)return{organizationId:org.id,missionId,executionId:mission.engineExecutionId,specHash:mission.engineSpecHash,existing:true};throw new Error('La preparación previa no coincide con la cola; se requiere conciliación humana');}
    const executionId='CHX008-EDEN-'+digest([org.id,mission.id]).slice(0,32).toUpperCase(),plan=planObjective(mission.objective,executionId);
    if(!plan.executable||!plan.kind)throw new Error('El objetivo no coincide con un flujo determinista permitido; requiere revisión humana. Use términos como documentos, diagnóstico de recursos o análisis de código.');
    const missing=plan.tasks.filter(task=>!org.mandates.some(mandate=>mandate.guardianId===task.agentId));if(missing.length)throw new Error('El plan requiere guardianes no incluidos en este nivel: '+missing.map(task=>task.agentId).join(', '));
    const binding={organizationId:org.id,missionId:mission.id,guardianId:mission.guardianId},prepared=await this.operation().proposeEdenMission(keys,plan,binding);
    try{const record=await organizations.bindEngineExecution(org.id,Number(input['revision']),mission.id,prepared.id,prepared.specHash,prepared.queueId,humanSign,rootSign);return{organizationId:record.id,revision:record.revision,mission:record.missions.find(item=>item.id===mission.id),executionId:prepared.id,specHash:prepared.specHash};}
    catch(error){const latest=(await organizations.view()).organizations.find(item=>item.id===org.id)?.missions.find(item=>item.id===mission.id);if(latest?.engineExecutionId===prepared.id&&latest.engineSpecHash===prepared.specHash)return{organizationId:org.id,missionId,executionId:prepared.id,specHash:prepared.specHash,existing:true};if(prepared.created)await this.operation().cancel(keys,prepared.id,prepared.queueId).catch(()=>{});throw error;}
   }
   if(kind==='eden-mission-authorize'){
    const orgId=String(input['orgId']??''),missionId=String(input['missionId']??''),org=(await organizations.view()).organizations.find(item=>item.id===orgId),mission=org?.missions.find(item=>item.id===missionId);
    if(!org||org.status!=='active'||!mission||mission.engineStatus!=='prepared'||!mission.engineExecutionId||!mission.engineSpecHash)throw new Error('La misión no está preparada para concesión técnica');
    if(!mission.engineQueueId)throw new Error('La misión no tiene cola vinculada');const queue=await this.operation().viewQueue(mission.engineQueueId);if(!queue)throw new Error('La cola histórica de la misión no existe');const job=queue.jobs[mission.engineExecutionId];
    if(!job||job.spec.kind!=='collective-mission'||!job.spec.eden||job.spec.eden.organizationId!==org.id||job.spec.eden.missionId!==mission.id||digest(job.spec)!==mission.engineSpecHash)throw new Error('La especificación de la cola no coincide con la misión EDEN');
    if(job.status==='queued'&&job.grant)return{organizationId:org.id,missionId,grantHash:digest(job.grant),existing:true};
    if(job.status!=='proposed'||job.grant)throw new Error('La misión ya no está en estado autorizable');await this.operation().authorize(keys,mission.engineExecutionId,mission.engineQueueId);return{organizationId:org.id,missionId,grantHash:digest((await this.operation().viewQueue(mission.engineQueueId))!.jobs[mission.engineExecutionId]!.grant)};
   }
   if(kind==='eden-mission-execute'){
    const orgId=String(input['orgId']??''),missionId=String(input['missionId']??''),org=(await organizations.view()).organizations.find(item=>item.id===orgId),mission=org?.missions.find(item=>item.id===missionId);
    if(!org||org.status!=='active'||!mission||!mission.engineExecutionId)throw new Error('Misión EDEN sin preparación técnica');
    if(!mission.engineQueueId)throw new Error('La misión no tiene cola vinculada');const pid=await this.operation().startJob(keys,mission.engineExecutionId,org.id,mission.engineQueueId);await this.change(keys,kind,mission.engineExecutionId);return{organizationId:org.id,missionId,pid};
   }
   if(kind==='eden-mission-cancel'){
    const orgId=String(input['orgId']??''),missionId=String(input['missionId']??''),org=(await organizations.view()).organizations.find(item=>item.id===orgId),mission=org?.missions.find(item=>item.id===missionId);
    if(!org||!mission?.engineExecutionId)throw new Error('Misión EDEN sin ejecución vinculada');if(!mission.engineQueueId)throw new Error('La misión no tiene cola vinculada');await this.operation().cancel(keys,mission.engineExecutionId,mission.engineQueueId);await this.change(keys,kind,mission.engineExecutionId);return{organizationId:org.id,missionId};
   }
   if(kind==='eden-memory-propose'){
    const orgId=String(input['orgId']??''),org=(await organizations.view()).organizations.find(item=>item.id===orgId),memoryId=input['memoryId'];if(!org||org.status!=='active')throw new Error('Organización EDEN inactiva');
    if(typeof memoryId!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(memoryId))throw new TypeError('Identificador de memoria inválido');const agent=identify(input['agentId']),scope=input['scope'];if(!org.mandates.some(mandate=>mandate.guardianId===agent.id)||!['individual','collective'].includes(String(scope)))throw new Error('Guardián o ámbito fuera del mandato');
    const fact:Fact={subject:String(input['subject']??''),state:String(input['state']??''),impact:String(input['impact']??'') as Fact['impact']},memory=await this.ensureOrganizationMemory(org.id),expiresAt=Date.now()+3600000,agentKey=keys.agents.get(agent.id)!;
    const lease:Lease={kind:'memory-lease',storeId:edenMemoryStoreId(org.id),agentId:agent.id,publicKey:agentKey.publicKey,missionId:'EDEN-'+org.id,scopes:[scope as Scope],expiresAt,nonce:randomUUID()},signedLease=humanSign(lease);
    await memory.grant(signedLease);const readers=scope==='collective'?org.mandates.map(mandate=>mandate.guardianId):[agent.id];
    const result=await memory.propose(agentKey.signed<Proposal>({kind:'propose',leaseHash:digest(signedLease),nonce:randomUUID(),id:memoryId,expectedVersion:0,scope:scope as Scope,readers,fact,source:{id:'EDEN-'+org.id,digest:digest([org.id,memoryId,fact])},expiresAt}));
    await this.change(keys,kind,org.id+':'+memoryId);return{organizationId:org.id,...result};
   }
   if(kind==='eden-memory-admit'){
    const orgId=String(input['orgId']??''),memoryId=String(input['memoryId']??''),org=(await organizations.view()).organizations.find(item=>item.id===orgId);if(!org)throw new Error('Organización EDEN desconocida');
    const memory=await this.ensureOrganizationMemory(org.id),record=(await memory.snapshot()).records.find(item=>item.id===memoryId);if(!record)throw new Error('Registro de memoria desconocido');
    await memory.admin(humanSign({kind:'admit',id:record.id,version:record.version,contentHash:contentHash(record),confidence:'verified',nonce:randomUUID()}));await this.change(keys,kind,org.id+':'+memoryId);return{organizationId:org.id,memoryId};
   }
   const engine=this.custody();
  if(kind==='colloquium-hybrid-authorize'){if(typeof input['nonce']!=='string')throw new TypeError('Pilot nonce invalid');const p=makeHybridPlan();await this.hybridPilot().authorize(p,keys.human.signed(pilotGrant(p,input['nonce'])));await this.change(keys,kind,digest(p));return;}
  if(kind==='colloquium-hybrid-run'){await this.hybridPilot().run();await this.change(keys,kind,'COLLOQUIUM-0007');return;}
  if(kind==='colloquium-hybrid-inspect'){const d=await this.hybridPilot().diagnosis();if(!d)throw new Error('Sin diagnóstico');return{quarantine:await this.hybridPilot().inspectQuarantine(keys.human.signed({kind:'inspect-quarantine',diagnosisHash:d.digest}))};}

  if(kind==='colloquium-learning-authorize'){
   if(typeof input['nonce']!=='string')throw new TypeError('Pilot nonce invalid');const plan=await this.learningPilot().prepareLearning();await this.learningPilot().authorize(plan,keys.human.signed(pilotGrant(plan,input['nonce'])));await this.change(keys,kind,digest(plan));return;
  }
  if(kind==='colloquium-learning-run'){await this.learningPilot().run();await this.change(keys,kind,'COLLOQUIUM-0006');return;}
  if(kind==='colloquium-learning-cancel'){await this.learningPilot().cancel();await this.change(keys,kind,'human');return;}
  if(kind==='colloquium-learning-inspect'){const d=await this.learningPilot().diagnosis();if(!d)throw new Error('Sin diagnóstico');const signed=keys.human.signed({kind:'inspect-quarantine' as const,diagnosisHash:d.digest});const quarantine=await this.learningPilot().inspectQuarantine(signed);await this.store.transact('colloquium-0006-inspection',()=>({state:{command:signed,at:Date.now(),quarantineHash:d.quarantine?.sha256??null},result:null}));return{quarantine};}
  if(kind==='colloquium-autocorrection-authorize'){
   if(typeof input['question']!=='string'||typeof input['nonce']!=='string')throw new TypeError('Plan piloto inválido');const plan=makeAutocorrectionPlan(input['question']);await this.autocorrection().authorize(plan,keys.human.signed(pilotGrant(plan,input['nonce'])));await this.change(keys,kind,digest(plan));return;
  }
  if(kind==='colloquium-autocorrection-run'){await this.autocorrection().run();await this.change(keys,kind,'COLLOQUIUM-0005');return;}
  if(kind==='colloquium-quarantine-inspect'){const d=await this.autocorrection().diagnosis();if(!d)throw new Error('Sin diagnóstico');return{quarantine:await this.autocorrection().inspectQuarantine(keys.human.signed({kind:'inspect-quarantine',diagnosisHash:d.digest}))};}
  if(kind==='colloquium-correction-propose'){const d=await this.autocorrection().diagnosis();if(!d)throw new Error('Sin diagnóstico');await this.corrections().propose(d,keys.human.signed({kind:'propose',diagnosisHash:d.digest,nonce:randomUUID()}));return;}
  if(kind==='colloquium-correction-review'){if(input['decision']!=='approved-for-future-evaluation'&&input['decision']!=='rejected')throw new TypeError('Decisión inválida');const p=await this.corrections().view();if(!p)throw new Error('Sin propuesta');await this.corrections().decide(keys.human.signed({kind:'review',proposalHash:p.proposalHash,decision:input['decision'],nonce:randomUUID()}));return;}
  if(kind==='colloquium-correction-learn'){
   const review=this.corrections(),payload=await review.learningPayload(),source={id:'COLLOQUIUM-0005',digest:digest(payload)},id='COLLOQUIUM-0005-LEARNING',memory=this.memory(),snapshot=await memory.snapshot();
   const found=snapshot.records.find(r=>r.id===id);if(found&&found.source.digest!==source.digest)throw new Error('Aprendizaje previo incompatible');
   if(!found){const lease:Lease={kind:'memory-lease',storeId:'console-memory',agentId:'CHX-12',publicKey:keys.agents.get('CHX-12')!.publicKey,missionId:'COLLOQUIUM-0005',scopes:['episode'],expiresAt:Date.now()+3600000,nonce:randomUUID()},signed=keys.human.signed(lease);await memory.grant(signed);await memory.propose(keys.agents.get('CHX-12')!.signed({kind:'propose',leaseHash:digest(signed),nonce:randomUUID(),id,expectedVersion:0,scope:'episode',readers:['CHX-12','CHX-06','CHX-03'],fact:{subject:'notice',state:'notice',impact:'none'},source,expiresAt:lease.expiresAt}));}
   const current=await review.view();if(!current?.learning)await review.markLearning(keys.human.signed({kind:'learning',recordId:id,sourceHash:source.digest,nonce:randomUUID()}));return;
  }
  if(kind==='colloquium-structured-authorize'){
   if(typeof input['nonce']!=='string')throw new TypeError('Pilot nonce invalid');
   const plan=await this.structured().prepareStructured();const grant=keys.human.signed(pilotGrant(plan,input['nonce']));
   await this.structured().authorize(plan,grant);await this.change(keys,kind,grant.payload.planHash);return;
  }
  if(kind==='colloquium-structured-run'){await this.structured().run();await this.change(keys,kind,'COLLOQUIUM-0004');return;}
  if(kind==='colloquium-comparison-authorize'){
   if(typeof input['nonce']!=='string')throw new TypeError('Pilot nonce invalid');
   const plan=await this.comparison().prepareComparison();const grant=keys.human.signed(pilotGrant(plan,input['nonce']));
   await this.comparison().authorize(plan,grant);await this.change(keys,kind,grant.payload.planHash);return;
  }
  if(kind==='colloquium-comparison-run'){await this.comparison().run();await this.change(keys,kind,'COLLOQUIUM-0003');return;}
  if(kind==='colloquium-coordinated-authorize'){
   if(typeof input['nonce']!=='string')throw new TypeError('Pilot nonce invalid');
   const plan=await this.coordinated().prepareCoordinated();const grant=keys.human.signed(pilotGrant(plan,input['nonce']));
   await this.coordinated().authorize(plan,grant);await this.change(keys,kind,grant.payload.planHash);return;
  }
  if(kind==='colloquium-coordinated-run'){await this.coordinated().run();await this.change(keys,kind,'COLLOQUIUM-0002');return;}
  if(kind==='colloquium-pilot-authorize'){
   if(typeof input['question']!=='string'||typeof input['nonce']!=='string')throw new TypeError('Pilot input invalid');
   const plan=makePilotPlan(input['question']);const grant=keys.human.signed(pilotGrant(plan,input['nonce']));
   await this.pilot().authorize(plan,grant);await this.change(keys,kind,grant.payload.planHash);return;
  }
  if(kind==='colloquium-pilot-run'){await this.pilot().run();await this.change(keys,kind,'COLLOQUIUM-0001');return;}
  if(kind==='colloquium-ask'){
   if(typeof input['question']!=='string')throw new TypeError('Pregunta inválida');
   await this.colloquium().ask(input['question']);
   await this.change(keys,kind,digest(input['question']));
   return;
  }
  if(kind==='colloquium-cancel'){
   await this.colloquium().cancel();
   await this.change(keys,kind,'human');
   return;
  }
  if(kind==='colloquium-propose'){
   if(typeof input['question']!=='string')throw new TypeError('Pregunta inválida');
   await this.colloquium().proposeMission(input['question']);
   await this.change(keys,kind,digest(input['question']));
   return;
  }
  if(kind==='colloquium-authorize-real'){
   const nonce=typeof input['nonce']==='string'?input['nonce']:'';
   if(!/^[A-Za-z0-9-]{1,80}$/.test(nonce))throw new TypeError('Nonce inválido');
   const now=Date.now();
   const grant=keys.human.signed<ColloquiumRealGrantPayload>({
    kind:'colloquium-real-inference-grant',
    id:'COLLOQUIUM-REAL-'+nonce,
    conversationId:'COLLOQUIUM-0001',
    issuedAt:now,
    expiresAt:now+600000,
    maxCalls:3,
    totalTokens:3000,
    maxOutputTokens:512,
    nonce,
   });
   await this.colloquium().authorizeRealAuthorization(grant,this.config!.humanPublic);
   await this.change(keys,kind,nonce);
   return;
  }
  if(kind.startsWith('mandatum-')){
   const custody=await this.ledger(),cert=custody.certificates.at(-1)!.payload,now=Date.now();
   if(cert.publicKey!==keys.human.publicKey||custody.revokedKeys.includes(cert.id)||cert.notBefore>now||cert.notAfter<=now)throw new Error('Human certificate not current');
   const m=this.mandatum(),signer=<T>(p:T)=>keys.root.signed(p);
   if(kind==='mandatum-assign')await m.apply(keys.human.signed(mandateCommand('assign','ALL',null,now,randomUUID())),signer);
   else if(kind==='mandatum-control'){
    const decision=input['decision'],version=input['version'];
    if((decision!=='review'&&decision!=='suspend'&&decision!=='resume'&&decision!=='revoke')||typeof version!=='number'||!Number.isSafeInteger(version)||version<1)throw new TypeError('Invalid mandate control');
    await m.apply(keys.human.signed(mandateCommand(decision,id,version,now,randomUUID())),signer);
   }else if(kind==='mandatum-eden-preview'){
    const view=await m.view();if(!view||digest(view.payload.records)!==input['mandatesHash'])throw new Error('Stale mandates');
    const draft=await m.planEden(now);if(draft.mandatesHash!==input['mandatesHash'])throw new Error('Stale mandates');
    await m.prepareEden(keys.human.signed({kind:'eden-prepare',id:'EDEN-0001',mandatesHash:draft.mandatesHash,at:now,nonce:randomUUID(),snapshotHash:digest(draft)}),draft,signer);
   }else if(kind==='mandatum-eden-refresh'){
    const proof=await m.view();if(!proof||digest(proof.payload.records)!==input['mandatesHash'])throw Error('Stale mandates');const draft=await m.planEden(now,true);await m.refreshEden(keys.human.signed({kind:'eden-refresh',id:'EDEN-0001',mandatesHash:draft.mandatesHash,at:now,nonce:randomUUID(),snapshotHash:digest(draft)}),draft,signer);
   }else if(kind==='mandatum-eden-reject'){
    const reason=input['reason'];if(reason!=='no-utility'&&reason!=='duplicate'&&reason!=='conflict'&&reason!=='out-of-scope'&&reason!=='oracle-mismatch')throw Error('Rejection reason required');const p=await m.view();if(!p?.payload.eden)throw Error('EDEN preview absent');const manifest=freezeEden(true,p.payload.eden.council.createdAt);await this.eden().reject(keys.human.signed({kind:'eden-reject',needKey:edenNeedKey(),evidenceHash:manifest.source.sha256,mandatesHash:digest(p.payload.records),reason,at:now,nonce:randomUUID()}));
   }else if(kind==='mandatum-eden-learn'){
    const e=await this.eden().view();if(e?.status!=='published'||!e.result)throw Error('Published verified result required');const id='EDEN-0001-LEARNING',memory=this.memory(),snapshot=await memory.snapshot();if(snapshot.records.some(r=>r.id===id))throw Error('Learning already proposed');const lease:Lease={kind:'memory-lease',storeId:'console-memory',agentId:'CHX-12',publicKey:keys.agents.get('CHX-12')!.publicKey,missionId:'EDEN-0001',scopes:['episode'],expiresAt:now+3600000,nonce:randomUUID()},signed=keys.human.signed(lease);await memory.grant(signed);await memory.propose(keys.agents.get('CHX-12')!.signed({kind:'propose',leaseHash:digest(signed),nonce:randomUUID(),id,expectedVersion:0,scope:'episode',readers:['CHX-12','CHX-07','CHX-03'],fact:{subject:'notice',state:'notice',impact:'none'},source:{id:'EDEN-0001',digest:digest(e.result)},expiresAt:lease.expiresAt}));
   }else if(kind==='mandatum-eden-freeze'){
    const proof=await m.view(),e=proof?.payload.eden;if(!e||e.status!=='review-required'||e.expiresAt<=now||e.mandatesHash!==digest(proof!.payload.records)||typeof input['expectedPattern']!=='boolean')throw Error('Current eligible EDEN preview and oracle required');
    if(await this.eden().view())throw Error('EDEN already authorized');const previous=await this.store.read<Signed<{manifest:EdenManifest}>>('console-eden-preparation');if(previous){verifySigned(previous.state,keys.human.publicKey);if(previous.state.payload.manifest.observedAt===e.council.createdAt)throw Error('EDEN already frozen');await this.store.transact('console-eden-preparation-'+digest(previous.state),()=>({state:previous.state,result:undefined}));}const manifest=freezeEden(input['expectedPattern'],e.council.createdAt),certificate=(await this.ledger()).certificates.at(-1)!;
    const preparation=await this.operation().prepareEden(keys,certificate,manifest);await (this.store as IntegrityStore).transactGuarded('console-eden-preparation','console-eden-0001',(row,authority)=>{if(authority||digest(row?.state??null)!==digest(previous?.state??null))throw Error('EDEN preparation changed');return{state:keys.human.signed(preparation),result:undefined};});
   }else if(kind==='mandatum-eden-authorize'){
    const prep=await this.store.read<Signed<{manifest:EdenManifest;queueId:string;workerId:string;workerPublic:string;specHash:string;certificateHash:string}>>('console-eden-preparation'),proof=await m.view();if(!prep||!proof?.payload.eden)throw Error('EDEN preparation absent');verifySigned(prep.state,keys.human.publicKey);const p=prep.state.payload;if(digest(p.manifest)!==input['manifestHash'])throw Error('EDEN manifest must be reviewed');checkManifest(p.manifest);
    const q=await this.operation().current();if(!q)throw Error('EDEN queue absent');const qs=await q.snapshot();if(qs.policy.payload.storeId!==p.queueId)throw Error('EDEN queue changed');const expiresAt=Math.min(now+300000,qs.policy.payload.endsAt,cert.notAfter,proof.payload.eden.expiresAt);
    if(!qs.jobs[EDEN_JOB]?.grant)await q.authorize(keys.human.signed({kind:'authorize-job',jobId:EDEN_JOB,specHash:p.specHash,epoch:qs.certificates.at(-1)!.payload.epoch,expiresAt,maxAttempts:1,nonce:randomUUID()}));
    const grant:OperationalGrant={kind:'eden-local-authorize',...p,mandatesHash:digest(proof.payload.records),previewHash:digest(proof.payload.eden),issuedAt:now,expiresAt,nonce:randomUUID(),maxAttempts:1,maxTokens:0};await this.eden().authorize(keys.human.signed(grant));
   }else if(kind==='mandatum-eden-run'){
    const view=await this.eden().view();if(!view||view.status!=='authorized'||view.grant.expiresAt<=now)throw Error('Specific EDEN grant required');await this.operation().startEden(keys,view.grant.queueId,view.grant.workerId,view.grant.expiresAt);
   }else if(kind==='mandatum-eden-inspect'){
    const view=await this.eden().view();if(!view||view.candidateHash!==input['candidateHash']||!view.candidateHash)throw Error('Candidate hash required');return{candidate:await this.eden().inspect(keys.human.signed({kind:'eden-inspect',grantHash:view.grantHash,candidateHash:view.candidateHash}))};
   }else if(kind==='mandatum-eden-publish'){
    await this.eden().humanStage('publish',keys.human.signed.bind(keys.human));const v=(await this.eden().view())!;await this.operation().reconcileEden(v.grant.queueId);
   }else if(kind==='mandatum-eden-reconcile'){
    const v=await this.eden().view();if(!v)throw Error('EDEN absent');await this.operation().reconcileEden(v.grant.queueId);
   }else throw new Error('Unknown mandate action');
   return;
  }
  if(kind.startsWith('council-')){
   const council=this.council();
   if(kind==='council-open')await council.open(keys,(await this.ledger()).certificates.at(-1)!);
   else if(kind==='council-observe')await council.observe(keys,id,String(input['scenario']) as 'real'|Scenario,String(input['strategy']) as Cycle['strategy']);
   else if(kind==='council-conflict')await council.conflict(keys,id);
   else if(kind==='council-authorize')await council.authorize(keys,id,String(input['proposalId']));
   else if(kind==='council-cancel')await council.cancel(keys,id);
   else if(kind==='council-learn')await council.learn(keys,id);
   else if(kind==='council-admit')await council.admit(keys,id);
   await this.change(keys,kind,id||'human');return;
  }
  if(kind.startsWith('operation-')){
   const op=this.operation();
   if(kind==='operation-open')await op.open(keys,(await this.ledger()).certificates.at(-1)!);
   else if(kind==='operation-propose'){if(!['synthetic-priority','local-doc-inventory'].includes(String(input['taskKind'])))throw new TypeError('Tarea fuera de alcance');await op.propose(keys,id,input['taskKind'] as 'synthetic-priority'|'local-doc-inventory');}
   else if(kind==='operation-collective-propose'){
    if(typeof input['objective']!=='string')throw new TypeError('Objetivo inválido');
    await op.proposeCollective(keys,planObjective(input['objective'],id));
   }
   else if(kind==='operation-authorize')await op.authorize(keys,id);
   else if(kind==='operation-start')await op.start(keys);
   else if(kind==='operation-cancel')await op.cancel(keys,id);
   else if(kind==='operation-resume')await op.resume(keys);
   await this.change(keys,kind,id||'human');return;
  }
  if(kind==='create'){
   if(!['all','identity'].includes(String(input['route']))||Object.keys((await this.ledger()).missions).length>=16)throw new Error('Límite de misión');await engine.create(custodyPlan(this.missionId(id),input['route'] as 'all'|'identity'));
  }else if(kind==='authorize'){
   const report=await engine.report(this.missionId(id));const now=Date.now(),cert=(await this.ledger()).certificates.at(-1)!.payload;
   await engine.authorize(keys.human.signed<MissionGrant>({kind:'mission-grant',id:'grant-'+randomUUID(),missionId:report.plan.id,planHash:digest(report.plan),keyId:keys.human.id,epoch:cert.epoch,issuedAt:now,expiresAt:Math.min(now+600000,cert.notAfter),maxUnits:report.plan.budget,agentUnits:1,nonce:randomUUID()}));
  }else if(kind==='execute'){
   for(let n=0;n<12;n++){await this.active();const step=await engine.step(this.missionId(id));if(['completada','cancelada'].includes(step.status))break;}
  }else if(kind==='cancel')await engine.control(keys.human.signed({kind:'cancel-mission',missionId:this.missionId(id),keyId:keys.human.id,nonce:randomUUID()}));
  else if(kind==='memory-propose'){
   const agent=identify(input['agentId']);const scope=input['scope'];if(!['individual','collective'].includes(String(scope))||typeof input['shared']!=='boolean'||typeof input['subject']!=='string'||typeof input['state']!=='string'||!['blocked','none'].includes(String(input['impact'])))throw new TypeError('Memoria fuera de alcance');
   const memory=this.memory(),lease=keys.human.signed<Lease>({kind:'memory-lease',storeId:'console-memory',agentId:agent.id,publicKey:keys.agents.get(agent.id)!.publicKey,missionId:'MANIFESTACION-UI',scopes:[scope as 'individual'|'collective'],expiresAt:Date.now()+3600000,nonce:randomUUID()});await memory.grant(lease);
   await memory.propose(keys.agents.get(agent.id)!.signed<Proposal>({kind:'propose',leaseHash:digest(lease),nonce:randomUUID(),id,expectedVersion:0,scope:scope as 'individual'|'collective',readers:input['shared']?AGENTS.map(a=>a.id):[agent.id],fact:{subject:input['subject'],state:input['state'],impact:input['impact'] as 'blocked'|'none'},source:{id:'UI-HUMAN',digest:digest([id,input['subject'],input['state'],input['impact']])},expiresAt:Date.now()+1800000}));
  }else if(kind==='memory-admit'){
   const memory=this.memory(),r=(await memory.snapshot()).records.find(r=>r.id===id);if(!r)throw new Error('Registro desconocido');await memory.admin(keys.human.signed({kind:'admit',id:r.id,version:r.version,contentHash:contentHash(r),confidence:'verified',nonce:randomUUID()}));
  }else if(kind==='review'){
   const candidate=this.proposals().find(c=>c.id===id);if(!candidate)throw new Error('Propuesta desconocida');
   await this.change(keys,'evolution.reviewed',id,m=>{const at=Date.now();m.reviews.push({id,patchHash:candidate.patchHash,at,signature:keys.human.signed({kind:'review-only-no-application',id,patchHash:candidate.patchHash,at})});});return;
  }
  await this.change(keys,'action.'+kind,id);
 }
 async evidence(keys:Keys){return keys.root.signed({schema:'CHX-MANIFESTATION-1',operation:(await this.operation().current())?await (await this.operation().current())!.snapshot():null,council:await this.council().view(),checkpoint:await this.custody().checkpoint(p=>keys.root.signed(p)),memory:keys.human.signed(await this.memory().snapshot()),meta:await this.meta(),humanPublic:this.config!.humanPublic,rootPublic:this.config!.rootPublic,security:(await this.store.read('console-security'))?.state??null,tokens:0});}
 async close(){await this.hybridController?.close();await this.learningController?.close();await this.autocorrectionController?.close();await this.structuredController?.close();await this.comparisonController?.close();await this.coordinatedController?.close();await this.pilotController?.close();await this.operationController?.close();await this.store.close();}
}
