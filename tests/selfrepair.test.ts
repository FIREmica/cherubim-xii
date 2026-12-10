import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { evaluateRepair } from '../src/selfrepair/evaluate.js';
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
test('no confunde cambio con mejora', () => {
  const original = 'const x = 1;';
  const result = evaluateRepair({ original, language: 'typescript', candidate: {
    path: 'tests/example.test.ts', expectedSha256: sha(original), replacement: 'eval(x);',
  } });
  assert.equal(result.status, 'propuesta');
  assert.equal(result.improved, false);
});
test('sin cambios conserva resultado no ejecutable', () => {
  const original = 'const x = 1;';
  const result = evaluateRepair({ original, language: 'typescript', candidate: {
    path: 'src/example.ts', expectedSha256: sha(original), replacement: original,
  } });
  assert.equal(result.status, 'sin_cambios');
  assert.equal(result.improved, false);
});
