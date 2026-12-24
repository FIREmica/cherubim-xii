import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { runRepairTrial } from '../src/selfrepair/trial.js';
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'chx011-test-'));
  writeFileSync(join(root, 'package.json'), '{"scripts":{"verify":"exit 0"}}');
  writeFileSync(join(root, 'package-lock.json'), '{"name":"fixture","version":"1.0.0","lockfileVersion":3,"packages":{}}');
  mkdirSync(join(root, 'src'));
  const original = 'eval(value);';
  writeFileSync(join(root, 'src', 'sample.ts'), original);
  return { root, original, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test('exige aprobación humana ligada al hash exacto del candidato', () => {
  const f = fixture();
  try {
    assert.throws(() => runRepairTrial({
      repositoryRoot: f.root,
      candidate: { path: 'src/sample.ts', expectedSha256: hash(f.original), replacement: 'eval(value);' },
      language: 'typescript',
      humanApproval: { approved: true, candidateSha256: hash('different') },
    }), /aprobación/);
  } finally { f.cleanup(); }
});

test('rechaza candidato sin mejora sin crear ni ejecutar un workspace', () => {
  const f = fixture();
  try {
    const result = runRepairTrial({
      repositoryRoot: f.root,
      candidate: { path: 'src/sample.ts', expectedSha256: hash(f.original), replacement: f.original },
      language: 'typescript',
      humanApproval: { approved: true, candidateSha256: hash(f.original) },
      timeoutMs: 1_000,
    });
    assert.equal(result.status, 'sin_mejora');
    assert.equal(result.appliedToOriginal, false);
    assert.equal(result.originalPreserved, true);
    assert.equal(readFileSync(join(f.root, 'src', 'sample.ts'), 'utf8'), f.original);
  } finally { f.cleanup(); }
});

test('rechaza rutas no normalizadas, traversal y separadores alternativos', () => {
  const f = fixture();
  try {
    for (const path of [
      'src/../package.json',
      'src/./sample.ts',
      'src//sample.ts',
      'src\\sample.ts',
      'C:/outside.ts',
      '//server/share/outside.ts',
      'tests/../../outside.ts',
    ]) {
      assert.throws(() => runRepairTrial({
        repositoryRoot: f.root,
        candidate: { path, expectedSha256: hash(f.original), replacement: 'const value = 1;' },
        language: 'typescript',
        humanApproval: { approved: true, candidateSha256: hash('const value = 1;') },
      }), /Ruta/);
    }
  } finally { f.cleanup(); }
});

test('rechaza rutas fuera de src y tests', () => {
  const f = fixture();
  try {
    assert.throws(() => runRepairTrial({
      repositoryRoot: f.root,
      candidate: { path: 'docs/README.md', expectedSha256: hash('x'), replacement: 'y' },
      language: 'typescript',
      humanApproval: { approved: true, candidateSha256: hash('y') },
    }), /Ruta/);
  } finally { f.cleanup(); }
});
test('bloquea la ejecucion de candidatos mientras no exista sandbox OS verificado', () => {
  const f = fixture();
  try {
    const candidate = "throw new Error('candidate-code-must-not-run');";
    writeFileSync(join(f.root, 'src', 'sample.js'), 'eval(value);');
    writeFileSync(join(f.root, 'package.json'), '{"scripts":{"verify":"node src/sample.js"}}');
    const originalJs = readFileSync(join(f.root, 'src', 'sample.js'), 'utf8');
    const result = runRepairTrial({
      repositoryRoot: f.root,
      candidate: { path: 'src/sample.js', expectedSha256: hash(originalJs), replacement: candidate },
      language: 'javascript',
      humanApproval: { approved: true, candidateSha256: hash(candidate) },
      timeoutMs: 30_000,
    });
    assert.equal(result.plan.improved, true);
    assert.equal(result.status, 'error');
    assert.equal(result.installExitCode, null);
    assert.equal(result.verifyExitCode, null);
    assert.match(result.output, /sandbox de sistema operativo verificado/);
    assert.equal(result.originalPreserved, true);
    assert.equal(result.temporaryWorkspaceRemoved, true);
    assert.equal(result.appliedToOriginal, false);
    assert.equal(readFileSync(join(f.root, 'src', 'sample.js'), 'utf8'), originalJs);
  } finally { f.cleanup(); }
});
