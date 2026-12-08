import {existsSync,readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import type {DocumentStore} from '../persistence/store.js';
import {digest,type Signed} from '../genesis/model.js';
import type {Certificate} from '../custody/types.js';
import {Council,observeAuthorized,sourceHash,type CouncilPolicy} from '../council/engine.js';
import {PURPOSES,CRITERIA,controlledObservation,executionPlan,type Scenario,type Cycle} from '../council/model.js';
import {Memory,contentHash,type Lease,type Proposal} from '../memory/engine.js';
import {AGENTS} from '../core/registry.js';
import {verifySpecResult} from '../operation/tasks.js';
import type {Keys} from './service.js';
import type {ConsoleOperation} from './operation.js';

export class ConsoleCouncil {
 private readonly engine:Council;
 private readonly memory:Memory;
 constructor(private readonly store:DocumentStore,root:string,human:string,private readonly operation:ConsoleOperation){this.engine=new Council(store,'console-council',root);this.memory=new Memory(store,'console-memory',human);}
 async view(){
  if(!await this.store.read('console-council'))return null;
  const proof=await this.engine.snapshot(),memory=await this.memory.snapshot(),queue=await this.operation.current(),state=queue?await queue.snapshot():null;
  return{proof,cycles:Object.values(proof.payload.cycles).map(c=>{const p=c.proposals.find(p=>p.status==='recommended');const job=p?state?.jobs[executionPlan(c.id,p).missionId]:undefined;const learningId=proof.payload.learning[c.id];return{cycle:c,supervisorConflict:proof.payload.supervisorConflicts?.[c.id]??null,cancelled:proof.payload.cancelled.includes(c.id),authorization:proof.payload.grants[c.id]??null,job:job??null,learning:learningId?memory.records.find(r=>r.id===learningId)??null:null};})};
 }
 async open(keys:Keys,certificate:Signed<Certificate>){
  if(!await this.store.read('console-council')){
   const policy:CouncilPolicy={kind:'council-policy',id:'console-council',authority:keys.human.publicKey,constitutionHash:sourceHash('.','CONSTITUTION.md'),purposesHash:digest(PURPOSES),criteriaHash:digest(CRITERIA),expiresAt:Math.min(Date.now()+1800000,certificate.payload.notAfter),maxCycles:8,maxTokens:0};
   await this.engine.initialize(keys.root.signed(policy),p=>keys.root.signed(p));
  }
  if(!await this.operation.current())await this.operation.open(keys,certificate);
 }
 async observe(keys:Keys,id:string,scenario:'real'|Scenario,strategy:Cycle['strategy']){
  if(!['real','need','insufficient','healthy','veto','costly'].includes(scenario)||!['council','conventional'].includes(strategy))throw new TypeError('Escenario o referencia desconocidos');
  const existing=(await this.engine.snapshot()).payload,memory=await this.memory.snapshot();
  const learnedKeys=Object.entries(existing.learning).filter(([,recordId])=>memory.records.some(r=>r.id===recordId&&r.status==='valid'&&r.scope==='collective'&&r.expiresAt>Date.now()&&r.version===memory.versions[r.id]&&r.admission!==null)).flatMap(([cycleId])=>existing.cycles[cycleId]?.proposals.map(p=>p.effectKey)??[]);
  const observations=scenario==='real'?await observeAuthorized('.'): [controlledObservation(scenario,Date.now())];
  // Solo consultar experiencia individual de los dominios observados, con ACL real.
  for(const agentId of new Set(observations.map(o=>o.domain))){
   if(!memory.records.some(r=>r.owner===agentId&&r.scope==='individual'&&r.status==='valid'&&r.expiresAt>Date.now()))continue;
   const lease:Lease={kind:'memory-lease',storeId:'console-memory',agentId,publicKey:keys.agents.get(agentId)!.publicKey,missionId:id,scopes:['individual'],expiresAt:Date.now()+60000,nonce:randomUUID()};const signed=keys.human.signed(lease);await this.memory.grant(signed);
   const history=await this.memory.query(keys.agents.get(agentId)!.signed({kind:'query',leaseHash:digest(signed),nonce:randomUUID(),terms:'notice',limit:8}));
   for(const record of history){const prior=existing.cycles[record.source.id];if(prior)learnedKeys.push(...prior.proposals.filter(p=>p.agentId===agentId).map(p=>p.effectKey));}
  }

  return this.engine.observe(keys.human.signed({kind:'observe',id,observations,strategy,at:Date.now(),learnedKeys:[...new Set(learnedKeys)],nonce:randomUUID()}),p=>keys.root.signed(p));
 }
 async authorize(keys:Keys,id:string,proposalId:string){
  const s=(await this.engine.snapshot()).payload,c=s.cycles[id],p=c?.proposals.find(p=>p.id===proposalId);
  if(!p)throw new Error('Iniciativa desconocida');const plan=executionPlan(id,p);
  const queue=await this.operation.current();if(!queue)throw new Error('Abrir ventana primero');const qs=await queue.snapshot();
  let grant=s.grants[id];
  if(!grant){await this.engine.authorize(keys.human.signed({kind:'authorize',cycleId:id,proposalId,queueId:qs.policy.payload.storeId,planHash:digest(plan),observationHash:p.observationHash,expiresAt:Math.min(c!.expiresAt,qs.policy.payload.endsAt,Date.now()+240000),nonce:randomUUID()}),p=>keys.root.signed(p));grant=(await this.engine.snapshot()).payload.grants[id]!;}
  const link={ledgerId:'console-council',cycleId:id,proposalId,authorizationHash:digest(grant)};
  await this.engine.assertExecution(link,plan,'.',qs.policy.payload.storeId);
  const existing=qs.jobs[plan.missionId];
  if(!existing)await this.operation.proposeCollective(keys,plan,link);
  else if(['queued','running','completed'].includes(existing.status))return;
  else if(existing.status!=='proposed')throw new Error('No reabrir misión cancelada o vencida');
  await this.operation.authorize(keys,plan.missionId);

 }
 async conflict(keys:Keys,id:string){await this.engine.declareConflict(keys.human.signed({kind:'supervisor-conflict',cycleId:id,reason:'personal-interest',nonce:randomUUID()}),p=>keys.root.signed(p));}
 async cancel(keys:Keys,id:string){
  const s=(await this.engine.snapshot()).payload,c=s.cycles[id];if(!c)throw new Error('Ciclo desconocido');
  const p=c.proposals.find(p=>p.status==='recommended'),q=await this.operation.current(),qs=q?await q.snapshot():null,job=p?qs?.jobs[executionPlan(id,p).missionId]:null;
  if(job&&['proposed','queued','running'].includes(job.status))await this.operation.cancel(keys,job.spec.id);
  await this.engine.control(keys.human.signed({kind:'cancel',cycleId:id,nonce:randomUUID()}),p=>keys.root.signed(p));
 }
 async learn(keys:Keys,id:string){
  const s=(await this.engine.snapshot()).payload,c=s.cycles[id];if(!c)throw new Error('Ciclo desconocido');
  if(s.learning[id])return s.learning[id];
  const p=c.proposals.find(p=>p.status==='recommended'),q=await this.operation.current(),qs=q?await q.snapshot():null,j=p?qs?.jobs[executionPlan(id,p).missionId]:null;
  if(!j||j.status!=='completed'||!j.result||j.spec.kind!=='collective-mission'||!j.spec.council||!verifySpecResult(j.spec,j.result)||j.result.collective?.model.tokens!==0)throw new Error('Aprendizaje sin resultado verificado');
  const report=j.result.collective.report;
  if(!/^var[\\/]console[\\/]reports[\\/]CHX008-ALBEDRIO-[A-F0-9]{24}\.md$/.test(report.path)||!existsSync(report.path)||lstatSync(report.path).isSymbolicLink()||realpathSync(report.path).toLowerCase()!==resolve(report.path).toLowerCase()||createHash('sha256').update(readFileSync(report.path)).digest('hex')!==report.sha256)throw new Error('Informe no verificable');
  const memoryId='ALBEDRIO-LEARN-'+digest(id).slice(0,20).toUpperCase(),source={id,digest:digest({completion:j.completion,report})};
  const existing=(await this.memory.snapshot()).records;
  for(const [recordId,owner,scope,readers] of [[memoryId,'CHX-07','collective',AGENTS.map(a=>a.id)],[memoryId+'-I',p!.agentId,'individual',[p!.agentId]]] as const){
   const found=existing.find(r=>r.id===recordId);if(found){if(found.source.digest!==source.digest)throw new Error('Aprendizaje parcial alterado');continue;}
   const lease:Lease={kind:'memory-lease',storeId:'console-memory',agentId:owner,publicKey:keys.agents.get(owner)!.publicKey,missionId:id,scopes:[scope],expiresAt:Date.now()+3600000,nonce:randomUUID()};const signed=keys.human.signed(lease);await this.memory.grant(signed);
   const proposal:Proposal={kind:'propose',leaseHash:digest(signed),nonce:randomUUID(),id:recordId,expectedVersion:0,scope,readers:[...readers],fact:{subject:'notice',state:'notice',impact:'none'},source,expiresAt:lease.expiresAt};
   await this.memory.propose(keys.agents.get(owner)!.signed(proposal));
  }
  await this.engine.control(keys.human.signed({kind:'learning',cycleId:id,memoryId,nonce:randomUUID()}),p=>keys.root.signed(p));
  return memoryId;
 }
 async admit(keys:Keys,id:string){
  const s=(await this.engine.snapshot()).payload,memoryId=s.learning[id],records=(await this.memory.snapshot()).records;
  if(!memoryId)throw new Error('Aprendizaje no pendiente');
  for(const recordId of [memoryId,memoryId+'-I']){const r=records.find(r=>r.id===recordId);if(!r)throw new Error('Aprendizaje incompleto');if(r.status==='valid')continue;if(r.status!=='quarantine')throw new Error('Aprendizaje no pendiente');await this.memory.admin(keys.human.signed({kind:'admit',id:r.id,version:r.version,contentHash:contentHash(r),confidence:'reviewed',nonce:randomUUID()}));}
 }
}
