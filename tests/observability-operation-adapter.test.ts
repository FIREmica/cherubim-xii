import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { SQLiteStore, readSQLiteDocument } from '../src/persistence/store.js';
import { IntegrityStore } from '../src/persistence/integrity.js';
import { observeOperationDocument } from '../src/observability/operation-adapter.js';
import { digest } from '../src/genesis/model.js';

const sha = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('raw SQLite observation preserves file, revision and document hash and never calls writes', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'chx012-observe-'));
  const path = join(directory, 'source.sqlite');
  const store = new SQLiteStore(path);
  try {
    const state = { events: [{ seq: 1, kind: 'pending-contradiction' }], pendingTransaction: true };
    await store.transact('queue-test', () => ({ state, result: undefined }));
    const before = await store.read<typeof state>('queue-test');
    const beforeFile = sha(path);
    let writes = 0;
    const original = store.transact.bind(store);
    store.transact = (async (...args: Parameters<typeof store.transact>) => { writes++; return original(...args); }) as typeof store.transact;
    store.read = (async () => {
      writes++;
      return original('queue-test', () => ({ state: { events: [], pendingTransaction: false }, result: undefined }));
    }) as typeof store.read;
    const observation = await observeOperationDocument(store, 'queue-test', 'snapshot-test', 1_800_000_000_000);
    const after = await readSQLiteDocument(store, 'queue-test');
    assert.equal(observation.status, 'unknown');
    assert.equal(observation.reason, 'unverified-source');
    assert.equal(observation.report?.trustBoundary, 'structural-only');
    assert.equal(observation.report?.provenance[0]?.integrity, 'unknown');
    assert.equal(observation.report?.provenance[0]?.revision, before?.revision);
    assert.equal(observation.report?.provenance[0]?.stateHash, digest(before?.state));
    assert.deepEqual(after, before);
    assert.equal(sha(path), beforeFile);
    assert.equal(writes, 0);
    assert.equal(observation.report?.dataQuality, 'incomplete');
  } finally { await store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('IntegrityStore adapter uses its non-mutating inspection path, never its recovery-capable read method', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'chx012-recovery-'));
  const base = new SQLiteStore(join(directory, 'source.sqlite'));
  try {
    const wrapped = new IntegrityStore(base, join(directory, 'refs'), 'a'.repeat(64));
    let reads = 0;
    wrapped.read = (async () => { reads++; throw new Error('must not be called'); }) as typeof wrapped.read;
    const result = await observeOperationDocument(wrapped, 'queue-test', 'snapshot-test', 1);
    assert.deepEqual(result, { status: 'unknown', reason: 'missing-reference', report: null });
    assert.equal(reads, 0);
  } finally { await base.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('read errors and absent rows remain unknown and produce no projection', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'chx012-errors-'));
  const store = new SQLiteStore(join(directory, 'source.sqlite'));
  try {
    const missing = await observeOperationDocument(store, 'absent', 'snapshot-missing', 1);
    assert.deepEqual(missing, { status: 'unknown', reason: 'missing-document', report: null });
    const closed = new SQLiteStore(join(directory, 'closed.sqlite'));
    await closed.close();
    const failed = await observeOperationDocument(closed, 'queue-test', 'snapshot-failed', 1);
    assert.deepEqual(failed, { status: 'unknown', reason: 'read-failed', report: null });
  } finally { await store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('closed stores, proxies, invalid objects and hostile type checks fail closed as unknown', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'chx012-invalid-'));
  const store = new SQLiteStore(join(directory, 'source.sqlite'));
  await store.close();
  try {
    assert.equal(store.isClosed, true);
    assert.deepEqual(await observeOperationDocument(store, 'doc', 'closed', 1), { status: 'unknown', reason: 'read-failed', report: null });
    assert.deepEqual(await observeOperationDocument({}, 'doc', 'invalid', 1), { status: 'unknown', reason: 'unsupported-store', report: null });
    assert.deepEqual(await observeOperationDocument({ constructor: SQLiteStore, read: () => { throw new Error('spoofed'); } }, 'doc', 'spoofed', 1), { status: 'unknown', reason: 'unsupported-store', report: null });
    const hostile = new Proxy({}, { get(_target, property) { if (property === 'constructor') throw new Error('hostile getter'); return undefined; } });
    assert.deepEqual(await observeOperationDocument(hostile, 'doc', 'proxy', 1), { status: 'unknown', reason: 'unsupported-store', report: null });
  } finally { await store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('operation queue snapshots are not inspected by the readonly document adapter', async () => {
  let snapshotReads = 0;
  let readReads = 0;
  let snapshotCalls = 0;
  const candidate = Object.defineProperties({}, {
    snapshot: { get() { snapshotReads++; return async () => { snapshotCalls++; throw new Error('recovery-capable queue snapshot must not run'); }; } },
    read: { get() { readReads++; return async () => { throw new Error('queue read must not run'); }; } }
  });

  const result = await observeOperationDocument(candidate, 'operation-queue', 'queue-not-inspected', 1);

  assert.deepEqual(result, { status: 'unknown', reason: 'unsupported-store', report: null });
  assert.equal(snapshotReads, 0);
  assert.equal(snapshotCalls, 0);
  assert.equal(readReads, 0);
});

test('Conscience report and evidence capabilities are not probed by the readonly document adapter', async () => {
  let reportReads = 0;
  let evidenceReads = 0;
  let storeReads = 0;
  const candidate = Object.defineProperties({}, {
    report: { get() { reportReads++; return async () => { throw new Error('report uses recovery-capable store.read'); }; } },
    evidence: { get() { evidenceReads++; return async () => { throw new Error('evidence uses recovery-capable store.read'); }; } },
    store: { get() { storeReads++; throw new Error('store must not be inspected'); } }
  });

  const result = await observeOperationDocument(candidate, 'ai-ledger', 'conscience-not-inspected', 1);

  assert.deepEqual(result, { status: 'unknown', reason: 'unsupported-store', report: null });
  assert.equal(reportReads, 0);
  assert.equal(evidenceReads, 0);
  assert.equal(storeReads, 0);
});

test('console view is not probed because it includes a recovery-capable queue snapshot', async () => {
  let viewReads = 0;
  let currentReads = 0;
  let workerReads = 0;
  const candidate = Object.defineProperties({}, {
    view: { get() { viewReads++; return async () => { throw new Error('view snapshots queue and samples live processes'); }; } },
    current: { get() { currentReads++; throw new Error('current reads persistent pointer'); } },
    workers: { get() { workerReads++; throw new Error('worker state is live process state'); } }
  });

  const result = await observeOperationDocument(candidate, 'console-operation', 'console-not-inspected', 1);

  assert.deepEqual(result, { status: 'unknown', reason: 'unsupported-store', report: null });
  assert.equal(viewReads, 0);
  assert.equal(currentReads, 0);
  assert.equal(workerReads, 0);
});
