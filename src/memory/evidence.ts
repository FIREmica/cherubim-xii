import { digest, verifySigned, type Signed } from '../genesis/model.js';
import { verifyAIProof } from '../conscience/rules.js';
import type { SignedAIProof } from '../conscience/types.js';
import { verifyMemorySnapshot, type MemoryState } from './engine.js';
import { FIXTURES, route } from './efficiency.js';
export interface Row {fixtureId:string;mode:'A'|'B'|'C';agents:string[];calls:string[];label:string|null;correct:boolean;errors:number;tokens:number|null;latencyMs:number;nodeRssBytes:number;serverRssBytes:number;serverLifetimePeakBytes:number}
export interface Evaluation {schema:string;fixtureHash:string;fixtures:typeof FIXTURES;rows:Row[];preflight:{id:string;tokens:number}[];knownTokens:number;heldTokens:number;ceiling:number;aiProof:SignedAIProof;memory:MemoryState;authorityPublicKey:string;serverStopped:boolean;runError:string|null}
export type EvaluationProof=Signed<Evaluation>;
export function verifyExperiment(proof:EvaluationProof,root:string):boolean{
 try{
  verifySigned(proof,root);const p=proof.payload;
  if(p.schema!=='CHX-MEMORY-EVAL-1'||p.fixtureHash!==digest(FIXTURES)||digest(p.fixtures)!==digest(FIXTURES)||p.ceiling!==5000||p.rows.length!==9||!p.serverStopped||p.runError!==null||!verifyAIProof(p.aiProof,root)||!verifyMemorySnapshot(p.memory,p.authorityPublicKey))return false;
  if(p.aiProof.payload.state.policy.payload.globalTokens!==5000||p.aiProof.payload.state.policy.payload.authorityPublicKey!==p.authorityPublicKey)return false;
  const receipts=Object.values(p.aiProof.payload.state.calls);
  const known=receipts.reduce((n,c)=>n+(c.usage?c.usage.inputTokens+c.usage.outputTokens:0),0),held=receipts.reduce((n,c)=>n+(c.usage?0:c.reservedTokens),0);
  if(known!==p.knownTokens||held!==p.heldTokens||known+held>5000||receipts.some(c=>c.status!=='completed'))return false;
  const used=new Set<string>(),rows=new Set<string>();
  for(const r of p.rows){
   const f=FIXTURES.find(f=>f.id===r.fixtureId);if(!f||!['A','B','C'].includes(r.mode)||rows.has(r.fixtureId+r.mode))return false;rows.add(r.fixtureId+r.mode);
   if(digest(r.agents)!==digest(route(f.fact,r.mode==='A'?'normal':r.mode==='B'?'single-experiment':'selective-experiment',true))||r.calls.length!==r.agents.length)return false;
   let tokens=0;for(const [i,id]of r.calls.entries()){
    const c=receipts.find(c=>c.id===id),t=p.preflight.find(t=>t.id===id);
    if(!c?.usage||!t||used.has(id)||c.agentId!==r.agents[i]||c.output?.evidenceIds[0]!==f.id||t.tokens<1||t.tokens>512||c.usage.inputTokens>512||c.usage.outputTokens>96)return false;
    used.add(id);tokens+=c.usage.inputTokens+c.usage.outputTokens;
   }
   const last=receipts.find(c=>c.id===r.calls.at(-1));const expectedLabel=last?.output?.label??f.expected;
   if(r.tokens!==tokens||r.label!==expectedLabel||r.correct!==(r.label===f.expected)||r.errors!==0||!Number.isFinite(r.latencyMs)||r.latencyMs<0||r.nodeRssBytes<=0||r.serverRssBytes<=0||r.serverLifetimePeakBytes<r.serverRssBytes)return false;
  }
  return used.size===receipts.length;
 }catch{return false;}
}
