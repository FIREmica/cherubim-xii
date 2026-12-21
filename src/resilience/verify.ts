// Verificador de lectura: sin motor, drivers SQL, vault, proveedor ni ejecución.
import {canonical,digest,fingerprint,verifySigned,type Signed} from '../genesis/model.js';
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
 verifySigned(s.policy,root);if(fingerprint(p.authorityPublicKey)===fingerprint(root))fail('Autoridades no separadas');
 const{events:_events,stateHash,...projection}=s;if(stateHash!==digest(projection)||new Set(s.nonces).size!==s.nonces.length)fail('Estado alterado');
 let previous='ROOT',seq=0;for(const{hash,...e}of s.events){if(e.seq!==++seq||e.previous!==previous||hash!==digest(e))fail('Auditoría alterada');previous=hash;}
 const ledger=s.accounting;if(!ledger||ledger.schema!==2||ledger.entries.length>256)fail('Ledger CHX-016 con atribución obligatoria');
 const calls=new Map<string,{reservation:number;requestHash:string;attempted:boolean;usage:State['calls'][string]['usage']}>();previous='ROOT';seq=0;
 for(const{hash,...e}of ledger!.entries){
  const linked=s.calls[e.callId];if(e.seq!==++seq||e.previous!==previous||hash!==digest(e)||!linked||e.missionId!==linked.missionId||e.agentId!==linked.agentId)fail('Historial alterado, reordenado, duplicado o atribución incompatible');previous=hash;
  if(e.kind==='reservation'){if(calls.has(e.callId)||!Number.isSafeInteger(e.reservedTokens)||e.reservedTokens<1||e.usage)fail('Reserva duplicada o inválida');calls.set(e.callId,{reservation:e.reservedTokens,requestHash:e.requestHash,attempted:false,usage:null});continue;}
  const c=calls.get(e.callId);if(!c||c.requestHash!==e.requestHash||c.reservation!==e.reservedTokens||c.usage)fail('Transición sin reserva o posterior al recibo');
  if(e.kind==='attempt'){if(c!.attempted||e.usage)fail('Intento repetido');c!.attempted=true;}
  else if(e.kind==='receipt'||e.kind==='reconciliation'||(e.kind==='error'&&e.reason==='proven-not-started')){
   if(!e.usage||[e.usage.inputTokens,e.usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0))fail('Contadores inválidos');
   if(e.kind==='receipt'&&!c!.attempted)fail('Recibo sin intento');
   if(c!.attempted&&e.usage!.inputTokens+e.usage!.outputTokens===0)fail('Consumo desconocido convertido en cero');
   if(e.kind==='reconciliation'){
    const command=s.reconciliations?.find(r=>r.payload.callId===e.callId&&digest([r.payload.evidence,r.payload.justificationHash])===e.evidenceHash);if(!command)fail('Conciliación sin evidencia');
    verifySigned(command!,p.authorityPublicKey);verifySigned(command!.payload.evidence,p.authorityPublicKey);
    const evidence=command!.payload.evidence.payload;if(evidence.callId!==e.callId||evidence.requestHash!==c!.requestHash||canonical(evidence.usage)!==canonical(e.usage)||!/^[a-f0-9]{64}$/.test(command!.payload.justificationHash)||!/^[a-f0-9]{64}$/.test(evidence.receiptHash))fail('Evidencia de conciliación incompatible');
   }
   c!.usage=e.usage;
  }else if(!['error','timeout','interruption'].includes(e.kind)||e.usage)fail('Evento desconocido');
 }
 if(calls.size!==Object.keys(s.calls).length)fail('Historial truncado o llamadas sustituidas');
 let knownTokens=0,heldTokens=0;
 for(const[id,c]of calls){const r=s.calls[id],m=r?s.missions[r.missionId]:undefined;if(!r||!m||r.requestHash!==c.requestHash||r.reservedTokens!==c.reservation||!!r.attempted!==c.attempted||canonical(r.usage)!==canonical(c.usage))fail('Recibo distinto del ledger');verifySigned(m!.grant,p.authorityPublicKey);if(!m!.grant.payload.agents.includes(r!.agentId)||m!.grant.payload.policyHash!==digest(p))fail('Identidad o concesión incompatible');if(c.usage)knownTokens+=c.usage.inputTokens+c.usage.outputTokens;else heldTokens+=c.reservation;}
 if(knownTokens+heldTokens>p.globalTokens&&!s.suspended)fail('Presupuesto excedido sin suspensión');
 return{verified:true,revision:point!.revision,events:seq,knownTokens,heldTokens,unknownCalls:[...calls.values()].filter(c=>!c.usage).length,rootFingerprint:fingerprint(root)};
}
export type ReconciliationProof=Signed<Reconciliation>;
