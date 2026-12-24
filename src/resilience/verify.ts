// Verificador de lectura: sin motor, drivers SQL, vault, proveedor ni ejecución.
import {canonical,digest,fingerprint,verifySigned,type Signed} from '../genesis/model.js';
import {identify} from '../core/registry.js';
import {validatePolicy} from '../conscience/rules.js';
import type {AIProof,State} from '../conscience/types.js';
import type {Reconciliation} from '../conscience/accounting.js';
import type {IntegrityPoint} from '../persistence/integrity.js';
import {createHash} from 'node:crypto';
export interface SnapshotBundle {schema:'CHX009R-BACKUP-1';context:string;documents:{id:string;revision:number;state:unknown;sha256:string}[];configuration:Record<string,unknown>;points:IntegrityPoint[];budgetBlocked:true;additionalInferenceTokens:0;evidenceFiles?:{name:string;sha256:string;base64:string}[]}
export interface SnapshotCheckpoint {schema:'CHX009R-CHECKPOINT-1';context:string;snapshotHash:string;points:IntegrityPoint[];budgetBlocked:true}
const fail=(message:string):never=>{throw new Error(message);};
export function verifySnapshot(bundle:Signed<SnapshotBundle>,checkpoint:Signed<SnapshotCheckpoint>,root:string){
 verifySigned(bundle,root);verifySigned(checkpoint,root);const b=bundle.payload,c=checkpoint.payload;
 if(b.schema!=='CHX009R-BACKUP-1'||c.schema!=='CHX009R-CHECKPOINT-1'||b.context!==fingerprint(root)||c.context!==b.context||c.snapshotHash!==digest(b)||!b.budgetBlocked||!c.budgetBlocked||b.additionalInferenceTokens!==0||canonical(c.points)!==canonical(b.points))fail('Snapshot no coincide con el checkpoint independiente');
 if(!b.documents.length||b.documents.length>256||new Set(b.documents.map(d=>d.id)).size!==b.documents.length||b.points.length!==b.documents.length)fail('Snapshot incompleto o duplicado');
 for(const d of b.documents){const p=b.points.find(p=>p.documentId===d.id);if(!p||!Number.isSafeInteger(d.revision)||d.revision<1||p.context!==b.context||p.revision!==d.revision||d.sha256!==digest(d.state)||p.stateHash!==d.sha256)fail('Documento o mínimo de revisión inválido');}
 if(Object.keys(b.configuration).some(k=>!['rootPublic','humanPublic','certificate'].includes(k)))fail('Configuración no autorizada');
 if(b.configuration['rootPublic']&&fingerprint(String(b.configuration['rootPublic']))!==b.context)fail('Raíz de configuración sustituida');
 if(b.evidenceFiles){if(b.evidenceFiles.length>8||new Set(b.evidenceFiles.map(f=>f.name)).size!==b.evidenceFiles.length)fail('Evidencias duplicadas o excesivas');for(const f of b.evidenceFiles){const bytes=Buffer.from(f.base64,'base64');if(!/^[A-Z0-9_-]+\.json$/i.test(f.name)||bytes.length>2_000_000||createHash('sha256').update(bytes).digest('hex')!==f.sha256)fail('Manifiesto de evidencia inválido');}}
 return{verified:true,documents:b.documents.length,snapshotHash:c.snapshotHash,quarantineRequired:true,budgetBlocked:true};
}
export function verifyAccountingEvidence(proof:Signed<AIProof>,root:string,minimum:IntegrityPoint){
 verifySigned(proof,root);const s=proof.payload.state,p=s.policy.payload,point=proof.payload.integrity;
 if(proof.payload.schema!=='CHX-AI-EVIDENCE-1'||!point||canonical(point)!==canonical(minimum)||point.context!==fingerprint(root)||point.documentId!==p.ledgerId||point.stateHash!==digest(s)||!Number.isSafeInteger(point.revision)||point.revision<1)fail('Referencia independiente ausente, antigua o incompatible');
 verifySigned(s.policy,root);validatePolicy(p,root);if(fingerprint(p.authorityPublicKey)===fingerprint(root))fail('Autoridades no separadas');
 const{events:_events,stateHash,...projection}=s;if(stateHash!==digest(projection)||new Set(s.nonces).size!==s.nonces.length)fail('Estado alterado');
 let previous='ROOT',seq=0;for(const{hash,...e}of s.events){if(e.seq!==++seq||e.previous!==previous||hash!==digest(e))fail('Auditoría alterada');previous=hash;}
 const ledger=s.accounting;if(!ledger||ledger.schema!==2||ledger.entries.length>256)fail('Ledger CHX-016 con atribución obligatoria');
 const calls=new Map<string,{reservation:number;requestHash:string;attempted:boolean;usage:State['calls'][string]['usage']}>(),verifiedReconciliations=new Set<string>(),usedNonces=new Set<string>();previous='ROOT';seq=0;
 for(const{hash,...e}of ledger!.entries){
  const linked=s.calls[e.callId];if(e.seq!==++seq||e.previous!==previous||hash!==digest(e)||!linked||e.missionId!==linked.missionId||e.agentId!==linked.agentId)fail('Historial alterado, reordenado, duplicado o atribución incompatible');previous=hash;
  if(e.kind==='reservation'){if(calls.has(e.callId)||!Number.isSafeInteger(e.reservedTokens)||e.reservedTokens<1||e.usage)fail('Reserva duplicada o inválida');calls.set(e.callId,{reservation:e.reservedTokens,requestHash:e.requestHash,attempted:false,usage:null});continue;}
  const c=calls.get(e.callId);if(!c||c.requestHash!==e.requestHash||c.reservation!==e.reservedTokens||c.usage)fail('Transición sin reserva o posterior al recibo');
  if(e.kind==='attempt'){if(c!.attempted||e.usage)fail('Intento repetido');c!.attempted=true;}
  else if(e.kind==='receipt'||e.kind==='reconciliation'||(e.kind==='error'&&e.reason==='proven-not-started')){
   if(!e.usage||[e.usage.inputTokens,e.usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0))fail('Contadores inválidos');
   if(e.kind==='receipt'&&!c!.attempted)fail('Recibo sin intento');
   if(e.kind==='receipt'&&(e.usage!.inputTokens<1||e.usage!.outputTokens<1))fail('Recibo sin contadores positivos');
   if(e.kind==='error'&&e.reason==='proven-not-started'&&(c!.attempted||e.usage!.inputTokens!==0||e.usage!.outputTokens!==0))fail('Uso positivo no puede declararse no iniciado');
   if(c!.attempted&&e.usage!.inputTokens+e.usage!.outputTokens===0)fail('Consumo desconocido convertido en cero');
   if(e.kind==='reconciliation'){
    const matches=(s.reconciliations??[]).filter(r=>r.payload.callId===e.callId&&digest([r.payload.evidence,r.payload.justificationHash])===e.evidenceHash);
    if(matches.length!==1)fail('Conciliacion ausente o duplicada');
    const command=matches[0]!,reconciliation=command.payload;
    verifySigned(command,p.authorityPublicKey);verifySigned(reconciliation.evidence,p.authorityPublicKey);
    const evidence=reconciliation.evidence.payload,usage=evidence.usage,amount=usage.inputTokens+usage.outputTokens;
    if(reconciliation.kind!=='reconcile'||reconciliation.callId!==e.callId||!/^[-a-zA-Z0-9]{1,80}$/.test(reconciliation.nonce)||!s.nonces.includes(reconciliation.nonce)||usedNonces.has(reconciliation.nonce)||verifiedReconciliations.has(reconciliation.callId)||!/^[a-f0-9]{64}$/.test(reconciliation.justificationHash)||evidence.kind!=='usage-evidence'||evidence.callId!==e.callId||evidence.requestHash!==c!.requestHash||evidence.model!==linked!.model||!['receipt','not-started'].includes(evidence.type)||canonical(usage)!==canonical(e.usage)||[usage.inputTokens,usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0)||!/^[a-f0-9]{64}$/.test(evidence.receiptHash))fail('Evidencia de conciliacion incompatible');
    if(evidence.type==='not-started'){
     if(c!.attempted||amount!==0)fail('No se puede convertir un intento en consumo cero');
    }else if(!c!.attempted||usage.inputTokens<1||usage.outputTokens<1||amount>c!.reservation||usage.inputTokens>p.maxInputTokens||usage.outputTokens>p.maxOutputTokens)fail('Recibo de conciliacion fuera de limites');
    verifiedReconciliations.add(reconciliation.callId);usedNonces.add(reconciliation.nonce);
   }
   c!.usage=e.usage;
  }else if(!['error','timeout','interruption'].includes(e.kind)||e.usage)fail('Evento desconocido');
 }
 if(calls.size!==Object.keys(s.calls).length)fail('Historial truncado o llamadas sustituidas');
 if(verifiedReconciliations.size!==(s.reconciliations??[]).length)fail('Reconciliaciones huerfanas o duplicadas');
 const missionTotals=new Map<string,number>(),agentTotals=new Map<string,number>();
 for(const[missionId,mission]of Object.entries(s.missions)){
  const g=mission.grant.payload;
  verifySigned(mission.grant,p.authorityPublicKey);
  if(g.kind!=='ai-grant'||g.missionId!==missionId||g.policyHash!==digest(p)||!Array.isArray(g.agents)||g.agents.length===0||new Set(g.agents).size!==g.agents.length||!Number.isSafeInteger(g.tokenLimit)||g.tokenLimit<1||g.tokenLimit>p.missionTokens||!Number.isSafeInteger(g.perAgentLimit)||g.perAgentLimit<1||g.perAgentLimit>p.agentTokens||!Number.isSafeInteger(g.expiresAt)||g.expiresAt<1||g.expiresAt>p.expiresAt||!/^[-a-zA-Z0-9]{1,80}$/.test(g.nonce)||usedNonces.has(g.nonce)||!s.nonces.includes(g.nonce)||!['authorized','cancelled','completed'].includes(mission.status))fail('Grant invalid or out of scope');
  usedNonces.add(g.nonce);
  for(const agentId of g.agents)identify(agentId);
 }
 let knownTokens=0,heldTokens=0;
 for(const[id,c]of calls){
  const r=s.calls[id];if(!r)throw new Error('Receipt missing from signed state');
  const m=s.missions[r.missionId];if(!m)throw new Error('Mission missing from signed state');
  if(r.id!==id||r.model!==p.model||r.requestHash!==c.requestHash||r.reservedTokens!==c.reservation||(r.attempted!==undefined&&typeof r.attempted!=='boolean')||!!r.attempted!==c.attempted||canonical(r.usage)!==canonical(c.usage)||!m.grant.payload.agents.includes(r.agentId)||!['reserved','completed','rejected','indeterminate','cancelled'].includes(r.status))fail('Receipt differs from ledger or identity is incompatible');
  if((r.status==='completed'||r.status==='rejected')&&!c.usage)fail('Terminal status requires measured receipt usage');
  if(r.output===null){if(r.outputDigest!==null||r.status==='completed')fail('Output digest/status is incompatible');}
  else if(!r.output||r.status!=='completed'||r.outputDigest!==digest(r.output)||Object.keys(r.output).sort().join(',')!=='agentId,evidenceIds,label,summary'||r.output.agentId!==r.agentId||!['urgent','routine'].includes(r.output.label)||typeof r.output.summary!=='string'||r.output.summary.length>240||!Array.isArray(r.output.evidenceIds)||r.output.evidenceIds.length!==1||typeof r.output.evidenceIds[0]!=='string')fail('Model output is incompatible with its receipt');
  if(verifiedReconciliations.has(id)&&(r.status!=='cancelled'||r.output!==null||r.outputDigest!==null))fail('Reconciled call must remain cancelled without accepted output');
  const g=m.grant.payload;if(g.missionId!==r.missionId||g.policyHash!==digest(p))fail('Mission attribution is incompatible');
  if(r.reservedTokens>p.maxInputTokens+p.maxOutputTokens||(c.usage&&(c.usage.inputTokens>p.maxInputTokens||c.usage.outputTokens>p.maxOutputTokens||c.usage.inputTokens+c.usage.outputTokens>r.reservedTokens)))fail('Receipt exceeds signed limits');
  const amount=c.usage?c.usage.inputTokens+c.usage.outputTokens:c.reservation;
  const missionAmount=(missionTotals.get(r.missionId)??0)+amount;
  const agentKey=r.missionId+':'+r.agentId,agentAmount=(agentTotals.get(agentKey)??0)+amount;
  if(missionAmount>g.tokenLimit||agentAmount>g.perAgentLimit)fail('Usage or reservation exceeds mission/agent grant');
  missionTotals.set(r.missionId,missionAmount);agentTotals.set(agentKey,agentAmount);
  if(c.usage)knownTokens+=amount;else heldTokens+=c.reservation;
 }
 if(calls.size>p.maxCalls)fail('Call count exceeds policy');
 if(knownTokens+heldTokens>p.globalTokens&&!s.suspended)fail('Budget exceeded without suspension'); return{verified:true,revision:point!.revision,events:seq,knownTokens,heldTokens,unknownCalls:[...calls.values()].filter(c=>!c.usage).length,rootFingerprint:fingerprint(root)};
}
export type ReconciliationProof=Signed<Reconciliation>;
