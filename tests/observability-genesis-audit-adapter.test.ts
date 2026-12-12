import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonical, digest, fingerprint, genesisPlan, Engine, readGenesisAuditReadonly, type Grant } from '../src/genesis/engine.js';
import { observeGenesisAudit } from '../src/observability/genesis-audit-adapter.js';

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'chx012-genesis-audit-'));
  const path = join(directory, 'genesis.sqlite');
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const engine = new Engine(path, pem);
  const plan = genesisPlan();
  const envelope = <T>(payload: T) => ({ payload, signature: sign(null, Buffer.from(canonical(payload)), privateKey).toString('base64') });
  const grant: Grant = { kind: 'grant', id: 'audit-grant', missionId: plan.id, planHash: digest(plan), authority: fingerprint(pem), expiresAt: Date.now() + 60_000, maxSteps: 12 };
  return { directory, path, engine, plan, grant, envelope };
}

const fileHash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('Genesis audit observation uses the read-only snapshot, preserves provenance, and invokes no writers', () => {
  const f = fixture();
  try {
    f.engine.create(f.plan);
    f.engine.authorize(f.envelope(f.grant));
    const before = readGenesisAuditReadonly(f.engine);
    assert.equal(before.status, 'available');
    if (before.status !== 'available') return;
    const beforeHash = fileHash(f.path);
    const writes: string[] = [];
    const target = f.engine as unknown as Record<string, (...args: unknown[]) => unknown>;
    const names = ['transaction', 'event', 'create', 'authorize', 'control', 'step', 'report', 'verifyAudit'];
    const originals = new Map(names.map(name => [name, target[name]]));
    for (const name of names) target[name] = () => { writes.push(name); throw new Error(`${name} must not run`); };
    try {
      const result = observeGenesisAudit(f.engine, 'genesis-audit-test', 1_800_000_000_000);
      assert.equal(result.status, 'unknown');
      assert.ok(result.report, 'supported Genesis events should produce an incomplete projection');
      assert.equal(result.reason, 'unverified-source');
      assert.equal(result.auditChain, 'structurally-valid');
      assert.equal(result.report.trustBoundary, 'structural-only');
      assert.equal(result.report.dataQuality, 'incomplete');
      assert.equal(result.report.provenance[0]?.integrity, 'unverified');
      assert.equal(result.report.events.total, 2);
      assert.equal(result.report.events.byCategory['mission.proposed'], 1);
      assert.equal(result.report.events.byCategory['mission.authorized'], 1);
      assert.equal(result.report.alerts.filter(alert => alert.code === 'event-time-missing').length, 2);
      assert.deepEqual(result.sourceEvents, before.events);
    } finally {
      for (const [name, original] of originals) target[name] = original!;
    }
    const after = readGenesisAuditReadonly(f.engine);
    assert.deepEqual(after, before);
    assert.equal(fileHash(f.path), beforeHash);
    assert.deepEqual(writes, []);
  } finally { f.engine.close(); rmSync(f.directory, { recursive: true, force: true }); }
});

test('empty event ledger is unknown, not a healthy zero-event projection', () => {
  const f = fixture();
  try {
    assert.deepEqual(observeGenesisAudit(f.engine, 'genesis-empty', 1_800_000_000_000), {
      status: 'unknown', reason: 'empty-source', auditChain: 'unknown', report: null
    });
  } finally { f.engine.close(); rmSync(f.directory, { recursive: true, force: true }); }
});

test('a locally broken hash chain produces a blocked projection and is never repaired', () => {
  const f = fixture();
  try {
    f.engine.create(f.plan);
    const db = new DatabaseSync(f.path);
    try { db.prepare('UPDATE events SET hash=? WHERE seq=1').run('0'.repeat(64)); } finally { db.close(); }
    const beforeHash = fileHash(f.path);
    const result = observeGenesisAudit(f.engine, 'genesis-broken-chain', 1_800_000_000_000);
    assert.equal(result.status, 'unknown');
    if (result.status === 'unknown' && result.report) {
      assert.equal(result.reason, 'audit-chain-invalid');
      assert.equal(result.auditChain, 'invalid');
      assert.equal(result.report.dataQuality, 'blocked');
      assert.equal(result.report.provenance[0]?.integrity, 'failed');
    } else assert.fail('broken chain must produce a blocked report');
    assert.equal(fileHash(f.path), beforeHash);
  } finally { f.engine.close(); rmSync(f.directory, { recursive: true, force: true }); }
});

