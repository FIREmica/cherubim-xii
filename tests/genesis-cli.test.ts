import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = fileURLToPath(new URL('../src/genesis/cli.js', import.meta.url));
test('CLI separa preparar/autorizar/ejecutar, recupera y verifica evidencia reproducible sin red', () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-cli-genesis-'));
  // Node limita archivos/subprocesos; el preload instrumenta la ausencia de red.
  // El modelo de permisos Node 24 no ofrece aislamiento de red.
  const guard = fileURLToPath(new URL('./helpers/no-external.js', import.meta.url));
  const run = (command: string, root: string, ...args: string[]) => spawnSync(process.execPath, ['--permission', `--allow-fs-read=${folder}`, `--allow-fs-read=${fileURLToPath(new URL('../src', import.meta.url))}`, `--allow-fs-read=${guard}`, `--allow-fs-write=${folder}`, '--import', new URL('./helpers/no-external.js', import.meta.url).href, cli, command, root, ...args], { encoding: 'utf8' });
  try {
    const root = join(folder, 'run1');
    assert.equal(run('preparar', root).status, 0);
    assert.equal(run('preparar', root).status, 1); // No sobrescribe autoridad.
    assert.equal(run('ejecutar', root).status, 1);
    assert.equal(run('autorizar', root).status, 1); // Falta confirmación explícita.
    assert.equal(run('autorizar', root, '--confirmar', 'GENESIS-0001').status, 0);
    assert.equal(run('ejecutar', root, '--pasos', '3').status, 0);
    const complete = run('ejecutar', root);
    assert.equal(complete.status, 0, complete.stderr);
    const evidence = JSON.parse(readFileSync(join(root, 'evidence.json'), 'utf8'));
    assert.equal(evidence.report.status, 'completada');
    assert.equal(evidence.report.outputs.length, 12);
    assert.equal(run('verificar', root).status, 0);
    const root2 = join(folder, 'run2');
    assert.equal(run('preparar', root2).status, 0);
    assert.equal(run('autorizar', root2, '--confirmar', 'GENESIS-0001').status, 0);
    assert.equal(run('ejecutar', root2).status, 0);
    const evidence2 = JSON.parse(readFileSync(join(root2, 'evidence.json'), 'utf8'));
    assert.equal(evidence2.report.resultDigest, evidence.report.resultDigest);
    evidence.report.outputs[0].result.synthetic = false;
    writeFileSync(join(root, 'evidence.json'), JSON.stringify(evidence));
    assert.equal(run('verificar', root).status, 1);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test('CLI cancelación y revocación en otra invocación detienen el trabajo iniciado', () => {
  for (const control of ['cancelar', 'revocar']) {
    const root = mkdtempSync(join(tmpdir(), 'chx-cli-control-'));
    const run = (...args: string[]) => spawnSync(process.execPath, [cli, args[0]!, root, ...args.slice(1)], { encoding: 'utf8' });
    try {
      assert.equal(run('preparar').status, 0);
      assert.equal(run('autorizar', '--confirmar', 'GENESIS-0001').status, 0);
      assert.equal(run('ejecutar', '--pasos', '2').status, 0);
      assert.equal(run(control, '--confirmar', 'GENESIS-0001').status, 0);
      assert.equal(run('ejecutar').status, control === 'cancelar' ? 0 : 1);
      const evidence = JSON.parse(readFileSync(join(root, 'evidence.json'), 'utf8'));
      assert.equal(evidence.report.outputs.length, 2);
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
});

test('concesión transaccional recuperable aunque grant.json exista o desaparezca', () => {
  const root = mkdtempSync(join(tmpdir(), 'chx-grant-recovery-'));
  const run = (...args: string[]) => spawnSync(process.execPath, [cli, args[0]!, root, ...args.slice(1)], { encoding: 'utf8' });
  try {
    assert.equal(run('preparar').status, 0);
    writeFileSync(join(root, 'grant.json'), 'archivo previo no confiable');
    const authorized = run('autorizar', '--confirmar', 'GENESIS-0001');
    assert.equal(authorized.status, 0, authorized.stderr);
    assert.equal(run('ejecutar', '--pasos', '1').status, 0);
    assert.equal(run('cancelar', '--confirmar', 'GENESIS-0001').status, 0);
    const evidence = JSON.parse(readFileSync(join(root, 'evidence.json'), 'utf8'));
    assert.equal(evidence.report.status, 'cancelada');
    assert.ok(evidence.grant.signature);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
