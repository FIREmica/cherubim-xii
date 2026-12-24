import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { verifySigned, digest } from '../src/genesis/model.js';
import { planObjective, validatePlan, type CollectivePlan } from '../src/collective/planner.js';
import { createToolRegistry } from '../src/collective/tools.js';
import { executeCollectiveMission, verifyCollectiveExecution } from '../src/collective/engine.js';
import { verifyAIProof } from '../src/conscience/rules.js';

test('objective routing is deterministic, minimal, bounded and rejects ambiguity', () => {
  const diagnosis = planObjective('Diagnosticar recursos del equipo y el estado del repositorio');
  assert.equal(diagnosis.kind, 'diagnosis');
  assert.deepEqual(diagnosis.tasks.map(task => task.agentId), ['CHX-10', 'CHX-11', 'CHX-03']);
  assert.deepEqual(diagnosis.tasks[2]?.dependsOn, ['diagnosis-resources', 'diagnosis-repository']);
  assert.equal(diagnosis.limits.maxDepth, 2);
  assert.equal(diagnosis.limits.maxMessages, 6);

  const knowledge = planObjective('Analizar documentación autorizada y guardar conocimiento validado');
  assert.equal(knowledge.kind, 'knowledge');
  assert.deepEqual(knowledge.tasks.map(task => task.agentId), ['CHX-11', 'CHX-07', 'CHX-03']);

  const engineering = planObjective('Detectar una deficiencia del código, proponer una mejora y verificarla');
  assert.equal(engineering.kind, 'engineering');
  assert.deepEqual(engineering.tasks.map(task => task.agentId), ['CHX-04', 'CHX-12', 'CHX-03']);
  assert.equal(validatePlan(engineering), true);

  const unknown = planObjective('Conecta el repositorio a servicios remotos y despliega automáticamente');
  assert.equal(unknown.kind, null);
  assert.equal(unknown.status, 'review-required');
  assert.equal(unknown.executable, false);
  assert.equal(validatePlan(unknown), true);
});

test('planner rejects oversized input and malformed or unbounded plans', () => {
  assert.throws(() => planObjective('x'.repeat(2049)));
  const valid = planObjective('Analizar documentación del proyecto');
  const altered = structuredClone(valid) as CollectivePlan;
  altered.limits.maxMessages = 1000;
  assert.equal(validatePlan(altered), false);
});

test('tool registry denies unknown tools and records only hashes in its audit trail', async () => {
  const registry = createToolRegistry();
  const context = { repository: process.cwd(), missionId: 'CHX008-TEST', reportDirectory: 'var/console/reports', memory: [] };
  await assert.rejects(registry.execute('shell', 'CHX-05', {}, context));

  const result = await registry.execute('diagnose-resources', 'CHX-10', {}, context);
  assert.equal(result.audit.toolId, 'diagnose-resources');
  assert.equal(result.audit.allowed, true);
  assert.match(result.audit.inputHash, /^[a-f0-9]{64}$/);
  assert.ok(result.audit.outputHash);
  assert.match(result.audit.outputHash, /^[a-f0-9]{64}$/);
  assert.equal('input' in result.audit, false);
  assert.equal('output' in result.audit, false);
});

test('tool registry enforces per-agent capability and safe math input', async () => {
  const registry = createToolRegistry();
  const context = { repository: process.cwd(), missionId: 'CHX008-TEST', reportDirectory: 'var/console/reports', memory: [] };
  await assert.rejects(registry.execute('diagnose-resources', 'CHX-04', {}, context));
  const result = await registry.execute('process-data', 'CHX-12', { operation: 'mean', values: [2, 4, 6] }, context);
  assert.deepEqual(result.output, { value: 4, count: 3 });
  await assert.rejects(registry.execute('process-data', 'CHX-12', { operation: 'execute', values: [1] }, context));
});

