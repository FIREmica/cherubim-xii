import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { AGENTS, identify, validateRegistry } from '../src/core/registry.js';
import { Kernel } from '../src/core/kernel.js';
import { LocalAudit, type AuditEvent, type AuditSink } from '../src/adapters/audit.js';

function fixture() {
  const events: Omit<AuditEvent, 'id' | 'timestamp'>[] = [];
  const kernel = new Kernel({ record: event => events.push(event) });
  return { kernel, events };
}
test('existen exactamente las doce identidades canónicas, únicas, en cuatro órdenes', () => {
  validateRegistry();
  assert.equal(AGENTS.length, 12);
  assert.equal(new Set(AGENTS.map(a => a.id)).size, 12);
  assert.deepEqual(AGENTS.map(a => a.name), ['CUSTODIO', 'ESCUDO', 'JUSTICIA', 'FORJADOR', 'EJECUTOR', 'SANADOR', 'SABIO', 'ARQUITECTO', 'MENSAJERO', 'VIGÍA', 'EXPLORADOR', 'EVOLUCIÓN']);
  assert.deepEqual(AGENTS.map(a => a.id), Array.from({ length: 12 }, (_, i) => `CHX-${String(i + 1).padStart(2, '0')}`));
  for (const order of ['I', 'II', 'III', 'IV']) assert.equal(AGENTS.filter(a => a.order === order).length, 3);
});
test('cada contrato define propósito, responsabilidades, permisos, prohibiciones, estados y capacidades', () => {
  for (const agent of AGENTS) {
    assert.ok(agent.purpose && agent.responsibilities.length && agent.permissions.length && agent.prohibitions.length && agent.states.length && agent.capabilities.length);
    assert.equal(agent.implementation, 'contrato');
    assert.ok(Object.isFrozen(agent) && Object.isFrozen(agent.permissions));
  }
});
test('identidades inválidas y núcleo rechazados', () => {
  for (const id of ['', 'CHX-00', 'CHX-13', 'nucleo', null, {}, 'chx-01']) assert.throws(() => identify(id));
});
test('políticas deniegan permisos desconocidos, sin concesión, ajenos y estado no listo', () => {
  const { kernel } = fixture();
  assert.equal(kernel.authorize('CHX-01', 'registro.leer', ['registro.leer']), false);
  kernel.transition('CHX-01', 'listo');
  assert.equal(kernel.authorize('CHX-01', 'desconocido', ['desconocido']), false);
  assert.equal(kernel.authorize('CHX-01', 'registro.leer'), false);
  assert.equal(kernel.authorize('CHX-01', 'mision.ejecutar', ['mision.ejecutar']), false);
  assert.equal(kernel.authorize('CHX-13', 'registro.leer', ['registro.leer']), false);
  assert.equal(kernel.authorize('CHX-01', 'registro.leer', ['registro.leer']), true);
});
test('transiciones inválidas no modifican estado y ciclo válido funciona', () => {
  const { kernel, events } = fixture();
  assert.throws(() => kernel.transition('CHX-01', 'ocupado'));
  assert.equal(kernel.state('CHX-01'), 'registrado');
  kernel.transition('CHX-01', 'listo');
  kernel.transition('CHX-01', 'ocupado');
  kernel.transition('CHX-01', 'error');
  kernel.transition('CHX-01', 'registrado');
  assert.ok(events.some(e => e.kind === 'transicion' && e.outcome === 'denegado'));
});
test('suspensión global bloquea políticas, misiones y reactivación', () => {
  const { kernel } = fixture();
  kernel.transition('CHX-01', 'listo');
  kernel.suspend();
  for (const agent of AGENTS) assert.equal(kernel.state(agent.id), 'suspendido');
  assert.equal(kernel.authorize('CHX-01', 'registro.leer', ['registro.leer']), false);
  assert.throws(() => kernel.transition('CHX-01', 'registrado'));
  assert.throws(() => kernel.createMission({ id: 'CHXM-1', objective: 'Prueba', agentId: 'CHX-01', authorizedActions: [], status: 'propuesta' }));
});
test('misiones verificadas son propuestas inmutables y no conceden permisos', () => {
  const { kernel, events } = fixture();
  const input = { id: 'CHXM-1', objective: 'Prueba', agentId: 'CHX-01', authorizedActions: ['registro.leer'], status: 'propuesta' };
  const mission = kernel.createMission(input);
  input.authorizedActions.push('mision.ejecutar');
  assert.deepEqual(mission.authorizedActions, ['registro.leer']);
  assert.ok(Object.isFrozen(mission));
  kernel.transition('CHX-01', 'listo');
  assert.equal(kernel.authorize('CHX-01', 'registro.leer'), false);
  for (const value of [null, {}, { ...input, agentId: 'CHX-13' }, { ...input, objective: '' }, { ...input, authorizedActions: ['desconocido'] }, { ...input, status: 'completada' }]) assert.throws(() => kernel.createMission(value));
  assert.ok(events.some(e => e.kind === 'mision' && e.outcome === 'registrado'));
  assert.ok(events.some(e => e.kind === 'mision' && e.outcome === 'denegado'));
});
test('JSONL audita acciones relevantes sin copiar objetivos ni concesiones', () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-audit-'));
  try {
    const path = join(folder, 'events.jsonl');
    const kernel = new Kernel(new LocalAudit(path));
    kernel.diagnose();
    kernel.transition('CHX-01', 'listo');
    kernel.authorize('CHX-01', 'registro.leer', ['registro.leer']);
    kernel.createMission({ id: 'CHXM-1', objective: 'SECRETO_NO_LOG', agentId: 'CHX-01', authorizedActions: [], status: 'propuesta' });
    kernel.suspend();
    const raw = readFileSync(path, 'utf8');
    const events = raw.trim().split('\n').map(line => JSON.parse(line) as AuditEvent);
    assert.deepEqual(events.map(e => e.kind), ['diagnostico', 'transicion', 'politica', 'mision', 'suspension']);
    assert.equal(new Set(events.map(e => e.id)).size, 5);
    assert.ok(events.every(e => Number.isFinite(Date.parse(e.timestamp))));
    assert.equal(raw.includes('SECRETO_NO_LOG'), false);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
test('fallo de auditoría impide cambio de estado y autorización', () => {
  const sink: AuditSink = { record: () => { throw new Error('Disco no disponible'); } };
  const kernel = new Kernel(sink);
  assert.throws(() => kernel.transition('CHX-01', 'listo'));
  assert.equal(kernel.state('CHX-01'), 'registrado');
  assert.throws(() => kernel.authorize('CHX-01', 'registro.leer'));
  assert.throws(() => kernel.suspend());
  assert.equal(kernel.state('CHX-01'), 'suspendido');
});
test('CLI diagnostica, lista doce agentes y rechaza comandos desconocidos', () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-cli-'));
  const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
  try {
    const diagnosis = spawnSync(process.execPath, [cli, 'diagnostico'], { cwd: folder, encoding: 'utf8' });
    assert.equal(diagnosis.status, 0, diagnosis.stderr);
    assert.equal(JSON.parse(diagnosis.stdout).autonomousExecution, false);
    const agents = spawnSync(process.execPath, [cli, 'agentes'], { cwd: folder, encoding: 'utf8' });
    assert.equal(agents.status, 0, agents.stderr);
    assert.equal((agents.stdout.match(/CHX-\d{2}/g) ?? []).length, 12);
    const invalid = spawnSync(process.execPath, [cli, 'ejecutar'], { cwd: folder });
    assert.equal(invalid.status, 1);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
