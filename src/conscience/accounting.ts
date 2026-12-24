import {digest,verifySigned,type Signed} from '../genesis/model.js';
import type {State,Usage,Receipt} from './types.js';
export type AccountingKind='reservation'|'attempt'|'receipt'|'error'|'timeout'|'interruption'|'reconciliation';
export interface AccountingEntry {seq:number;kind:AccountingKind;callId:string;missionId:string|null;agentId:string|null;requestHash:string;reservedTokens:number;usage:Usage|null;evidenceHash:string|null;reason:string;previous:string;hash:string}
export interface Accounting {schema:1|2;entries:AccountingEntry[]}
export interface UsageEvidence {kind:'usage-evidence';callId:string;requestHash:string;model:string;type:'receipt'|'not-started';usage:Usage;receiptHash:string}
export interface Reconciliation {kind:'reconcile';callId:string;evidence:Signed<UsageEvidence>;justificationHash:string;nonce:string}
export type AccountingState={accounting?:Accounting;calls:Record<string,Pick<Receipt,"requestHash"|"reservedTokens"|"attempted"|"usage"> & Partial<Pick<Receipt,"missionId"|"agentId">>>};
export function account(s:AccountingState,kind:AccountingKind,callId:string,reason:string,usage:Usage|null=null,evidenceHash:string|null=null){
 if(!s.accounting||s.accounting.entries.length>=256)throw new Error('Ledger contable ausente o completo');
 const c=s.calls[callId];if(!c)throw new Error('Reserva desconocida');
 const event={seq:s.accounting.entries.length+1,kind,callId,missionId:c.missionId??null,agentId:c.agentId??null,requestHash:c.requestHash,reservedTokens:c.reservedTokens,usage,evidenceHash,reason,previous:s.accounting.entries.at(-1)?.hash??'ROOT'};
 s.accounting.entries.push({...event,hash:digest(event)});
}
export function verifyAccounting(s:AccountingState):boolean {
 try{
  if(!s.accounting)return true; // Verificación histórica; no habilita ejecución nueva.
  if(![1,2].includes(s.accounting.schema)||s.accounting.entries.length>256)return false;
  let previous='ROOT',seq=0;const reserved=new Set<string>(),attempted=new Set<string>(),terminal=new Set<string>();
  for(const {hash,...e} of s.accounting.entries){
   const c=s.calls[e.callId];if(!c||e.seq!==++seq||e.previous!==previous||hash!==digest(e)||(s.accounting.schema===2&&(e.missionId!==(c.missionId??null)||e.agentId!==(c.agentId??null)))||e.requestHash!==c.requestHash||e.reservedTokens!==c.reservedTokens)return false;previous=hash;
   if(e.usage&&[e.usage.inputTokens,e.usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0))return false;
   if(e.kind==='reservation'){if(reserved.has(e.callId)||e.usage!==null)return false;reserved.add(e.callId);}
   else if(!reserved.has(e.callId))return false;
   else if(terminal.has(e.callId))return false;
   else if(e.kind==='attempt'){if(attempted.has(e.callId)||e.usage!==null)return false;attempted.add(e.callId);}
   else if(e.kind==='receipt'){if(terminal.has(e.callId)||!e.usage||!attempted.has(e.callId)||(s.accounting.schema===2&&e.usage.inputTokens+e.usage.outputTokens>e.reservedTokens))return false;terminal.add(e.callId);}
   else if(e.kind==='reconciliation'){if(!e.evidenceHash||!e.usage||terminal.has(e.callId)||(s.accounting.schema===2&&e.usage.inputTokens+e.usage.outputTokens>e.reservedTokens))return false;terminal.add(e.callId);}
   else if(!['error','timeout','interruption'].includes(e.kind))return false;
   else if(e.kind==='error'&&e.reason==='proven-not-started'){if(attempted.has(e.callId)||!e.usage||e.usage.inputTokens+e.usage.outputTokens!==0)return false;terminal.add(e.callId);}
   else if(e.usage!==null)return false;
  }
  for(const [id,c] of Object.entries(s.calls)){
   if(!reserved.has(id)||!!c.attempted!==attempted.has(id))return false;
   if(c.usage&&c.usage.inputTokens+c.usage.outputTokens===0&&attempted.has(id))return false;
   const last=s.accounting.entries.filter(e=>e.callId===id).at(-1);
   if(s.accounting.schema===2){if(!last||digest(c.usage)!==digest(last.usage))return false;}
   else if(c.usage&&digest(c.usage)!==digest(last?.usage))return false;
  }
  return true;
 }catch{return false;}
}
export function verifyReconciliationHistory(s:State):boolean {
 try{
  const commands=s.reconciliations??[],events=(s.accounting?.entries??[]).filter(e=>e.kind==='reconciliation');
  if(!Array.isArray(commands)||commands.length!==events.length||commands.length>256)return false;
  const seenCalls=new Set<string>(),usedNonces=new Set<string>();
  for(const mission of Object.values(s.missions)){
   const nonce=mission.grant.payload.nonce;
   if(!/^[-a-zA-Z0-9]{1,80}$/.test(nonce)||!s.nonces.includes(nonce)||usedNonces.has(nonce))return false;
   usedNonces.add(nonce);
  }
  for(const command of commands){
   verifySigned(command,s.policy.payload.authorityPublicKey);
   const c=command.payload,call=s.calls[c.callId];
   if(c.kind!=='reconcile'||!call||seenCalls.has(c.callId)||call.id!==c.callId||call.status!=='cancelled'||!call.usage||call.output!==null||call.outputDigest!==null||!/^[-a-zA-Z0-9]{1,80}$/.test(c.nonce)||!s.nonces.includes(c.nonce)||usedNonces.has(c.nonce)||!/^[a-f0-9]{64}$/.test(c.justificationHash))return false;
   verifySigned(c.evidence,s.policy.payload.authorityPublicKey);
   const e=c.evidence.payload,usage=e.usage,amount=usage.inputTokens+usage.outputTokens;
   if(e.kind!=='usage-evidence'||e.callId!==call.id||e.requestHash!==call.requestHash||e.model!==call.model||!/^[a-f0-9]{64}$/.test(e.receiptHash)||!['receipt','not-started'].includes(e.type)||[usage.inputTokens,usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0)||digest(call.usage)!==digest(usage))return false;
   const matching=events.filter(event=>event.callId===c.callId&&event.reason==='human-evidence-no-reauthorization'&&event.evidenceHash===digest([c.evidence,c.justificationHash])&&digest(event.usage)===digest(usage));
   if(matching.length!==1)return false;
   if(e.type==='not-started'){
    if(call.attempted||amount!==0||usage.inputTokens!==0||usage.outputTokens!==0)return false;
   }else if(!call.attempted||usage.inputTokens<1||usage.outputTokens<1||amount>call.reservedTokens||usage.inputTokens>s.policy.payload.maxInputTokens||usage.outputTokens>s.policy.payload.maxOutputTokens)return false;
   usedNonces.add(c.nonce);seenCalls.add(c.callId);
  }
  return true;
 }catch{return false;}
}
export function validateReconciliation(s:State,c:Reconciliation){
 const call=s.calls[c.callId];if(!call||call.usage||!['reserved','indeterminate','cancelled'].includes(call.status)||!/^[-a-zA-Z0-9]{1,80}$/.test(c.nonce)||s.nonces.includes(c.nonce)||!/^[a-f0-9]{64}$/.test(c.justificationHash))throw new Error('Conciliación no vigente');
 verifySigned(c.evidence,s.policy.payload.authorityPublicKey);const e=c.evidence.payload;
 if(e.kind!=='usage-evidence'||e.callId!==call.id||e.requestHash!==call.requestHash||e.model!==call.model||!/^[a-f0-9]{64}$/.test(e.receiptHash)||[e.usage.inputTokens,e.usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0))throw new Error('Evidencia de conciliación inválida');
 const amount=e.usage.inputTokens+e.usage.outputTokens;
 if(e.type==='not-started'){if(call.attempted||amount!==0)throw new Error('No se puede demostrar que no inició');}
 else if(e.type!=='receipt'||!call.attempted||e.usage.inputTokens<1||e.usage.outputTokens<1||amount>call.reservedTokens)throw new Error('Recibo de conciliación sin intento durable o fuera de límites');
 return call;
}
