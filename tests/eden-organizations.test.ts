import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KeyVault } from '../src/custody/vault.js';
import { digest, fingerprint } from '../src/genesis/model.js';
import { IntegrityStore } from '../src/persistence/integrity.js';
import { SQLiteStore } from '../src/persistence/store.js';
import { EdenOrganizations } from '../src/eden/organizations.js';

const passphrase = 'synthetic-eden-organization-test-passphrase';
async function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'chx-eden-org-'));
  const root = KeyVault.create(join(directory, 'root.pem'), passphrase);
  const human = KeyVault.create(join(directory, 'human.pem'), passphrase);
  const base = new SQLiteStore(join(directory, 'store.sqlite'));
  const store = new IntegrityStore(base, join(directory, 'integrity'), fingerprint(root.publicKey));
  const service = new EdenOrganizations(store, root.publicKey, human.publicKey);
  return { directory, root, human, base, store, service, humanSign: human.signed.bind(human), rootSign: root.signed.bind(root), cleanup: async () => { await store.close(); rmSync(directory, { recursive: true, force: true }); } };
}
const input = (name = 'Organización de prueba') => ({ name, sector: 'Tecnología', brief: 'Organización de prueba para validar persistencia y autoridad.', plan: 'professional', monthlyBudget: 500 });

test('EDEN persists a signed draft with all twelve canonical overlays and isolated departments', async () => {
  const f = await fixture();
  try {
    const record = await f.service.create({ ...input(), tools: ['Git read-only'], resources: ['Local workspace'], commercialGoals: ['Deliver reviewed software'], successMetrics: ['Reproducible tests'], risks: ['Unreviewed dependency'] }, f.humanSign, f.rootSign);
    assert.match(record.id, /^ORG-[A-F0-9-]{36}$/);
    assert.equal(record.status, 'draft');
    assert.equal(record.revision, 1);
    assert.equal(record.mandates.length, 12);
    assert.equal(record.departments.length, 4);
    assert.equal(new Set(record.departments.flatMap(d => d.guardians)).size, 12);
    assert.ok(record.mandates.every(m => m.executionAuthority === false && m.authority === 'inherited-only' && m.tools.length === 0));
    assert.deepEqual(record.tools, ['Git read-only']); assert.deepEqual(record.resources, ['Local workspace']); assert.deepEqual(record.commercialGoals, ['Deliver reviewed software']);
    const view = await f.service.view();
    assert.equal(view.organizations.length, 1);
    assert.equal(view.events.length, 1);
    assert.equal(view.events[0]?.kind, 'created');
    assert.equal(view.organizations[0]?.proposalSource, 'local-deterministic-template');
  } finally { await f.cleanup(); }
});

test('EDEN requires signed human approval, supports pause/resume and preserves revision conflicts', async () => {
  const f = await fixture();
  try {
    const draft = await f.service.create(input(), f.humanSign, f.rootSign);
    await assert.rejects(f.service.pause(draft.id, draft.revision, f.humanSign, f.rootSign));
    const active = await f.service.approve(draft.id, draft.revision, f.humanSign, f.rootSign);
    assert.equal(active.status, 'active');
    assert.equal(active.approvedAt !== null, true);
    await assert.rejects(f.service.approve(draft.id, draft.revision, f.humanSign, f.rootSign));
    const paused = await f.service.pause(active.id, active.revision, f.humanSign, f.rootSign);
    assert.equal(paused.status, 'paused');
    await assert.rejects(f.service.proposeMission(paused.id, paused.revision, { title: 'Tarea', guardianId: 'CHX-01' }, f.humanSign, f.rootSign));
    const resumed = await f.service.resume(paused.id, paused.revision, f.humanSign, f.rootSign);
    assert.equal(resumed.status, 'active');
    assert.equal(resumed.revision, 4);
    await assert.rejects(f.service.pause(resumed.id, active.revision, f.humanSign, f.rootSign));
    assert.deepEqual((await f.service.view()).events.map(e => e.kind), ['created', 'approved', 'paused', 'resumed']);
  } finally { await f.cleanup(); }
});

test('EDEN mission approval is commercial only and never issues an engine grant or reserves tokens', async () => {
  const f = await fixture();
  try {
    const draft = await f.service.create(input(), f.humanSign, f.rootSign);
    const active = await f.service.approve(draft.id, draft.revision, f.humanSign, f.rootSign);
    const proposed = await f.service.proposeMission(active.id, active.revision, {
      title: 'Auditar el catálogo', objective: 'Revisar el catálogo local.', area: 'developer',
      guardianId: 'CHX-04', priority: 'alta', successCriteria: 'Informe reproducible.', budgetTokens: 1200,
    }, f.humanSign, f.rootSign);
    const mission = proposed.missions[0]!;
    assert.equal(mission.status, 'proposed');
    assert.equal(mission.grantStatus, 'not-issued');
    assert.equal(mission.grantId, null);
    assert.equal(mission.reservedTokens, 0);
    const approved = await f.service.approveMission(proposed.id, proposed.revision, mission.id, f.humanSign, f.rootSign);
    const finalMission = approved.missions[0]!;
    assert.equal(finalMission.status, 'approved-for-engine-review');
    assert.equal(finalMission.grantStatus, 'not-issued');
    assert.equal(finalMission.grantId, null);
    assert.equal(finalMission.engineExecutionId, null);
    assert.equal(finalMission.reservedTokens, 0);
    assert.deepEqual((await f.service.view()).events.map(e => e.kind), ['created', 'approved', 'mission-proposed', 'mission-approved']);
  } finally { await f.cleanup(); }
});

