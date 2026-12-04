import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SQLiteStore, PostgresStore, type DocumentStore } from '../src/persistence/store.js';

export async function conform(store: DocumentStore, id: string): Promise<void> {
  assert.equal(await store.read(id), undefined);
  await assert.rejects(store.transact(id, () => { throw new Error('rollback'); }));
  assert.equal(await store.read(id), undefined);
  await store.transact<{ n: number }, void>(id, current => ({ state: { n: (current?.state.n ?? 0) + 1 }, result: undefined }));
  await Promise.all(Array.from({ length: 8 }, () => store.transact<{ n: number }, void>(id, current => ({ state: { n: current!.state.n + 1 }, result: undefined }))));
  assert.equal((await store.read<{ n: number }>(id))?.state.n, 9);
  const before = await store.read(id);
  await assert.rejects(store.transact(id, () => { throw new Error('no commit'); }));
  assert.deepEqual(await store.read(id), before);
  await assert.rejects(store.transact(id, () => ({ state: { n: 999 }, result: () => 'no serializable' })));
  assert.deepEqual(await store.read(id), before);
  await assert.rejects(store.transact(id, () => ({ state: { bad: 'x'.repeat(2_100_000) }, result: null })));
  assert.deepEqual(await store.read(id), before);
}
test('conformidad SQLite: migración, rollback, concurrencia, reapertura y revisión', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-store-'));
  const path = join(folder, 'state.sqlite');
  const store = new SQLiteStore(path);
  try { await conform(store, 'conform'); } finally { await store.close(); }
  const reopened = new SQLiteStore(path);
  try { assert.equal((await reopened.read<{ n: number }>('conform'))?.state.n, 9); }
  finally { await reopened.close(); rmSync(folder, { recursive: true, force: true }); }
});
test('PostgreSQL rechaza destinos externos antes de conectar', async () => {
  await assert.rejects(PostgresStore.open('postgres://user:password@example.invalid/db'));
});
test('dos conexiones SQLite al mismo archivo no bloquean el event loop entre sí', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-store-two-')); const path = join(folder, 'state.sqlite');
  const a = new SQLiteStore(path); const b = new SQLiteStore(path);
  try {
    await Promise.all([a, b].map(store => store.transact<{ n: number }, void>('shared', async current => {
      await new Promise(resolve => setImmediate(resolve));
      return { state: { n: (current?.state.n ?? 0) + 1 }, result: undefined };
    })));
    assert.equal((await a.read<{ n: number }>('shared'))!.state.n, 2);
  } finally { await a.close(); await b.close(); rmSync(folder, { recursive: true, force: true }); }
});
test('conformidad PostgreSQL local aislado', { skip: !process.env['CHX_TEST_PG_URL'] }, async () => {
  const store = await PostgresStore.open(process.env['CHX_TEST_PG_URL']!);
  try { await conform(store, 'conform-' + crypto.randomUUID()); } finally { await store.close(); }
});
