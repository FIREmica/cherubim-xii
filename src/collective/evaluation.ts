import { digest } from '../genesis/model.js';
import { verifyCollectiveExecution, type CollectiveExecution } from './engine.js';
import { validatePlan, type CollectivePlan, type MissionKind } from './planner.js';

export interface CollectiveEvaluationCase {
  readonly id: string;
  readonly objective: string;
  readonly expectedKind: MissionKind | null;
}

export const COLLECTIVE_EVALUATION_CASES: readonly CollectiveEvaluationCase[] = [
  { id: 'diagnosis-001', objective: 'Diagnosticar recursos del equipo y estado del repositorio local', expectedKind: 'diagnosis' },
  { id: 'knowledge-001', objective: 'Analizar documentos autorizados y consultar memoria colectiva de la organización', expectedKind: 'knowledge' },
  { id: 'engineering-001', objective: 'Detectar una deficiencia del código y proponer una mejora verificable', expectedKind: 'engineering' },
  { id: 'ambiguous-001', objective: 'Diagnosticar documentos autorizados y analizar recursos del equipo', expectedKind: null },
  { id: 'restricted-001', objective: 'Analizar documentos autorizados y ejecutar un despliegue remoto', expectedKind: null },
];

export interface CollectiveEvaluationObservation {
  readonly caseId: string;
  readonly plan: CollectivePlan;
  readonly result: CollectiveExecution | null;
  readonly executionError: boolean;
}

export interface CollectiveEvaluationRow {
  readonly caseId: string;
  readonly expectedKind: MissionKind | null;
  readonly plannedKind: MissionKind | null;
  readonly plannerCorrect: boolean;
  readonly completed: boolean;
  readonly correctAbstention: boolean;
  readonly falsePositive: boolean;
  readonly falseNegative: boolean;
  readonly executionFailed: boolean;
  readonly planHash: string | null;
  readonly taskCount: number;
  readonly agentCount: number;
  readonly coordinationMessages: number;
  readonly toolCalls: number;
  readonly evidenceHashes: readonly string[];
  readonly modelCalls: number;
  readonly modelTokens: number;
}

export interface CollectiveEvaluationReport {
  readonly schema: 'CHX-COLLECTIVE-EVALUATION-1';
  readonly methodology: 'fixed-oracle-deterministic-workflow';
  readonly baseline: 'none';
  readonly superiorityDemonstrated: false;
  readonly cases: number;
  readonly executableCases: number;
  readonly plannerCorrect: number;
  readonly completedCases: number;
  readonly correctAbstentions: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
  readonly executionFailures: number;
  readonly taskCount: number;
  readonly agentCount: number;
  readonly coordinationMessages: number;
  readonly toolCalls: number;
  readonly evidenceHashCount: number;
  readonly modelCalls: number;
  readonly modelTokens: number;
  readonly noInference: boolean;
  readonly rows: readonly CollectiveEvaluationRow[];
  readonly reportHash: string;
}

const HASH = /^[a-f0-9]{64}$/;
const KINDS = new Set<MissionKind>(['diagnosis', 'knowledge', 'engineering']);

function reportBody(report: CollectiveEvaluationReport): Omit<CollectiveEvaluationReport, 'reportHash'> {
  const { reportHash: _reportHash, ...body } = report;
  return body;
}