test('a valid but unsupported event kind remains unknown instead of being reinterpreted', () => {
  const f = fixture();
  try {
    f.engine.create(f.plan);
    const db = new DatabaseSync(f.path);
    try {
      const row = db.prepare('SELECT seq,missionId,actor,detail,previous FROM events WHERE seq=1').get() as { seq: number; missionId: string; actor: string; detail: string; previous: string };
      const body = { seq: row.seq, missionId: row.missionId, kind: 'future.kind', actor: row.actor, detail: row.detail, previous: row.previous };
      const hash = digest(body);
      db.exec('BEGIN IMMEDIATE');
      db.prepare('UPDATE events SET kind=?,hash=? WHERE seq=?').run(body.kind, hash, row.seq);
      db.prepare('UPDATE metadata SET value=? WHERE key=?').run(hash, 'auditHead');
      db.exec('COMMIT');
    } finally { db.close(); }
    const beforeHash = fileHash(f.path);
    assert.deepEqual(observeGenesisAudit(f.engine, 'genesis-future-kind', 1_800_000_000_000), {
      status: 'unknown', reason: 'unsupported-event-kind', auditChain: 'unknown', report: null
    });
    assert.equal(fileHash(f.path), beforeHash);
  } finally { f.engine.close(); rmSync(f.directory, { recursive: true, force: true }); }
});

test('a pending transaction is preserved when the read snapshot cannot start', () => {
  const f = fixture();
  const db = (f.engine as unknown as { db: DatabaseSync }).db;
  try {
    db.exec('BEGIN IMMEDIATE');
    assert.deepEqual(observeGenesisAudit(f.engine, 'genesis-pending', 1_800_000_000_000), {
      status: 'unknown', reason: 'read-failed', auditChain: 'unknown', report: null
    });
    assert.doesNotThrow(() => db.exec('ROLLBACK'), 'observer must not roll back the caller transaction');
  } finally {
    try { db.exec('ROLLBACK'); } catch { /* test cleanup: no pending transaction */ }
    f.engine.close();
    rmSync(f.directory, { recursive: true, force: true });
  }
});

test('concurrent SQLite writer is observed at one committed snapshot, never as a mixed event/head pair', () => {
  const f = fixture();
  try {
    f.engine.create(f.plan);
    const before = readGenesisAuditReadonly(f.engine);
    assert.equal(before.status, 'available');
    if (before.status !== 'available') assert.fail('fixture must expose the committed creation event');

    const writer = new DatabaseSync(f.path);
    try {
      writer.exec('BEGIN IMMEDIATE');
      const old = writer.prepare('SELECT seq,missionId,actor,detail,previous FROM events WHERE seq=1').get() as { seq: number; missionId: string; actor: string; detail: string; previous: string };
      const body = { seq: old.seq, missionId: old.missionId, kind: 'mission.authorized', actor: old.actor, detail: digest('committed-writer-version'), previous: old.previous };
      const nextHash = digest(body);
      writer.prepare('UPDATE events SET kind=?,detail=?,hash=? WHERE seq=?').run(body.kind, body.detail, nextHash, old.seq);
      writer.prepare('UPDATE metadata SET value=? WHERE key=?').run(nextHash, 'auditHead');

      const observedWhilePending = observeGenesisAudit(f.engine, 'genesis-concurrent', 1_800_000_000_000);
      assert.equal(observedWhilePending.status, 'unknown');
      if (observedWhilePending.status !== 'unknown' || observedWhilePending.report === null) assert.fail('the prior committed snapshot remains observable');
      assert.equal(observedWhilePending.sourceEvents[0]?.kind, 'mission.created');
      assert.equal(observedWhilePending.auditChain, 'structurally-valid');

      writer.exec('COMMIT');
      const afterCommit = observeGenesisAudit(f.engine, 'genesis-after-commit', 1_800_000_000_000);
      assert.equal(afterCommit.status, 'unknown');
      if (afterCommit.status !== 'unknown' || afterCommit.report === null) assert.fail('the newly committed snapshot remains observable');
      assert.equal(afterCommit.sourceEvents[0]?.kind, 'mission.authorized');
      assert.equal(afterCommit.auditChain, 'structurally-valid');
    } catch (error) {
      try { writer.exec('ROLLBACK'); } catch { /* no pending writer transaction */ }
      throw error;
    } finally { writer.close(); }
  } finally { f.engine.close(); rmSync(f.directory, { recursive: true, force: true }); }
});

test('closed, proxied, and forged engines fail closed without escaping exceptions', () => {
  const f = fixture();
  const result = observeGenesisAudit(f.engine, 'genesis-closed', 1_800_000_000_000);
  f.engine.close();
  assert.deepEqual(result, { status: 'unknown', reason: 'empty-source', auditChain: 'unknown', report: null });
  assert.deepEqual(observeGenesisAudit(f.engine, 'genesis-closed', 1_800_000_000_000), {
    status: 'unknown', reason: 'read-failed', auditChain: 'unknown', report: null
  });
  assert.deepEqual(observeGenesisAudit(new Proxy(f.engine, {}), 'genesis-proxy', 1_800_000_000_000), {
    status: 'unknown', reason: 'unsupported-source', auditChain: 'unknown', report: null
  });
  assert.deepEqual(observeGenesisAudit({ verifyAudit: () => true }, 'genesis-forged', 1_800_000_000_000), {
    status: 'unknown', reason: 'unsupported-source', auditChain: 'unknown', report: null
  });
  rmSync(f.directory, { recursive: true, force: true });
});
