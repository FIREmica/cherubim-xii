import { test } from 'node:test';
import assert from 'node:assert/strict';
import { edenMemoryStoreId, validEdenMissionBinding } from '../src/eden/memory.js';
import { makeCollectiveSpec, validateSpec } from '../src/operation/tasks.js';
import { planObjective } from '../src/collective/planner.js';

test('EDEN memory stores are deterministic and isolated by organization', () => {
  const first = 'ORG-' + 'A'.repeat(36);
  const second = 'ORG-' + 'B'.repeat(36);
  assert.match(edenMemoryStoreId(first), /^eden-memory-[a-f0-9]{32}$/);
  assert.equal(edenMemoryStoreId(first), edenMemoryStoreId(first));
  assert.notEqual(edenMemoryStoreId(first), edenMemoryStoreId(second));
  assert.throws(() => edenMemoryStoreId('ORG-invalid'));
});

test('EDEN mission specs bind the canonical organization, mission and responsible guardian', () => {
  const executionId = 'CHX008-EDEN-' + 'A'.repeat(32);
  const plan = planObjective('Analizar documentos autorizados y registrar conocimiento organizacional.', executionId);
  assert.equal(plan.executable, true);
  const binding = { organizationId: 'ORG-' + 'B'.repeat(36), missionId: 'EDEN-MISSION-' + 'C'.repeat(36), guardianId: 'CHX-08' };
  assert.equal(validEdenMissionBinding(binding), true);
  const spec = makeCollectiveSpec(plan, undefined, binding);
  assert.equal(validateSpec(spec), true);
  assert.deepEqual(spec.eden, binding);
  assert.equal(validateSpec({ ...spec, eden: { ...binding, organizationId: 'ORG-invalid' } }), false);
  assert.throws(() => makeCollectiveSpec(plan, undefined, { ...binding, guardianId: 'ADMIN' }));
});
