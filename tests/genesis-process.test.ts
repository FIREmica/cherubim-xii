import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { Engine, canonical, digest, fingerprint, genesisPlan, type Grant } from '../src/genesis/engine.js';

const moduleUrl = new URL('../src/genesis/engine.js', import.meta.url).href;
function fixture() {
  const folder = mkdtempSync(join(tmpdir(), 'chx-process-'));
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const path = join(folder, 'mission.sqlite');
  const engine = new Engine(path, pem);
  const plan = genesisPlan();
  const grant: Grant = { kind: 'grant', id: 'grant-process', missionId: plan.id, authority: fingerprint(pem), planHash: digest(plan), maxSteps: 12, expiresAt: Date.now() + 60000 };
  engine.create(plan); engine.authorize({ payload: grant, signature: sign(null, Buffer.from(canonical(grant)), privateKey).toString('base64') });
  return { engine, path, pem, folder };
}
test('recuperación entre procesos después de salida abrupta y rollback de transacción inconclusa', () => {
  const f = fixture();
  try {
    const crash = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import { Engine } from ${JSON.stringify(moduleUrl)};
      import { DatabaseSync } from 'node:sqlite';
      const e=new Engine(process.argv[1],process.argv[2]);
      e.step('GENESIS-0001'); e.step('GENESIS-0001'); e.close();
      const d=new DatabaseSync(process.argv[1]);
      d.exec("BEGIN IMMEDIATE; UPDATE missions SET status='cancelada'");
      process.exit(73);
    `, f.path, f.pem], { encoding: 'utf8' });
    assert.equal(crash.status, 73, crash.stderr);
    assert.equal(f.engine.report('GENESIS-0001').status, 'ejecutando');
    assert.equal(f.engine.report('GENESIS-0001').outputs.length, 2);
    const resume = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import { Engine } from ${JSON.stringify(moduleUrl)};
      const e=new Engine(process.argv[1],process.argv[2]);
      for(let n=0;n<12;n++)e.step('GENESIS-0001');e.close();
    `, f.path, f.pem], { encoding: 'utf8' });
    assert.equal(resume.status, 0, resume.stderr);
    assert.equal(f.engine.report('GENESIS-0001').outputs.length, 12);
    assert.equal(f.engine.report('GENESIS-0001').status, 'completada');
  } finally { f.engine.close(); rmSync(f.folder, { recursive: true, force: true }); }
});

test('dos procesos concurrentes confirman solo doce tareas y doce eventos', async () => {
  const f = fixture();
  const run = () => new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ['--input-type=module', '-e', `
      import {Engine} from ${JSON.stringify(moduleUrl)};
      const e=new Engine(process.argv[1],process.argv[2]);
      for(let i=0;i<12;i++)e.step('GENESIS-0001');e.close();
    `, f.path, f.pem], { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += String(chunk); });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(stderr)));
  });
  try {
    await Promise.all([run(), run()]);
    const report = f.engine.report('GENESIS-0001');
    assert.equal(report.status, 'completada');
    assert.equal(report.outputs.length, 12);
    assert.equal(report.events.filter(e => e.kind === 'task.completed').length, 12);
  } finally { f.engine.close(); rmSync(f.folder, { recursive: true, force: true }); }
});

test('alterar estado de tarea, borrar mensaje o revertir revocación no habilita continuar', () => {
  for (const sql of ["UPDATE tasks SET status='pending',result=NULL,digest=NULL WHERE id='CHX-01'", 'DELETE FROM messages']) {
    const f = fixture();
    try {
      f.engine.step('GENESIS-0001'); f.engine.step('GENESIS-0001');
      const db = new DatabaseSync(f.path); db.exec(sql); db.close();
      assert.throws(() => f.engine.step('GENESIS-0001'));
    } finally { f.engine.close(); rmSync(f.folder, { recursive: true, force: true }); }
  }
});
