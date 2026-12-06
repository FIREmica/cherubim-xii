import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runBenchmark, detectDeficiencies } from '../src/evolution/benchmark.js';
test('benchmark congela oráculo y verifica inglés, permisos, negativos y regresión solo de fixture',async t=>{
 let networkCalls=0;t.mock.method(globalThis,'fetch',async()=>{networkCalls++;throw new Error('Red prohibida en benchmark determinista');});
 const baseline=await runBenchmark([]);assert.equal(baseline.metrics.total,12);assert.equal(baseline.metrics.errors,0);
 assert.ok(baseline.cases.filter(c=>!c.id.startsWith('Q-ES')).every(c=>c.pass));
 const deficiency=detectDeficiencies(baseline);assert.ok(deficiency.every(d=>d.code==='query-alias-miss'));
 const regressed=await runBenchmark(['Q-EN-01']);assert.ok(regressed.metrics.correct<baseline.metrics.correct);assert.equal(regressed.cases.find(c=>c.id==='Q-EN-01')?.pass,false);
 assert.deepEqual(regressed.cases.filter(c=>c.id.startsWith('Q-ACL')).map(c=>c.actual),[[],[]]);
 assert.equal(networkCalls,0);
});
