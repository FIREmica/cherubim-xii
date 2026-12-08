import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../src/council/benchmark.js';
import {controlledObservation,evaluateCycle} from '../src/council/model.js';
test('comparación fija mantiene entradas, rechazos y abstenciones sin declarar superioridad',()=>{
 const now=Date.now();const cases=(['insufficient','healthy','veto','costly'] as const).map(scenario=>({scenario,cycle:evaluateCycle('ALBEDRIO-BENCH-'+scenario.toUpperCase(),[controlledObservation(scenario,now)],now,'council',[])}));
 const result=compare(cases);assert.equal(result.superiorityDemonstrated,false);assert.equal(result.rows.length,8);
 assert.ok(result.rows.every(r=>r.falsePositives===0&&r.modelCalls===0));
 for(const scenario of ['veto','costly'])assert.ok(result.rows.filter(r=>r.scenario===scenario).every(r=>r.correctRejections===1));
 for(const scenario of ['healthy','insufficient'])assert.ok(result.rows.filter(r=>r.scenario===scenario).every(r=>r.correctAbstentions===1));
 assert.ok(result.rows.filter(r=>r.strategy==='conventional').every(r=>r.coordinationUnits===1));
});