test('all three mission pipelines use real tools, bounded collaboration and verifiable reports', async () => {
  const root = process.cwd();
  for (const [kind, objective] of [
    ['diagnosis', 'Diagnosticar recursos del equipo y el estado del repositorio'],
    ['knowledge', 'Analizar documentación autorizada y guardar conocimiento validado'],
    ['engineering', 'Detectar una deficiencia del código, proponer una mejora y verificarla'],
  ] as const) {
    const missionId = `CHX008-TEST-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
    const plan = planObjective(objective, missionId);
    const reportPath = join(root, 'var', 'console', 'reports', `${missionId}.md`);
    let proposalPath: string | undefined;
    try {
      assert.equal(plan.kind, kind);
      const result = await executeCollectiveMission(plan, root);
      assert.equal(verifyCollectiveExecution(plan, result), true);
      assert.equal(result.tasks.length, 3);
      assert.ok(result.messages.length <= plan.limits.maxMessages);
      assert.ok(result.tasks.every(task => task.tools.length > 0 && task.tools.every(tool => tool.audit.allowed)));
      assert.equal(result.model.tokens, 0);
      assert.equal(existsSync(reportPath), true);
      if (kind === 'engineering') {
        assert.ok(result.tasks.some(task => task.tools.some(tool => tool.id === 'propose-improvement')));
        assert.ok(result.tasks.some(task => task.tools.some(tool => tool.id === 'validate-results' && !!tool.output && typeof tool.output === 'object' && 'tests' in tool.output)));
        const proposal = result.tasks.flatMap(task => task.tools).find(tool => tool.id === 'propose-improvement')?.output as {patch?:{path:string}};
        assert.ok(proposal?.patch?.path);
        const patchPath = join(root, proposal.patch.path);
        proposalPath = patchPath;
        const patchText = readFileSync(patchPath, 'utf8');
        assert.match(patchText, /^diff --git a\/src\/operation\/runtime\.ts b\/src\/operation\/runtime\.ts/m);
        assert.match(patchText, /worker-stderr/);
        assert.match(patchText, /get exitCode\(\)/);
        assert.match(patchText, /get signalCode\(\)/);
        const applyCheck = spawnSync('git', ['apply', '--check', '--', proposal.patch.path], { cwd: root, encoding: 'utf8' });
        assert.equal(applyCheck.status, 0, applyCheck.stderr || 'Generated patch is not applicable');
        const sourceStatus = spawnSync('git', ['status', '--porcelain', '--', 'src/operation/runtime.ts'], { cwd: root, encoding: 'utf8' });
        assert.equal(sourceStatus.stdout.trim(), '', 'Proposal must not modify the source worktree');
      }
    } finally {
      if (proposalPath && existsSync(proposalPath)) unlinkSync(proposalPath);
      if (existsSync(reportPath)) unlinkSync(reportPath);
    }
  }
});

test('CHX-008 live evidence is signed, stopped, bounded and accounts exactly three calls', () => {
  assert.ok(existsSync('docs/evidence/CHX008-LIVE-0001.json') && existsSync('docs/evidence/CHX008_LIVE_ROOT.public.pem'));
  const proof = JSON.parse(readFileSync('docs/evidence/CHX008-LIVE-0001.json', 'utf8'));
  const key = readFileSync('docs/evidence/CHX008_LIVE_ROOT.public.pem', 'utf8');
  assert.equal(verifyAIProof(proof, key), true);
  const calls = Object.values(proof.payload.state.calls) as {status:string;usage:{inputTokens:number;outputTokens:number}}[];
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.status === 'completed'));
  const knownTokens = calls.reduce((sum, call) => sum + call.usage.inputTokens + call.usage.outputTokens, 0);
  assert.equal(knownTokens, 514);
  assert.ok(knownTokens <= proof.payload.state.policy.payload.globalTokens);
  assert.equal(proof.payload.metadata.serverStopped, true);
  assert.equal(proof.payload.metadata.runError, null);
});

test('CHX-008-R live console evidence is signed and bounded by the remaining phase ceiling', () => {
  assert.ok(existsSync('docs/evidence/CHX008-CONSOLIDATION-LIVE-0001.json') && existsSync('docs/evidence/CHX008_CONSOLIDATION_ROOT.public.pem'));
  const proof = JSON.parse(readFileSync('docs/evidence/CHX008-CONSOLIDATION-LIVE-0001.json', 'utf8'));
  const key = readFileSync('docs/evidence/CHX008_CONSOLIDATION_ROOT.public.pem', 'utf8');
  assert.equal(verifyAIProof(proof, key), true);
  const calls = Object.values(proof.payload.state.calls) as {status:string;usage:{inputTokens:number;outputTokens:number}}[];
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.status === 'completed'));
  const knownTokens = calls.reduce((sum, call) => sum + call.usage.inputTokens + call.usage.outputTokens, 0);
  assert.equal(knownTokens, 563);
  assert.ok(514 + knownTokens <= 3000);
  assert.equal(proof.payload.metadata.order, 'CHX-008-R');
  assert.equal(proof.payload.metadata.serverStopped, true);
});

test('CHX-008 collective knowledge is reviewed, sourced and admitted with a human signature', () => {
  assert.ok(existsSync('docs/evidence/CHX008-KNOWLEDGE-ADMISSION.json') && existsSync('docs/evidence/CHX008_KNOWLEDGE_ROOT.public.pem'));
  const admission = JSON.parse(readFileSync('docs/evidence/CHX008-KNOWLEDGE-ADMISSION.json', 'utf8'));
  const key = readFileSync('docs/evidence/CHX008_KNOWLEDGE_ROOT.public.pem', 'utf8');
  const record = admission.record;
  assert.equal(record.status, 'valid');
  assert.equal(record.confidence, 'reviewed');
  assert.equal(record.scope, 'collective');
  assert.equal(record.owner, 'CHX-11');
  assert.equal(record.source.id, 'CHX008-LIVE-0001');
  assert.match(record.source.digest, /^[a-f0-9]{64}$/);
  assert.equal(record.source.digest, digest(readFileSync('docs/evidence/CHX008-LIVE-0001.json')));
  assert.doesNotThrow(() => verifySigned(record.admission, key));
  assert.equal(record.admission.payload.confidence, 'reviewed');
  assert.equal(record.admission.payload.id, record.id);
  assert.equal(record.admission.payload.version, record.version);
  assert.equal(record.admission.payload.contentHash, digest({
    id: record.id,
    version: record.version,
    scope: record.scope,
    owner: record.owner,
    missionId: record.missionId,
    readers: record.readers,
    fact: record.fact,
    source: record.source,
    expiresAt: record.expiresAt,
    semanticHash: record.semanticHash,
  }));
});
