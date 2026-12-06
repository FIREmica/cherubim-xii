import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateKeyPairSync, sign } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { SQLiteStore, PostgresStore, type DocumentStore } from '../src/persistence/store.js';
import { Custody, custodyPlan, type Certificate, type MissionGrant } from '../src/custody/engine.js';
import { canonical, digest, fingerprint } from '../src/genesis/model.js';

async function run(store: DocumentStore, id: string) {
  const root = generateKeyPairSync('ed25519'), human = generateKeyPairSync('ed25519');
  const pem = (key: typeof root.publicKey) => key.export({ type: 'spki', format: 'pem' }).toString();
  const rootPem = pem(root.publicKey), humanPem = pem(human.publicKey);
  const signed = <T>(payload: T, key = root.privateKey) => ({ payload, signature: sign(null, Buffer.from(canonical(payload)), key).toString('base64') });
  const engine = new Custody(store, id, rootPem);
  const cert: Certificate = { kind: 'human-key', id: fingerprint(humanPem), publicKey: humanPem, role: 'human-supervisor', epoch: 1, notBefore: Date.now() - 1000, notAfter: Date.now() + 600000, globalUnits: 100 };
  await engine.initialize(signed(cert));
  const plan = custodyPlan('CUSTODIA-CONFORM'); await engine.create(plan);
  await engine.authorize(signed<MissionGrant>({ kind: 'mission-grant', id: 'grant-conform', keyId: cert.id, epoch: 1, missionId: plan.id, planHash: digest(plan), issuedAt: Date.now(), expiresAt: Date.now() + 60000, maxUnits: 12, agentUnits: 1, nonce: 'grant-conform' }, human.privateKey));
  const other = new Custody(store, id, rootPem);
  await Promise.all(Array.from({ length: 24 }, (_, n) => (n % 2 ? engine : other).step(plan.id)));
  const report = await engine.report(plan.id); assert.equal(report.status, 'completada'); assert.equal(report.outputs.length, 12);
  const checkpoint = await engine.checkpoint(payload => signed(payload));
  return { engine, rootPem, checkpoint, report };
}
test('coordinador usa el puerto SQLite con operaciones concurrentes e idempotentes', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-custody-conform-')); const store = new SQLiteStore(join(folder, 'state.sqlite'));
  try { await run(store, 'conform'); } finally { await store.close(); rmSync(folder, { recursive: true, force: true }); }
});
test('coordinador PostgreSQL real y restauración cruzada desde SQLite', { skip: !process.env['CHX_TEST_PG_URL'] }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-custody-cross-')); const sqlite = new SQLiteStore(join(folder, 'state.sqlite'));
  const pg = await PostgresStore.open(process.env['CHX_TEST_PG_URL']!);
  try {
    const reference = await run(sqlite, 'reference');
    const pgRun = await run(pg, 'pg-' + crypto.randomUUID());
    assert.equal(pgRun.report.resultDigest, reference.report.resultDigest);
    const restored = new Custody(pg, 'restore-' + crypto.randomUUID(), reference.rootPem);
    await restored.restore(reference.checkpoint, reference.checkpoint.payload.revision);
    assert.equal((await restored.report('CUSTODIA-CONFORM')).resultDigest, reference.report.resultDigest);
    const worker = `import{Client}from'pg'; const c=new Client({connectionString:process.env.CHX_TEST_PG_URL});await c.connect();await c.query('BEGIN');await c.query("INSERT INTO chx_documents VALUES ('rollback-process',1,'{}')");process.exit(73);`;
    const crashed = spawnSync(process.execPath, ['--input-type=module', '-e', worker], { encoding: 'utf8', env: process.env });
    assert.equal(crashed.status, 73, crashed.stderr);
    assert.equal(await pg.read('rollback-process'), undefined);
  } finally { await sqlite.close(); await pg.close(); rmSync(folder, { recursive: true, force: true }); }
});
