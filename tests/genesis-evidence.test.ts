import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Engine, canonical, digest, fingerprint, genesisPlan, type Grant } from '../src/genesis/engine.js';
import { verifyEvidence, type Evidence } from '../src/genesis/evidence.js';

test('evidencia versionada GENESIS-0001 es íntegra, completa y recalculable', () => {
  const evidence = JSON.parse(readFileSync(new URL('../../docs/evidence/GENESIS-0001.json', import.meta.url), 'utf8')) as Evidence;
  assert.equal(evidence.report.status, 'completada');
  assert.equal(verifyEvidence(evidence), true);
  assert.equal(evidence.report.outputs.length, 12);
});

test('verificador offline recalcula doce resultados y detecta evidencia alterada', () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-proof-'));
  const keys = generateKeyPairSync('ed25519');
  const publicKey = keys.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const engine = new Engine(join(folder, 'mission.sqlite'), publicKey);
  try {
    const plan = genesisPlan(); engine.create(plan);
    const payload: Grant = { kind: 'grant', id: 'offline-proof', missionId: plan.id, authority: fingerprint(publicKey), planHash: digest(plan), expiresAt: Date.now() + 60000, maxSteps: 12 };
    const grant = { payload, signature: sign(null, Buffer.from(canonical(payload)), keys.privateKey).toString('base64') };
    engine.authorize(grant);
    for (let i = 0; i < 12; i++) engine.step(plan.id);
    const proof: Evidence = { schema: 'CHX-GENESIS-1', implementation: 'sintetica-determinista', publicKey, plan, grant, report: engine.report(plan.id) };
    assert.equal(verifyEvidence(proof), true);
    const corrupt = (change: (e: Evidence) => void) => { const e = structuredClone(proof); change(e); assert.equal(verifyEvidence(e), false); };
    corrupt(e => { e.report.outputs[0]!.result['synthetic'] = false; });
    corrupt(e => { e.report.messages.pop(); });
    corrupt(e => { e.report.events.pop(); });
    corrupt(e => { e.report.events[0]!.kind = 'alterado'; });
    corrupt(e => { e.grant!.payload.maxSteps = 1; });
    corrupt(e => { e.grant = null; });
    corrupt(e => { e.plan.tasks[0]!.agentId = 'CHX-13'; });
    corrupt(e => { e.report.resultDigest = 'alterado'; });
    corrupt(e => { e.report.missionId = 'GENESIS-9999'; });
    corrupt(e => { e.report.status = 'cancelada'; });
    corrupt(e => {
      const body = { seq: e.report.events.length + 1, missionId: plan.id, kind: 'mission.cancelled', actor: 'humano-local', detail: 'falso', previous: e.report.auditRoot };
      const hash = digest(body); e.report.events.push({ ...body, hash }); e.report.auditRoot = hash; e.report.status = 'cancelada';
    });
    corrupt(e => { e.schema = 'otro' as Evidence['schema']; });
  } finally { engine.close(); rmSync(folder, { recursive: true, force: true }); }
});

test('una denegación de otra misión conserva verificabilidad de la cadena global', () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-proof-global-'));
  const keys = generateKeyPairSync('ed25519');
  const publicKey = keys.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const engine = new Engine(join(folder, 'mission.sqlite'), publicKey);
  try {
    const plan = genesisPlan(); engine.create(plan);
    const payload: Grant = { kind: 'grant', id: 'global-proof', missionId: plan.id, authority: fingerprint(publicKey), planHash: digest(plan), expiresAt: Date.now() + 60000, maxSteps: 12 };
    const grant = { payload, signature: sign(null, Buffer.from(canonical(payload)), keys.privateKey).toString('base64') };
    engine.authorize(grant); assert.throws(() => engine.step('GENESIS-9999'));
    for (let n = 0; n < 12; n++) engine.step(plan.id);
    assert.equal(verifyEvidence({ schema: 'CHX-GENESIS-1', implementation: 'sintetica-determinista', publicKey, plan, grant, report: engine.report(plan.id) }), true);
  } finally { engine.close(); rmSync(folder, { recursive: true, force: true }); }
});
