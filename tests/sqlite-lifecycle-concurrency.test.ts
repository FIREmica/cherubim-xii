import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { SQLiteStore } from '../src/persistence/store.js';

const temporary = () => mkdtempSync(join(tmpdir(), 'chx012-sqlite-lifecycle-'));

test('two same-path instances serialize reads and writes and each row binds revision to committed state', async () => {
  const directory = temporary(), path = join(directory, 'db.sqlite');
  const first = new SQLiteStore(path), second = new SQLiteStore(path);
  try {
    await first.transact('doc', () => ({ state: { version: 1 }, result: undefined }));
    let entered!: () => void, release!: () => void;
    const inside = new Promise<void>(resolve => { entered = resolve; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    const writerA = first.transact<{ version: number }, void>('doc', async current => {
      entered(); await gate;
      return { state: { version: current!.state.version + 1 }, result: undefined };
    });
    await inside;
    const concurrentRead = second.read<{ version: number }>('doc');
    const writerB = second.transact<{ version: number }, void>('doc', current => ({ state: { version: current!.state.version + 1 }, result: undefined }));
    release();
    await Promise.all([writerA, writerB]);
    const results = await Promise.all(Array.from({ length: 20 }, () => first.read<{ version: number }>('doc')));
    for (const row of [...results, await concurrentRead]) {
      assert.ok(row);
      assert.equal(row.revision, row.state.version);
    }
    assert.deepEqual(await second.read('doc'), { revision: 3, state: { version: 3 } });
  } finally { await Promise.all([first.close(), second.close()]); rmSync(directory, { recursive: true, force: true }); }
});

test('independent external process reader sees committed WAL state while writer lock is held; competing write hits configured busy timeout', async () => {
  const directory = temporary(), path = join(directory, 'db.sqlite');
  const store = new SQLiteStore(path);
  await store.transact('doc', () => ({ state: { version: 1 }, result: undefined }));
  const script = `import { DatabaseSync } from 'node:sqlite';\nconst db=new DatabaseSync(process.argv[1]);\ndb.exec('BEGIN IMMEDIATE');\nconsole.log('locked');\nawait new Promise(r=>setTimeout(r,150));\ndb.prepare('UPDATE documents SET revision=revision+1, body=? WHERE id=?').run(JSON.stringify({version:2}),'doc');\nconsole.log('staged');\nawait new Promise(r=>setTimeout(r,5700));\ndb.exec('COMMIT');db.close();`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', script, path], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
  child.stdout.on('data', chunk => { stdout += chunk; }); child.stderr.on('data', chunk => { stderr += chunk; });
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('external writer did not acquire lock')), 3000);
      const check = (chunk: string) => { if ((stdout + chunk).includes('staged')) { clearTimeout(timeout); resolve(); } };
      child.stdout.on('data', check); child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', code => { if (code !== 0) { clearTimeout(timeout); reject(new Error(`external writer exited ${code}: ${stderr}`)); } });
    });
    const during = await store.read<{ version: number }>('doc');
    assert.deepEqual(during, { revision: 1, state: { version: 1 } });
    await assert.rejects(store.transact('doc', () => ({ state: { version: 1 }, result: undefined })), (error: NodeJS.ErrnoException & { errcode?: number }) => error.errcode === 5);
    await once(child, 'exit');
    assert.deepEqual(await store.read<{ version: number }>('doc'), { revision: 2, state: { version: 2 } });
  } finally {
    if (child.exitCode === null) child.kill();
    if (child.exitCode === null) await once(child, 'exit').catch(() => undefined);
    await store.close(); rmSync(directory, { recursive: true, force: true });
  }
});

test('close lifecycle is serialized, idempotent, isolated per instance, and reopenable', async () => {
  const directory = temporary(), path = join(directory, 'db.sqlite');
  const first = new SQLiteStore(path), second = new SQLiteStore(path);
  await first.transact('doc', () => ({ state: { version: 1 }, result: undefined }));
  try {
    const queuedRead = first.read('doc');
    const closing = first.close();
    const [row] = await Promise.all([queuedRead, closing]);
    assert.deepEqual(row, { revision: 1, state: { version: 1 } });
    assert.equal(first.isClosed, true);
    await Promise.all([first.close(), first.close()]);
    await assert.rejects(first.read('doc'), /SQLiteStore is closed/);
    assert.deepEqual(await second.read('doc'), { revision: 1, state: { version: 1 } });
    await second.close();
    const reopened = new SQLiteStore(path);
    try { assert.deepEqual(await reopened.read('doc'), { revision: 1, state: { version: 1 } }); }
    finally { await reopened.close(); }
  } finally { await Promise.all([first.close(), second.close()]); rmSync(directory, { recursive: true, force: true }); }
});

test('close queued behind an active transaction waits for its commit; later reads reject', async () => {
  const directory = temporary(), store = new SQLiteStore(join(directory, 'db.sqlite'));
  try {
    let entered!: () => void, release!: () => void;
    const inside = new Promise<void>(resolve => { entered = resolve; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    const write = store.transact('doc', async () => { entered(); await gate; return { state: { version: 1 }, result: undefined }; });
    await inside;
    const close = store.close();
    release();
    await Promise.all([write, close]);
    assert.equal(store.isClosed, true);
    await assert.rejects(store.read('doc'), /SQLiteStore is closed/);
  } finally { await store.close(); rmSync(directory, { recursive: true, force: true }); }
});

test('failed native close leaves the store fail-closed and allows an explicit close retry', async () => {
  const directory = temporary(), store = new SQLiteStore(join(directory, 'db.sqlite'));
  try {
    await store.transact('doc', () => ({ state: { version: 1 }, result: undefined }));
    const internal = store as unknown as { closeDatabase: () => void };
    const nativeClose = internal.closeDatabase.bind(store);
    let attempts = 0;
    internal.closeDatabase = () => {
      attempts++;
      if (attempts === 1) throw new Error('simulated native close failure');
      nativeClose();
    };

    await assert.rejects(store.close(), /simulated native close failure/);
    assert.equal(store.isClosed, true);
    await assert.rejects(store.read('doc'), /SQLiteStore is closed/);
    await store.close();
    assert.equal(attempts, 2);
    assert.equal(store.isClosed, true);
    await assert.rejects(store.read('doc'), /SQLiteStore is closed/);
  } finally {
    await store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
