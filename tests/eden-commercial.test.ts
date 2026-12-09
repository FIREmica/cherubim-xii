import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EDEN_AREAS,EDEN_SEGMENTS,EDEN_PLANS,DEVELOPER_LANGUAGES} from '../src/eden/catalog.js';
test('EDEN imports seven areas, four segments and verified local capability states',()=>{
 assert.equal(EDEN_AREAS.length,7);assert.equal(new Set(EDEN_AREAS.map(a=>a.slug)).size,7);assert.equal(EDEN_SEGMENTS.length,4);
 for(const area of EDEN_AREAS){assert.ok(area.guardians.length);for(const id of area.guardians)assert.match(id,/^CHX-(0[1-9]|1[0-2])$/);assert.ok(area.capabilities.every(c=>['operativo-local','parcial-local','pendiente-motor'].includes(c.status)));}
 const developer=EDEN_AREAS.find(a=>a.slug==='developer')!;assert.ok(developer.capabilities.some(c=>c.status==='operativo-local'));
});
test('EDEN plan fallback keeps source limits and disables billing until pricing exists',()=>{
 assert.equal(EDEN_PLANS.length,4);assert.ok(EDEN_PLANS.every(p=>p.billingEnabled===false&&!('price' in p)));
 assert.deepEqual(EDEN_PLANS.map(p=>[p.code,p.limits.organizations,p.limits.missionsPerMonth,p.limits.mandateSlots,p.limits.declaredBudgetUsd]),[
  ['free',1,5,3,0],['professional',3,30,12,2000],['business',5,100,12,8000],['enterprise',999,9999,12,100000]
 ]);
 assert.equal(DEVELOPER_LANGUAGES.length,12);
});
