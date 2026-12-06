import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SQLiteStore } from '../src/persistence/store.js';
import { canonical, digest, fingerprint } from '../src/genesis/model.js';
import { Custody, custodyPlan, type Certificate, type MissionGrant, type SignedCheckpoint } from '../src/custody/engine.js';
import { verifyCheckpoint } from '../src/custody/verify.js';

export function signer() {
  const keys = generateKeyPairSync('ed25519');
  const pem = keys.publicKey.export({ type: 'spki', format: 'pem' }).toString();
  return { pem, id: fingerprint(pem), privateKey: keys.privateKey, signed: <T>(payload: T) => ({ payload, signature: sign(null, Buffer.from(canonical(payload)), keys.privateKey).toString('base64') }) };
}
export async function fixture() {
  const root = signer(); const human = signer();
  const folder = mkdtempSync(join(tmpdir(), 'chx-custody-'));
  const store = new SQLiteStore(join(folder, 'ledger.sqlite'));
  const engine = new Custody(store, 'ledger', root.pem);
  const cert: Certificate = { kind: 'human-key', id: human.id, role: 'human-supervisor', publicKey: human.pem, epoch: 1, notBefore: Date.now() - 1000, notAfter: Date.now() + 3600000, globalUnits: 256 };
  await engine.initialize(root.signed(cert));
  const plan = custodyPlan('CUSTODIA-0001-OK');
  const grant = (id = plan.id, key = human, epoch = 1, maxUnits = 12) => key.signed<MissionGrant>({ kind: 'mission-grant', id: 'grant-' + id, missionId: id, planHash: digest({ ...plan, id }), keyId: key.id, epoch, issuedAt: Date.now(), expiresAt: Date.now() + 60000, maxUnits, agentUnits: 1, nonce: 'nonce-' + id });
  const authorize = async () => { await engine.create(plan); await engine.authorize(grant()); };
  const cleanup = async () => { await store.close(); rmSync(folder, { recursive: true, force: true }); };
  return { engine, store, root, human, cert, plan, grant, authorize, cleanup, folder };
}
test('CUSTODIA: doce agentes, firma raíz, checkpoint independiente y restauración', async () => {
  const f = await fixture();
  try {
    await f.authorize();
    for (let n = 0; n < 12; n++) await f.engine.step(f.plan.id);
    const report = await f.engine.report(f.plan.id);
    assert.equal(report.status, 'completada'); assert.equal(report.outputs.length, 12);
    const checkpoint = await f.engine.checkpoint(f.root.signed);
    assert.equal(verifyCheckpoint(checkpoint, f.root.pem), true);
    const altered: SignedCheckpoint = structuredClone(checkpoint);
    altered.payload.ledger.events[0]!.kind = 'falso';
    assert.equal(verifyCheckpoint(altered, f.root.pem), false);
    const restoreStore = new SQLiteStore(join(f.folder, 'restore.sqlite'));
    try {
      const restored = new Custody(restoreStore, 'restored', f.root.pem);
      await restored.restore(checkpoint, checkpoint.payload.revision);
      assert.equal((await restored.report(f.plan.id)).resultDigest, report.resultDigest);
      await assert.rejects(restored.restore(checkpoint, checkpoint.payload.revision));
      await assert.rejects(new Custody(restoreStore, 'rollback', f.root.pem).restore(checkpoint, checkpoint.payload.revision + 1));
    } finally { await restoreStore.close(); }
  } finally { await f.cleanup(); }
});
test('firma inválida, replay, alcance y revocación durante ejecución', async () => {
  const f = await fixture();
  try {
    await f.engine.create(f.plan);
    await assert.rejects(f.engine.step(f.plan.id));
    await assert.rejects(f.engine.authorize({ ...f.grant(), signature: 'falsa' }));
    await f.engine.authorize(f.grant());
    await assert.rejects(f.engine.authorize(f.grant()));
    await f.engine.step(f.plan.id);
    const command = f.human.signed({ kind: 'revoke-mission' as const, missionId: f.plan.id, keyId: f.human.id, nonce: 'revoke-1' });
    await f.engine.control(command); await assert.rejects(f.engine.control(command));
    await assert.rejects(f.engine.step(f.plan.id));
    assert.equal((await f.engine.report(f.plan.id)).outputs.length, 1);
  } finally { await f.cleanup(); }
});
test('rotación y revocación de claves rechazan autoridad antigua sin autoautorización', async () => {
  const f = await fixture();
  try {
    await f.authorize(); await f.engine.step(f.plan.id);
    const next = signer(); const nextCert = { ...f.cert, publicKey: next.pem, id: next.id, epoch: 2 };
    const rotation = f.root.signed({ kind: 'rotate' as const, nonce: 'rotate-1', certificate: f.root.signed(nextCert) });
    await f.engine.rotate(rotation); await assert.rejects(f.engine.rotate(rotation));
    assert.equal((await f.engine.step(f.plan.id)).status, 'cancelada');
    const plan = custodyPlan('CUSTODIA-0001-ROTATED'); await f.engine.create(plan);
    await f.engine.authorize(f.grant(plan.id, next, 2));
    await f.engine.step(plan.id);
    await f.engine.revokeKey(f.root.signed({ kind: 'revoke-key' as const, keyId: next.id, nonce: 'key-revoke' }));
    assert.equal((await f.engine.step(plan.id)).status, 'cancelada');
    await assert.rejects(f.engine.rotate(f.human.signed({ ...rotation.payload, nonce: 'agent-cannot-rotate' })));
  } finally { await f.cleanup(); }
});
test('presupuestos cancelan, selección mínima y métricas no inventan tokens', async () => {
  const f = await fixture();
  try {
    await f.engine.create(f.plan); await f.engine.authorize(f.grant(f.plan.id, f.human, 1, 2));
    await f.engine.step(f.plan.id); await f.engine.step(f.plan.id); await f.engine.step(f.plan.id);
    assert.equal((await f.engine.report(f.plan.id)).status, 'cancelada');
    const small = custodyPlan('CUSTODIA-0001-MINIMAL', 'identity');
    assert.equal(small.tasks.length, 1);
    await f.engine.create(small);
    const grant = f.grant(small.id); grant.payload.planHash = digest(small);
    await f.engine.authorize(f.human.signed(grant.payload)); await f.engine.step(small.id);
    const result = await f.engine.report(small.id);
    assert.equal(result.outputs.length, 1); assert.equal(result.metrics.modelTokens, 0);
    assert.equal(result.metrics.tokensSaved, null);
  } finally { await f.cleanup(); }
});