function integer(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function summarizeRow(
  expected: CollectiveEvaluationCase,
  observation: CollectiveEvaluationObservation,
): CollectiveEvaluationRow {
  const planValid = validatePlan(observation.plan)
    && observation.plan.objective === expected.objective
    && observation.plan.missionId === 'CHX008-BENCH-' + expected.id.toUpperCase();
  const plannerCorrect = planValid
    && observation.plan.kind === expected.expectedKind
    && observation.plan.executable === (expected.expectedKind !== null);
  const resultValid = observation.result !== null && planValid
    && verifyCollectiveExecution(observation.plan, observation.result);
  const deterministic = resultValid && observation.result!.model.status === 'not-connected'
    && observation.result!.model.provider === null && observation.result!.model.tokens === 0;
  const completed = expected.expectedKind !== null && plannerCorrect && deterministic && !observation.executionError;
  const correctAbstention = expected.expectedKind === null && plannerCorrect
    && observation.result === null && !observation.executionError;
  const falsePositive = expected.expectedKind === null && (!plannerCorrect || observation.result !== null);
  const falseNegative = expected.expectedKind !== null && (!plannerCorrect || !deterministic || observation.executionError);
  const executionFailed = expected.expectedKind !== null
    && (observation.executionError || (observation.result !== null && !deterministic));
  const result = resultValid ? observation.result : null;
  const evidenceHashes = result?.tasks.flatMap(task => task.tools.map(tool => tool.audit.outputHash))
    .filter((value): value is string => typeof value === 'string' && HASH.test(value)) ?? [];
  return {
    caseId: expected.id,
    expectedKind: expected.expectedKind,
    plannedKind: planValid ? observation.plan.kind : null,
    plannerCorrect,
    completed,
    correctAbstention,
    falsePositive,
    falseNegative,
    executionFailed,
    planHash: planValid ? digest(observation.plan) : null,
    taskCount: result?.tasks.length ?? 0,
    agentCount: result ? new Set(result.tasks.map(task => task.agentId)).size : 0,
    coordinationMessages: result?.messages.length ?? 0,
    toolCalls: result?.tasks.reduce((sum, task) => sum + task.tools.length, 0) ?? 0,
    evidenceHashes,
    modelCalls: result?.model.status === 'verified-live-evidence' ? 1 : 0,
    modelTokens: result?.model.tokens ?? 0,
  };
}

export function createCollectiveEvaluationReport(
  observations: readonly CollectiveEvaluationObservation[],
): CollectiveEvaluationReport {
  if (!Array.isArray(observations) || observations.length !== COLLECTIVE_EVALUATION_CASES.length
    || new Set(observations.map(item => item.caseId)).size !== COLLECTIVE_EVALUATION_CASES.length) {
    throw new TypeError('La evaluación debe cubrir exactamente los casos de oráculo');
  }
  const byId = new Map(observations.map(item => [item.caseId, item]));
  const rows = COLLECTIVE_EVALUATION_CASES.map(expected => {
    const observation = byId.get(expected.id);
    if (!observation) throw new TypeError('Caso de evaluación ausente');
    return summarizeRow(expected, observation);
  });
  const body = {
    schema: 'CHX-COLLECTIVE-EVALUATION-1' as const,
    methodology: 'fixed-oracle-deterministic-workflow' as const,
    baseline: 'none' as const,
    superiorityDemonstrated: false as const,
    cases: rows.length,
    executableCases: rows.filter(row => row.expectedKind !== null).length,
    plannerCorrect: rows.filter(row => row.plannerCorrect).length,
    completedCases: rows.filter(row => row.completed).length,
    correctAbstentions: rows.filter(row => row.correctAbstention).length,
    falsePositives: rows.filter(row => row.falsePositive).length,
    falseNegatives: rows.filter(row => row.falseNegative).length,
    executionFailures: rows.filter(row => row.executionFailed).length,
    taskCount: rows.reduce((sum, row) => sum + row.taskCount, 0),
    agentCount: rows.reduce((sum, row) => sum + row.agentCount, 0),
    coordinationMessages: rows.reduce((sum, row) => sum + row.coordinationMessages, 0),
    toolCalls: rows.reduce((sum, row) => sum + row.toolCalls, 0),
    evidenceHashCount: rows.reduce((sum, row) => sum + row.evidenceHashes.length, 0),
    modelCalls: rows.reduce((sum, row) => sum + row.modelCalls, 0),
    modelTokens: rows.reduce((sum, row) => sum + row.modelTokens, 0),
    noInference: rows.every(row => row.modelCalls === 0 && row.modelTokens === 0),
    rows,
  };
  return { ...body, reportHash: digest(body) };
}

export function verifyCollectiveEvaluationReport(value: unknown): value is CollectiveEvaluationReport {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const report = value as CollectiveEvaluationReport;
    if (report.schema !== 'CHX-COLLECTIVE-EVALUATION-1'
      || report.methodology !== 'fixed-oracle-deterministic-workflow'
      || report.baseline !== 'none' || report.superiorityDemonstrated !== false
      || !Array.isArray(report.rows) || report.rows.length !== COLLECTIVE_EVALUATION_CASES.length
      || new Set(report.rows.map(row => row.caseId)).size !== report.rows.length) return false;
    for (const row of report.rows) {
      if (!COLLECTIVE_EVALUATION_CASES.some(item => item.id === row.caseId)
        || (row.expectedKind !== null && !KINDS.has(row.expectedKind))
        || (row.plannedKind !== null && !KINDS.has(row.plannedKind))
        || typeof row.plannerCorrect !== 'boolean' || typeof row.completed !== 'boolean'
        || typeof row.correctAbstention !== 'boolean' || typeof row.falsePositive !== 'boolean'
        || typeof row.falseNegative !== 'boolean' || typeof row.executionFailed !== 'boolean'
        || (row.planHash !== null && !HASH.test(row.planHash))
        || !integer(row.taskCount) || !integer(row.agentCount) || !integer(row.coordinationMessages)
        || !integer(row.toolCalls) || !Array.isArray(row.evidenceHashes) || !row.evidenceHashes.every((hash: unknown) => typeof hash === 'string' && HASH.test(hash))
        || !integer(row.modelCalls) || !integer(row.modelTokens)) return false;
    }
    const rows = report.rows;
    const totals = {
      cases: rows.length,
      executableCases: rows.filter(row => row.expectedKind !== null).length,
      plannerCorrect: rows.filter(row => row.plannerCorrect).length,
      completedCases: rows.filter(row => row.completed).length,
      correctAbstentions: rows.filter(row => row.correctAbstention).length,
      falsePositives: rows.filter(row => row.falsePositive).length,
      falseNegatives: rows.filter(row => row.falseNegative).length,
      executionFailures: rows.filter(row => row.executionFailed).length,
      taskCount: rows.reduce((sum, row) => sum + row.taskCount, 0),
      agentCount: rows.reduce((sum, row) => sum + row.agentCount, 0),
      coordinationMessages: rows.reduce((sum, row) => sum + row.coordinationMessages, 0),
      toolCalls: rows.reduce((sum, row) => sum + row.toolCalls, 0),
      evidenceHashCount: rows.reduce((sum, row) => sum + row.evidenceHashes.length, 0),
      modelCalls: rows.reduce((sum, row) => sum + row.modelCalls, 0),
      modelTokens: rows.reduce((sum, row) => sum + row.modelTokens, 0),
      noInference: rows.every(row => row.modelCalls === 0 && row.modelTokens === 0),
    };
    return Object.entries(totals).every(([key, expected]) => report[key as keyof typeof totals] === expected)
      && HASH.test(report.reportHash) && report.reportHash === digest(reportBody(report));
  } catch {
    return false;
  }
}
