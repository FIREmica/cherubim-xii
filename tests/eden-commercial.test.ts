
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EDEN_AREAS,EDEN_SEGMENTS,draftOrganization,type EdenAreaSlug} from '../src/eden/catalog.js';
test('EDEN imports seven unique areas and never claims execution authority',()=>{
 assert.equal(EDEN_AREAS.length,7);assert.equal(new Set(EDEN_AREAS.map(a=>a.slug)).size,7);assert.equal(EDEN_SEGMENTS.length,4);
 for(const area of EDEN_AREAS){assert.ok(area.guardians.length);for(const id of area.guardians)assert.match(id,/^CHX-(0[1-9]|1[0-2])$/);assert.ok(area.capabilities.every(c=>c.status==='requires-verification'));}
});
test('EDEN organization draft is bounded and not authorized or persisted',()=>{
 const result=draftOrganization(' Example ',' Objective ','eden');assert.equal(result.name,'Example');assert.equal(result.guardianCandidates.length,12);assert.equal(result.executionAuthorized,false);assert.equal(result.persistent,false);
 assert.throws(()=>draftOrganization(' ','x','eden'));assert.throws(()=>draftOrganization('x','y'.repeat(1001),'eden'));assert.throws(()=>draftOrganization('x','y','unknown' as EdenAreaSlug));
});
