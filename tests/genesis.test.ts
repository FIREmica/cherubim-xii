import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Engine, genesisPlan, digest, canonical, fingerprint, type Grant, type Control } from '../src/genesis/engine.js';

function fixture() {
  const folder = mkdtempSync(join(tmpdir(), 'chx-genesis-'));
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const path = join(folder, 'mission.sqlite');
  const engine = new Engine(path, pem);
  const plan = genesisPlan();
  const envelope = <T>(payload: T) => ({ payload, signature: sign(null, Buffer.from(canonical(payload)), privateKey).toString('base64') });
  const grant: Grant = { kind: 'grant', id: 'grant-1', missionId: plan.id, planHash: digest(plan), authority: fingerprint(pem), expiresAt: Date.now() + 60000, maxSteps: 12 };
  const control = (kind: 'cancel' | 'revoke', nonce = 'control-1') => envelope<Control>({ kind, missionId: plan.id, grantId: grant.id, nonce });
  const authorize = () => { engine.create(plan); engine.authorize(envelope(grant)); };
  const cleanup = () => { engine.close(); rmSync(folder, { recursive: true, force: true }); };
  return { engine, path, pem, plan, envelope, grant, control, authorize, cleanup };
}

test('GENESIS: doce contribuciones verificables, mensajes por dependencia e informe reproducible', () => {
  const f = fixture();
  try {
    f.authorize();
    for (let i = 0; i < 12; i++) f.engine.step(f.plan.id);
    const report = f.engine.report(f.plan.id);
    assert.equal(report.status, 'completada');
    assert.equal(report.outputs.length, 12);
    assert.equal(new Set(report.outputs.map(o => o.agentId)).size, 12);
    assert.ok(report.outputs.every(o => o.digest === digest(o.result)));
    assert.ok(report.messages.length >= 11);
    assert.equal(f.engine.verifyAudit(), true);
    assert.equal(f.engine.step(f.plan.id).status, 'completada');
    assert.equal(f.engine.report(f.plan.id).outputs.length, 12);
    assert.deepEqual(report.outputs.find(o => o.agentId === 'CHX-05')?.result['orderedIds'], ['SOL-02', 'SOL-03', 'SOL-01']);
    assert.equal(report.outputs.find(o => o.agentId === 'CHX-12')?.result['accepted'], true);
  } finally { f.cleanup(); }
});

test('denegacion por defecto, firma falsa, plan alterado y autoridad ajena', () => {
  const f = fixture();
  try {
    f.engine.create(f.plan);
    assert.throws(() => f.engine.step(f.plan.id), /autoriz/i);
    assert.throws(() => f.engine.authorize({ payload: f.grant, signature: 'falsa' }));
    assert.throws(() => f.engine.authorize(f.envelope({ ...f.grant, planHash: 'alterado' })));
    assert.throws(() => f.engine.authorize(f.envelope({ ...f.grant, authority: 'CHX-01' })));
    assert.equal(f.engine.report(f.plan.id).outputs.length, 0);
  } finally { f.cleanup(); }
});

test('rechaza identidades inválidas, competencias ajenas, ciclos y tareas duplicadas', () => {
  const f = fixture();
  try {
    const mutate = (change: (p: ReturnType<typeof genesisPlan>) => void) => { const p = genesisPlan(); change(p); assert.throws(() => f.engine.create(p)); };
    mutate(p => { p.tasks[0]!.agentId = 'CHX-13'; });
    mutate(p => { p.tasks[0]!.action = 'mision.ejecutar'; });
    mutate(p => { p.tasks[0]!.dependencies = [p.tasks[0]!.id]; });
    mutate(p => { p.tasks[1]!.id = p.tasks[0]!.id; });
    mutate(p => { p.tasks[0]!.dependencies = ['inexistente']; });
    assert.equal(f.engine.verifyAudit(), true);
  } finally { f.cleanup(); }
});