test('límite global, caducidad, caché reutilizable e invalidación firmada', async () => {
  const f = await fixture();
  try {
    const small = new Custody(f.store, 'limited-ledger', f.root.pem);
    await small.initialize(f.root.signed({ ...f.cert, globalUnits: 1 }));
    await small.create(f.plan); await small.authorize(f.grant());
    await small.step(f.plan.id); assert.equal((await small.step(f.plan.id)).status, 'cancelada');
    await f.engine.create(f.plan);
    await assert.rejects(f.engine.authorize(f.human.signed({ ...f.grant().payload, issuedAt: Date.now() - 5000, expiresAt: Date.now() - 1 })));
    await f.engine.authorize(f.grant()); for (let i = 0; i < 12; i++) await f.engine.step(f.plan.id);
    const cached = custodyPlan('CUSTODIA-CACHED'); await f.engine.create(cached); await f.engine.authorize(f.grant(cached.id));
    for (let i = 0; i < 12; i++) await f.engine.step(cached.id);
    assert.equal((await f.engine.report(cached.id)).metrics.cacheHits, 12);
    assert.equal((await f.engine.report(cached.id)).metrics.units, 0);
    await assert.rejects(f.engine.invalidateCache(f.human.signed({ kind: 'invalidate-cache', nonce: 'bad-invalidation' })));
    await f.engine.invalidateCache(f.root.signed({ kind: 'invalidate-cache', nonce: 'good-invalidation' }));
    const cold = custodyPlan('CUSTODIA-COLD'); await f.engine.create(cold); await f.engine.authorize(f.grant(cold.id)); await f.engine.step(cold.id);
    assert.equal((await f.engine.report(cold.id)).metrics.cacheHits, 0);
    assert.equal((await f.engine.report(cold.id)).metrics.units, 1);
  } finally { await f.cleanup(); }
});
