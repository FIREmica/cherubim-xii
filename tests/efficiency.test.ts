import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route, deterministicAnswer, FIXTURES } from '../src/memory/efficiency.js';
test('código convencional resuelve sin llamadas y solo experimento permite comparación IA',()=>{
 for(const f of FIXTURES){assert.equal(deterministicAnswer(f.fact),f.expected);assert.deepEqual(route(f.fact,'normal',false),[]);}
 assert.throws(()=>route(FIXTURES[0]!.fact,'single-experiment',false));
 assert.deepEqual(route(FIXTURES[0]!.fact,'single-experiment',true),['CHX-11']);
 assert.deepEqual(route(FIXTURES[0]!.fact,'selective-experiment',true),['CHX-08','CHX-03']);
 assert.deepEqual(route(FIXTURES[1]!.fact,'selective-experiment',true),[]);
});
