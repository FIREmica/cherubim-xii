import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canonical, digest } from '../src/genesis/model.js';
import { AGENTS } from '../src/core/registry.js';
import { verifyCheckpoint } from '../src/custody/verify.js';
import type { SignedCheckpoint, MissionRecord } from '../src/custody/types.js';
const proof = JSON.parse(readFileSync(new URL('../../docs/evidence/CUSTODIA-0001.json', import.meta.url), 'utf8')) as { checkpoint: SignedCheckpoint; economy: { referenceBytes: number; minimalBytes: number; savedBytes: number } };
const root = readFileSync(new URL('../../docs/evidence/CUSTODIA_ROOT.public.pem', import.meta.url), 'utf8');
test('checkpoint CUSTODIA-0001 firmado, anclado, sin alteración ni rollback admitido', () => {
  assert.equal(verifyCheckpoint(proof.checkpoint, root, 152), true);
  assert.equal(verifyCheckpoint(proof.checkpoint, root, 153), false);
  const altered = structuredClone(proof.checkpoint); altered.payload.ledger.missions['CUSTODIA-0001-OK']!.revoked = true;
  assert.equal(verifyCheckpoint(altered, root, 152), false);
  assert.equal(verifyCheckpoint(proof.checkpoint, proof.checkpoint.payload.ledger.certificates[0]!.payload.publicKey, 152), false);
});
test('economía: referencia independiente recalcula bytes reales y conserva doce resultados', () => {
  const missions = proof.checkpoint.payload.ledger.missions;
  const minimal = missions['CUSTODIA-0001-ECO-A']!, reference = missions['CUSTODIA-0001-ECO-B']!;
  const bytes = (m: MissionRecord) => m.plan.tasks.reduce((sum, task, index) => {
    const outputs = m.outputs.slice(0, index);
    const context = m.plan.contextMode === 'minimal' ? { task, outputs: task.dependencies.map(d => outputs.find(o => o.taskId === d)!) } : { task, outputs, plan: m.plan, registry: AGENTS };
    return sum + Buffer.byteLength(canonical(context));
  }, 0);
  assert.equal(digest(minimal.outputs), digest(reference.outputs));
  assert.equal(bytes(minimal), proof.economy.minimalBytes); assert.equal(bytes(reference), proof.economy.referenceBytes);
  assert.equal(proof.economy.savedBytes, bytes(reference) - bytes(minimal));
  assert.ok(proof.economy.savedBytes > 0);
  assert.equal(minimal.metrics.modelTokens, 0); assert.equal(minimal.metrics.tokensSaved, null);
  assert.equal(minimal.metrics.cacheHits, 0); assert.equal(reference.metrics.cacheHits, 0);
});
