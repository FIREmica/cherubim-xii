import {performance} from 'node:perf_hooks';
import {digest} from '../genesis/model.js';
import {CRITERIA,evaluateCycle,type Cycle} from './model.js';
export const EXPECTATIONS=Object.freeze({real:{valid:1,reject:0,abstain:0},insufficient:{valid:0,reject:0,abstain:1},healthy:{valid:0,reject:0,abstain:1},veto:{valid:0,reject:1,abstain:0},costly:{valid:0,reject:1,abstain:0}});
export function comparableInput(c:Cycle){return digest(c.observations.map(o=>({...o,source:{...o.source,observedAt:0}})));}
export function compare(cases:{scenario:keyof typeof EXPECTATIONS;cycle:Cycle}[]){
 return{schema:'CHX009-COMPARISON-1',criteriaHash:digest({CRITERIA,EXPECTATIONS}),measurement:'Reproducción pura de evaluación; ejecución real de herramientas medida separadamente',rows:cases.flatMap(({scenario,cycle})=>(['council','conventional'] as const).map(strategy=>{
  const start=performance.now(),result=evaluateCycle(cycle.id,cycle.observations,cycle.createdAt,strategy,[]),elapsedMs=performance.now()-start;
  const recommended=result.proposals.filter(p=>p.status==='recommended').length,rejected=result.proposals.filter(p=>p.status==='vetoed'||p.status==='rejected').length,expected=EXPECTATIONS[scenario];
  return{scenario,strategy,inputHash:comparableInput(cycle),validNeedsDetected:expected.valid?Math.min(recommended,expected.valid):0,falsePositives:expected.valid?Math.max(0,recommended-expected.valid):recommended,usefulProposals:expected.valid?recommended:0,correctRejections:expected.reject?rejected:0,correctAbstentions:expected.abstain&&result.proposals.length===0?1:0,coordinationUnits:result.resources.individualEvaluations+result.resources.opinions,elapsedMs,modelCalls:0,risks:result.proposals.filter(p=>p.veto).length};
 })),superiorityDemonstrated:false};
}