test('cancelación persistente tras pasos iniciados impide todos los pasos posteriores', () => {
  const f = fixture();
  try {
    f.authorize(); f.engine.step(f.plan.id); f.engine.step(f.plan.id);
    f.engine.control(f.control('cancel'));
    f.engine.close();
    const resumed = new Engine(f.path, f.pem);
    try {
      assert.equal(resumed.step(f.plan.id).status, 'cancelada');
      assert.equal(resumed.report(f.plan.id).outputs.length, 2);
      assert.throws(() => resumed.authorize(f.envelope({ ...f.grant, id: 'grant-2' })));
    } finally { resumed.close(); }
  } finally { f.cleanup(); }
});

test('revocación persistente, replay de concesión/control y caducidad se rechazan', () => {
  const f = fixture();
  try {
    f.authorize();
    assert.throws(() => f.engine.authorize(f.envelope(f.grant)));
    f.engine.control(f.control('revoke'));
    const db = new DatabaseSync(f.path); db.exec('UPDATE grants SET revoked=0'); db.close();
    assert.throws(() => f.engine.control(f.control('revoke')));
    assert.throws(() => f.engine.step(f.plan.id), /revoc/i);
    assert.throws(() => f.engine.authorize(f.envelope({ ...f.grant, id: 'expired', expiresAt: 1 })));
    assert.throws(() => f.engine.control({ payload: f.control('cancel').payload, signature: 'falsa' }));
    assert.equal(f.engine.report(f.plan.id).outputs.length, 0);
  } finally { f.cleanup(); }
});

test('cancelación persistida no puede eludirse alterando estado, y caducidad detiene al alcanzar el límite temporal', () => {
  const f = fixture();
  try {
    f.authorize(); f.engine.step(f.plan.id);
    f.engine.control(f.control('cancel'));
    const db = new DatabaseSync(f.path); db.exec("UPDATE missions SET status='ejecutando'"); db.close();
    assert.throws(() => f.engine.step(f.plan.id));
  } finally { f.cleanup(); }
  const expired = fixture();
  try {
    expired.authorize();
    const original = Date.now;
    Date.now = () => expired.grant.expiresAt + 1;
    try { assert.equal(expired.engine.step(expired.plan.id).status, 'limitada'); }
    finally { Date.now = original; }
    assert.equal(expired.engine.report(expired.plan.id).outputs.length, 0);
  } finally { expired.cleanup(); }
});

test('límite firmado termina automáticamente y no permite reautorizar misión finalizada', () => {
  const f = fixture();
  try {
    f.engine.create(f.plan);
    f.engine.authorize(f.envelope({ ...f.grant, maxSteps: 2 }));
    f.engine.step(f.plan.id); f.engine.step(f.plan.id);
    assert.equal(f.engine.step(f.plan.id).status, 'limitada');
    assert.equal(f.engine.report(f.plan.id).outputs.length, 2);
    assert.throws(() => f.engine.authorize(f.envelope({ ...f.grant, id: 'extra' })));
  } finally { f.cleanup(); }
});

test('recuperación con nueva conexión y dos coordinadores conserva resultados únicos', () => {
  const f = fixture();
  try {
    f.authorize();
    f.engine.step(f.plan.id); f.engine.step(f.plan.id);
    const second = new Engine(f.path, f.pem);
    try {
      for (let i = 0; i < 12; i++) (i % 2 ? f.engine : second).step(f.plan.id);
      const report = second.report(f.plan.id);
      assert.equal(report.status, 'completada');
      assert.equal(report.outputs.length, 12);
      assert.equal(report.events.filter(e => e.kind === 'task.completed').length, 12);
    } finally { second.close(); }
  } finally { f.cleanup(); }
});

test('integridad: alterar un evento, resultado o concesión impide continuar', () => {
  for (const mutation of ["UPDATE events SET kind='alterado' WHERE seq=1", "UPDATE tasks SET result='{}' WHERE status='done'", "UPDATE grants SET body='{}'"]) {
    const f = fixture();
    try {
      f.authorize(); f.engine.step(f.plan.id);
      const db = new DatabaseSync(f.path);
      db.exec(mutation); db.close();
      assert.throws(() => f.engine.step(f.plan.id));
    } finally { f.cleanup(); }
  }
});
