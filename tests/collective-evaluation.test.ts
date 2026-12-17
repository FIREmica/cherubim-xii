import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executeCollectiveMission } from '../src/collective/engine.js';
import { ToolRegistry } from '../src/collective/tools.js';
import { planObjective } from '../src/collective/planner.js';
import {
  COLLECTIVE_EVALUATION_CASES,
  createCollectiveEvaluationReport,
  verifyCollectiveEvaluationReport,
  type CollectiveEvaluationObservation,
} from '../src/collective/evaluation.js';
import { digest } from '../src/genesis/model.js';

function syntheticRegistry() {
  const registry = new ToolRegistry();
  const agents: Record<string, string[]> = {
    'analyze-documents': ['CHX-11'],
    'search-local-information': ['CHX-11'],
    'query-memory': ['CHX-07'],
    'read-authorized-file': ['CHX-07', 'CHX-04', 'CHX-11'],
    'validate-results': ['CHX-03', 'CHX-12'],
    'generate-report': ['CHX-03'],
    'analyze-source': ['CHX-04', 'CHX-11'],
    'propose-improvement': ['CHX-12'],
    'diagnose-resources': ['CHX-10'],
    'process-data': ['CHX-10'],
  };
  for (const [id, allowedAgents] of Object.entries(agents)) {
    registry.register({
      id,
      permission: 'benchmark.' + id,
      agents: allowedAgents,
      maxInputBytes: 16_384,
      maxOutputBytes: 16_384,
      validate: () => true,
      run: (input, context) => {
        if (id === 'analyze-source') return { findings: [{ id: 'worker-error-visibility' }], sourceHash: digest('synthetic-source') };
        if (id === 'generate-report') {
          const body = '# Fixed oracle report\n' + context.missionId + '\n' + digest(input);
          return { path: 'var/console/reports/' + context.missionId + '.md', sha256: digest(body), bytes: Buffer.byteLength(body, 'utf8') };
        }
        if (id === 'propose-improvement') return { proposal: 'review-required', evidenceHash: String(input['evidenceHash'] ?? '') };
        return { toolId: id, missionId: context.missionId, inputHash: digest(input) };
      },
    });
  }
  return registry;
}

async function observations(): Promise<CollectiveEvaluationObservation[]> {
  const output: CollectiveEvaluationObservation[] = [];
  for (const item of COLLECTIVE_EVALUATION_CASES) {
    const plan = planObjective(item.objective, 'CHX008-BENCH-' + item.id.toUpperCase());
    const result = plan.executable
      ? await executeCollectiveMission(plan, process.cwd(), [], syntheticRegistry())
      : null;
    output.push({ caseId: item.id, plan, result, executionError: false });
  }
  return output;
}

test('fixed-oracle collective benchmark measures deterministic workflow, abstentions and provenance without inference', async () => {
  let networkCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => { networkCalls++; throw new Error('Network is forbidden in the benchmark'); }) as typeof fetch;
  try {
    const input = await observations();
    const report = createCollectiveEvaluationReport(input);
    assert.equal(report.cases, 5);
    assert.equal(report.executableCases, 3);
    assert.equal(report.plannerCorrect, 5);
    assert.equal(report.completedCases, 3);
    assert.equal(report.correctAbstentions, 2);
    assert.equal(report.falsePositives, 0);
    assert.equal(report.falseNegatives, 0);
    assert.equal(report.executionFailures, 0);
    assert.equal(report.taskCount, 9);
    assert.equal(report.coordinationMessages, 6);
    assert.equal(report.toolCalls, 19);
    assert.equal(report.evidenceHashCount, 19);
    assert.equal(report.modelCalls, 0);
    assert.equal(report.modelTokens, 0);
    assert.equal(report.noInference, true);
    assert.equal(report.superiorityDemonstrated, false);
    assert.equal(report.baseline, 'none');
    assert.equal(verifyCollectiveEvaluationReport(report), true);
    const second = createCollectiveEvaluationReport(await observations());
    assert.equal(second.reportHash, report.reportHash);
    assert.equal(networkCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('benchmark detects false-positive execution and invalid results without inflating success', async () => {
  const input = await observations();
  const diagnosis = input.find(item => item.caseId === 'diagnosis-001')!;
  const ambiguous = input.find(item => item.caseId === 'ambiguous-001')!;
  const falsePositive = input.map(item => item.caseId === 'ambiguous-001'
    ? { ...item, result: diagnosis.result }
    : item);
  const report = createCollectiveEvaluationReport(falsePositive);
  assert.equal(report.falsePositives, 1);
  assert.equal(report.correctAbstentions, 1);
  assert.equal(report.completedCases, 3);
  assert.equal(verifyCollectiveEvaluationReport(report), true);

  const invalid = input.map(item => item.caseId === 'diagnosis-001'
    ? { ...item, result: { ...diagnosis.result!, resultHash: 'f'.repeat(64) } }
    : item);
  const invalidReport = createCollectiveEvaluationReport(invalid);
  assert.equal(invalidReport.falseNegatives, 1);
  assert.equal(invalidReport.executionFailures, 1);
  assert.equal(invalidReport.completedCases, 2);
  assert.equal(verifyCollectiveEvaluationReport(invalidReport), true);
  assert.equal(ambiguous.result, null);
});

test('evaluation report rejects tampering, duplicate cases and missing oracle coverage', async () => {
  const input = await observations();
  const report = createCollectiveEvaluationReport(input);
  assert.equal(verifyCollectiveEvaluationReport({ ...report, toolCalls: report.toolCalls + 1 }), false);
  assert.throws(() => createCollectiveEvaluationReport([...input, input[0]!]));
  assert.throws(() => createCollectiveEvaluationReport(input.slice(1)));
});
