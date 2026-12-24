import { identify } from '../core/registry.js';
import { digest, fingerprint, verifySigned } from '../genesis/model.js';
import type { Policy, Reply, Request, State, SignedAIProof } from './types.js';
import {verifyAccounting,verifyReconciliationHistory} from './accounting.js';
export function endpoint(value:string):URL {
 const u=new URL(value);
 if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!['11434','11435'].includes(u.port)||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw new Error('Solo proveedor local loopback aprobado');
 return u;
}
export function validatePolicy(p:Policy,root:string):void {
 endpoint(p.endpoint);
 if(p.kind!=='ai-policy'||p.version!==1||!p.ledgerId||!['llama-cpp','ollama'].includes(p.provider)||!p.model||p.model.length>120||fingerprint(p.authorityPublicKey)===fingerprint(root))throw new Error('Politica o autoridad invalida');
 for(const n of [p.maxInputTokens,p.maxOutputTokens,p.globalTokens,p.missionTokens,p.agentTokens,p.maxCalls,p.timeoutMs,p.expiresAt])if(!Number.isSafeInteger(n)||n<1)throw new Error('Limite invalido');
 if(p.maxInputTokens>2048||p.maxOutputTokens>256||p.maxCalls>12||p.timeoutMs>120000||p.missionTokens>p.globalTokens||p.agentTokens>p.missionTokens)throw new Error('Politica excede fase supervisada');
}
export function validateRequest(r:Request):void {
 identify(r.agentId);
 if(!/^[A-Za-z0-9-]{1,80}$/.test(r.id)||!/^CONSCIENCIA-[A-Z0-9-]{1,60}$/.test(r.missionId)||!r.evidence||!/^FIX-[A-Z0-9-]{1,40}$/.test(r.evidence.id)||typeof r.evidence.text!=='string'||Buffer.byteLength(r.evidence.text)>512)throw new Error('Entrada sintetica fuera de alcance');
}
export function parseReply(text:string,r:Request):Reply {
 if(Buffer.byteLength(text)>4096)throw new Error('Respuesta demasiado extensa');
 const o=JSON.parse(text) as Reply;
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join(',')!=='agentId,evidenceIds,label,summary'||o.agentId!==r.agentId||!['urgent','routine'].includes(o.label)||typeof o.summary!=='string'||o.summary.length>240||!Array.isArray(o.evidenceIds)||o.evidenceIds.length!==1||o.evidenceIds[0]!==r.evidence.id)throw new Error('Schema, identidad o evidencia invalida');
 return o;
}
export function seal(s:State,kind:string,detail:string):void {
 const body={seq:s.events.length+1,kind,detail,previous:s.events.at(-1)?.hash??'ROOT'};
 s.events.push({...body,hash:digest(body)}); const {events:_events,stateHash:_hash,...projection}=s;s.stateHash=digest(projection);
}
export function verifyState(s:State,root:string):boolean {
 try {
  verifySigned(s.policy,root);validatePolicy(s.policy.payload,root);
  const {events:_events,stateHash,...projection}=s;if(stateHash!==digest(projection)||new Set(s.nonces).size!==s.nonces.length)return false;
  let previous='ROOT',n=0;for(const {hash,...body} of s.events){if(body.seq!==++n||body.previous!==previous||hash!==digest(body))return false;previous=hash;}
  for(const [id,m]of Object.entries(s.missions)){verifySigned(m.grant,s.policy.payload.authorityPublicKey);if(m.grant.payload.missionId!==id||m.grant.payload.policyHash!==digest(s.policy.payload))return false;m.grant.payload.agents.forEach(identify);}
  for(const [id,c]of Object.entries(s.calls)){
   const m=s.missions[c.missionId];if(id!==c.id||!m||!m.grant.payload.agents.includes(c.agentId)||c.model!==s.policy.payload.model)return false;
   if(c.output&&(c.status!=='completed'||c.outputDigest!==digest(c.output)))return false;
   if(c.status==='completed'&&!c.output)return false;
   if(c.usage&&[c.usage.inputTokens,c.usage.outputTokens].some(n=>!Number.isSafeInteger(n)||n<0))return false;
  }
  return s.events.length>0&&verifyAccounting(s)&&verifyReconciliationHistory(s);
 }catch{return false;}
}
export function verifyAIProof(proof:SignedAIProof,root:string):boolean {try{verifySigned(proof,root);return proof.payload.schema==='CHX-AI-EVIDENCE-1'&&verifyState(proof.payload.state,root);}catch{return false;}}