test('EDEN binds a prepared technical execution to an approved mission in its signed audit chain', async () => {
  const f = await fixture();
  try {
    const draft = await f.service.create(input(), f.humanSign, f.rootSign);
    const active = await f.service.approve(draft.id, draft.revision, f.humanSign, f.rootSign);
    const proposed = await f.service.proposeMission(active.id, active.revision, { title: 'Revisar documentos', objective: 'Analizar documentos autorizados y registrar conocimiento organizacional.', area: 'developer', guardianId: 'CHX-08' }, f.humanSign, f.rootSign);
    const approved = await f.service.approveMission(proposed.id, proposed.revision, proposed.missions[0]!.id, f.humanSign, f.rootSign);
    const queueId = 'console-operation-123e4567-e89b-42d3-a456-426614174000';
    const prepared = await f.service.bindEngineExecution(approved.id, approved.revision, approved.missions[0]!.id, 'CHX008-EDEN-' + 'A'.repeat(32), 'b'.repeat(64), queueId, f.humanSign, f.rootSign);
    const mission = prepared.missions[0]!;
    assert.equal(mission.engineStatus, 'prepared');
    assert.equal(mission.engineExecutionId, 'CHX008-EDEN-' + 'A'.repeat(32));
    assert.equal(mission.engineSpecHash, 'b'.repeat(64));
    assert.equal(mission.engineQueueId, queueId);
    assert.equal(mission.grantStatus, 'not-issued');
    assert.equal(mission.reservedTokens, 0);
    assert.deepEqual((await f.service.view()).events.map(e => e.kind), ['created', 'approved', 'mission-proposed', 'mission-approved', 'mission-engine-prepared']);
    await assert.rejects(f.service.bindEngineExecution(prepared.id, prepared.revision, mission.id, 'CHX008-EDEN-' + 'C'.repeat(32), digest('different-spec'), queueId, f.humanSign, f.rootSign));
  } finally { await f.cleanup(); }
});

test('EDEN validates plan budgets, canonical guardians, bounded inputs and duplicate names', async () => {
  const f = await fixture();
  try {
    await assert.rejects(f.service.create({ ...input('Gratis'), plan: 'free', monthlyBudget: 1 }, f.humanSign, f.rootSign));
    await assert.rejects(f.service.create({ ...input('Breve'), brief: 'corto' }, f.humanSign, f.rootSign));
    const draft = await f.service.create(input(), f.humanSign, f.rootSign);
    await assert.rejects(f.service.create(input(), f.humanSign, f.rootSign));
    const active = await f.service.approve(draft.id, draft.revision, f.humanSign, f.rootSign);
    assert.throws(() => f.service.proposeMission(active.id, active.revision, { title: 'Inválida', guardianId: 'ADMIN', area: 'developer' }, f.humanSign, f.rootSign));
    assert.throws(() => f.service.proposeMission(active.id, active.revision, { title: 'Inválida', guardianId: 'CHX-01', area: 'unknown' }, f.humanSign, f.rootSign));
  } finally { await f.cleanup(); }
});

test('EDEN serializes concurrent creates and refuses a database change outside the integrity boundary', async () => {
  const f = await fixture();
  try {
    const results = await Promise.allSettled([
      f.service.create(input('Única'), f.humanSign, f.rootSign),
      f.service.create(input('Única'), f.humanSign, f.rootSign),
    ]);
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
    assert.equal(results.filter(r => r.status === 'rejected').length, 1);
    const row = await f.store.read('eden-organizations');
    assert.ok(row);
    await f.base.transact('eden-organizations', current => ({ state: { ...(current!.state as object), signature: 'tampered' }, result: undefined }));
    await assert.rejects(f.service.view());
  } finally { await f.cleanup(); }
});


test('EDEN enforces plan mandate slots without changing the twelve canonical global identities', async () => {
  const f = await fixture();
  try {
    const free = await f.service.create({ ...input('Organización Free'), plan: 'free', monthlyBudget: 0 }, f.humanSign, f.rootSign);
    assert.equal(free.mandates.length, 3);
    assert.deepEqual(free.mandates.map(m => m.guardianId), ['CHX-03', 'CHX-07', 'CHX-11']);
    assert.equal(free.departments.length, 3);
    const active = await f.service.approve(free.id, free.revision, f.humanSign, f.rootSign);
    await assert.rejects(f.service.proposeMission(active.id, active.revision, { title: 'Fuera de cupo', guardianId: 'CHX-04', area: 'general' }, f.humanSign, f.rootSign));
    const proposed = await f.service.proposeMission(active.id, active.revision, { title: 'Dentro de cupo', guardianId: 'CHX-03', area: 'general' }, f.humanSign, f.rootSign);
    assert.equal(proposed.missions.length, 1);
    assert.equal(proposed.missions[0]?.grantStatus, 'not-issued');
  } finally { await f.cleanup(); }
});
