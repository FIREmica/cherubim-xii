import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { evaluateRepair } from '../src/selfrepair/evaluate.js';
import { diagnoseRepair } from '../src/selfrepair/diagnose.js';
import { scanSource } from '../src/eden/developer.js';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
test('propuesta reduce hallazgos sin ejecutar ni aprobar cambios', () => {
  const original = 'eval(userInput);';
  const result = evaluateRepair({ original, language: 'typescript', candidate: {
    path: 'src/example.ts', expectedSha256: sha(original), replacement: 'const result = userInput;',
  } });
  assert.equal(result.status, 'propuesta');
  assert.equal(result.improved, true);
  assert.equal(result.requiresHumanApproval, true);
  assert.equal(result.executable, false);
  assert.equal(result.candidateScan.counts.alto, 0);
  assert.deepEqual(result.regressions, []);
});
test('rechaza origen obsoleto y rutas fuera de alcance', () => {
  const original = 'const x = 1;';
  assert.throws(() => evaluateRepair({ original, language: 'typescript', candidate: {
    path: 'src/example.ts', expectedSha256: sha('otro'), replacement: 'const x = 2;',
  } }), /obsoleto/);
  assert.throws(() => evaluateRepair({ original, language: 'typescript', candidate: {
    path: '../CONSTITUTION.md', expectedSha256: sha(original), replacement: 'cambio',
  } }), /Ruta/);
});
test('el evaluador rechaza segmentos de ruta ambiguos o no normalizados', () => {
  const original = 'const x = 1;';
  for (const path of [
    'src/./example.ts',
    'src//example.ts',
    'src/../CONSTITUTION.ts',
    'src\\example.ts',
    'C:/outside.ts',
  ]) {
    assert.throws(() => evaluateRepair({
      original,
      language: 'typescript',
      candidate: { path, expectedSha256: sha(original), replacement: 'const x = 2;' },
    }), /Ruta/);
  }
});

test('no confunde cambio con mejora', () => {
  const original = 'const x = 1;';
  const result = evaluateRepair({ original, language: 'typescript', candidate: {
    path: 'tests/example.test.ts', expectedSha256: sha(original), replacement: 'eval(x);',
  } });
  assert.equal(result.status, 'propuesta');
  assert.equal(result.improved, false);
  assert.deepEqual(result.regressions, ['ejecucion_dinamica']);
});
test('sin cambios conserva resultado no ejecutable', () => {
  const original = 'const x = 1;';
  const result = evaluateRepair({ original, language: 'typescript', candidate: {
    path: 'src/example.ts', expectedSha256: sha(original), replacement: original,
  } });
  assert.equal(result.status, 'sin_cambios');
  assert.equal(result.improved, false);
  assert.deepEqual(result.regressions, []);
});

test('diagnóstico agrupa reglas, prioriza riesgos y no filtra extractos ni aplica parches', () => {
  const scan = scanSource({ code: [
    'const password = "sensitive-value";',
    'eval(userInput);',
    'eval(otherInput);',
    'console.log("debug");',
  ].join('\n'), language: 'typescript' });
  const diagnosis = diagnoseRepair(scan);
  assert.equal(diagnosis.status, 'requiere_atencion');
  assert.equal(diagnosis.actions[0]?.severity, 'critico');
  assert.equal(diagnosis.actions.find(action => action.rule === 'ejecucion_dinamica')?.occurrences, 2);
  assert.equal(diagnosis.actions.find(action => action.rule === 'ejecucion_dinamica')?.lines.length, 2);
  assert.equal(diagnosis.requiresHumanApproval, true);
  assert.equal(diagnosis.executable, false);
  assert.ok(diagnosis.actions.every(action => action.automaticChange === false && action.requiresHumanApproval));
  assert.doesNotMatch(JSON.stringify(diagnosis), /sensitive-value/);
});
test('diagnóstico sin hallazgos no certifica seguridad', () => {
  const diagnosis = diagnoseRepair(scanSource({ code: 'const value = 1;', language: 'typescript' }));
  assert.equal(diagnosis.status, 'sin_hallazgos');
  assert.match(diagnosis.summary, /no certifica seguridad/);
  assert.equal(diagnosis.actions.length, 0);
});
