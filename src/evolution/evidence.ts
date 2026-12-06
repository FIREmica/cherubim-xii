import { readFileSync } from 'node:fs';
import { digest, verifySigned, type Signed } from '../genesis/model.js';
import { verifyMemorySnapshot, contentHash, type MemoryState } from '../memory/engine.js';
import { verifyEvolutionLedger, type Ledger, type Evaluation } from './engine.js';
import type { Benchmark } from './benchmark.js';
export interface EvolutionEvidence {schema:string;baseSha:string;fixtureHash:string;results:{id:string;before:Benchmark;after:Benchmark;evaluation:Evaluation;patchHash:string;suiteLogHash:string|null}[];state:Ledger;memory:MemoryState;mainSourceHash:string;baselineSourceHash:string;worktreeRestored:boolean;mainCandidateApplied:boolean;tokens:number;runError:string|null}
export type EvolutionProof=Signed<EvolutionEvidence>;
export function verifyEvolutionEvidence(proof:EvolutionProof,authority:string):boolean{
 try{
  verifySigned(proof,authority);const p=proof.payload;
  const fixture=JSON.parse(readFileSync('tests/fixtures/evolution-queries.json','utf8')) as {id:string;expected:string[]}[];
  if(p.schema!=='CHX-EVOLUTION-EVIDENCE-1'||p.fixtureHash!==digest(fixture)||p.results.length!==2||p.tokens!==0||p.runError!==null||!p.worktreeRestored||p.mainCandidateApplied||p.mainSourceHash!==p.baselineSourceHash||!verifyEvolutionLedger(p.state,authority)||!verifyMemorySnapshot(p.memory,authority)||p.state.mandate.payload.baseSha!==p.baseSha||p.state.mandate.payload.maxTokens!==0||p.state.attempts!==2)return false;
  for(const result of p.results){
   const c=p.state.candidates[result.id];if(!c?.evaluation||c.incorporation||!c.learning||result.patchHash!==c.proposal.payload.patchHash||digest(c.evaluation.payload)!==digest(result.evaluation)||!result.evaluation.restored||!result.evaluation.worktreeClean)return false;
   for(const b of [result.before,result.after]){
    if(b.fixtureHash!==p.fixtureHash||b.metrics.tokens!==0||b.metrics.total!==fixture.length||b.cases.length!==fixture.length||b.metrics.correct!==b.cases.filter(c=>c.pass).length||b.metrics.errors!==0||!Number.isFinite(b.metrics.latencyMs)||b.metrics.latencyMs<0)return false;
    const ids=new Set<string>();for(const r of b.cases){const f=fixture.find(f=>f.id===r.id);if(!f||ids.has(r.id)||digest([...f.expected].sort())!==digest(r.expected)||r.pass!==(digest(r.actual)===digest(r.expected)))return false;ids.add(r.id);}
   }
   const e=result.evaluation;if(digest(e.before)!==digest(result.before.metrics)||digest(e.after)!==digest(result.after.metrics))return false;
   const regressions=result.before.cases.filter(c=>c.pass&&!result.after.cases.find(r=>r.id===c.id)?.pass).map(c=>c.id);if(digest(regressions)!==digest(e.regressions))return false;
   const l=c.learning.payload,r=p.memory.records.find(r=>r.id===l.memoryRef.id&&r.version===l.memoryRef.version);
   if(l.evaluationHash!==digest(c.evaluation)||!r||r.status!=='valid'||r.confidence!=='verified'||contentHash(r)!==l.memoryRef.contentHash||r.source.digest!==l.evaluationHash)return false;
   if(result.id==='alias-normalizer'){if(c.status!=='recommended'||e.before.correct!==9||e.after.correct!==12||e.regressions.length||!e.suitePassed||!result.suiteLogHash||l.conclusion!=='query-alias-recommended')return false;}
   else if(result.id==='fixture-regression'){if(c.status!=='rejected'||e.after.correct!==8||digest(e.files)!==digest(['tests/fixtures/evolution-regression.json'])||digest(e.regressions)!==digest(['Q-EN-01'])||l.conclusion!=='regression-rejected')return false;}
   else return false;
  }
  return true;
 }catch{return false;}
}
