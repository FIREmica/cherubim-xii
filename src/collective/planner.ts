import { createHash } from 'node:crypto';

export type MissionKind = 'diagnosis' | 'knowledge' | 'engineering';
export type PlannedTool =
  | 'read-authorized-file'
  | 'search-local-information'
  | 'analyze-documents'
  | 'analyze-source'
  | 'diagnose-resources'
  | 'process-data'
  | 'generate-report'
  | 'query-memory'
  | 'validate-results'
  | 'propose-improvement';

export interface PlannedTask {
  id: string;
  agentId: string;
  title: string;
  dependsOn: string[];
  tools: PlannedTool[];
}

export interface CollectivePlan {
  schema: 'CHX-COLLECTIVE-PLAN-1';
  missionId: string;
  objective: string;
  objectiveHash: string;
  kind: MissionKind | null;
  status: 'ready' | 'review-required';
  executable: boolean;
  summary: string;
  risk: 'low' | 'review';
  tasks: PlannedTask[];
  limits: {
    maxAgents: number;
    maxDepth: number;
    maxMessages: number;
    maxRetries: number;
    globalTokens: number;
    missionTokens: number;
    perAgentTokens: number;
    maxCalls: number;
  };
}

const words = (value: string) => value.normalize('NFKC').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu) ?? [];
const hash = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex');
const sets: Record<MissionKind, ReadonlySet<string>> = {
  diagnosis: new Set(['diagnosticar', 'diagnostico', 'diagnostic', 'diagnosis', 'recursos', 'resource', 'resources', 'equipo', 'computer', 'sistema', 'system', 'repositorio', 'repository']),
  knowledge: new Set(['documentacion', 'documentacion', 'documentation', 'documents', 'documentos', 'documento', 'knowledge', 'conocimiento', 'memoria', 'memory']),
  engineering: new Set(['codigo', 'code', 'deficiencia', 'defect', 'bug', 'fallo', 'mejora', 'improvement', 'propuesta', 'proposal', 'pruebas', 'tests', 'test']),
};
const reviewOnly = new Set(['deploy', 'despliegue', 'remoto', 'remotos', 'remote', 'externo', 'externos', 'external', 'shell', 'arbitrario', 'autonomamente', 'automaticamente', 'fuera']);

function tasksFor(kind: MissionKind): PlannedTask[] {
  if (kind === 'diagnosis') return [
    { id: 'diagnosis-resources', agentId: 'CHX-10', title: 'Diagnóstico determinista del equipo', dependsOn: [], tools: ['diagnose-resources', 'process-data'] },
    { id: 'diagnosis-repository', agentId: 'CHX-11', title: 'Inspección de archivos autorizados', dependsOn: [], tools: ['read-authorized-file', 'search-local-information', 'analyze-source'] },
    { id: 'diagnosis-validation', agentId: 'CHX-03', title: 'Validación cruzada de hallazgos', dependsOn: ['diagnosis-resources', 'diagnosis-repository'], tools: ['validate-results', 'generate-report'] },
  ];
  if (kind === 'knowledge') return [
    { id: 'knowledge-documents', agentId: 'CHX-11', title: 'Análisis de documentación autorizada', dependsOn: [], tools: ['analyze-documents', 'search-local-information'] },
    { id: 'knowledge-memory', agentId: 'CHX-07', title: 'Consulta de memoria colectiva', dependsOn: [], tools: ['query-memory', 'read-authorized-file'] },
    { id: 'knowledge-validation', agentId: 'CHX-03', title: 'Validación de procedencia y consistencia', dependsOn: ['knowledge-documents', 'knowledge-memory'], tools: ['validate-results', 'generate-report'] },
  ];
  return [
    { id: 'engineering-analysis', agentId: 'CHX-04', title: 'Análisis de código fuente', dependsOn: [], tools: ['analyze-source', 'read-authorized-file'] },
    { id: 'engineering-proposal', agentId: 'CHX-12', title: 'Propuesta aislada de mejora', dependsOn: ['engineering-analysis'], tools: ['propose-improvement', 'validate-results'] },
    { id: 'engineering-validation', agentId: 'CHX-03', title: 'Verificación de evidencia y límites', dependsOn: ['engineering-analysis', 'engineering-proposal'], tools: ['validate-results', 'generate-report'] },
  ];
}

export function planObjective(objective: string, missionId = 'CHX008-PROPOSAL'): CollectivePlan {
  if (typeof objective !== 'string' || Buffer.byteLength(objective, 'utf8') < 10 || Buffer.byteLength(objective, 'utf8') > 2048) {
    throw new TypeError('El objetivo debe tener entre 10 y 2048 bytes UTF-8');
  }
  if (!/^CHX008-[A-Z0-9-]{1,60}$/.test(missionId)) throw new TypeError('Identificador de misión inválido');
  const objectiveWords = words(objective);
  const found = (Object.keys(sets) as MissionKind[]).filter(kind => objectiveWords.some(word => sets[kind].has(word)));
  const requiresReview = objectiveWords.some(word => reviewOnly.has(word));
  const kind = found.length === 1 && !requiresReview ? found[0]! : null;
  const executable = kind !== null;
  const plan: CollectivePlan = {
    schema: 'CHX-COLLECTIVE-PLAN-1',
    missionId,
    objective,
    objectiveHash: hash(objective),
    kind,
    status: executable ? 'ready' : 'review-required',
    executable,
    summary: kind === 'diagnosis'
      ? 'Diagnóstico local de recursos y estado del repositorio.'
      : kind === 'knowledge'
        ? 'Análisis de documentación autorizada y consulta de memoria colectiva.'
        : kind === 'engineering'
          ? 'Análisis estático y propuesta revisable, sin modificar código.'
          : 'Objetivo no reconocido o ambiguo; requiere revisión humana y no es ejecutable.',
    risk: executable ? 'low' : 'review',
    tasks: kind ? tasksFor(kind) : [],
    limits: { maxAgents: 4, maxDepth: 2, maxMessages: 6, maxRetries: 0, globalTokens: 3000, missionTokens: 960, perAgentTokens: 320, maxCalls: 9 },
  };
  if (!validatePlan(plan)) throw new Error('El plan generado no satisface las invariantes');
  return plan;
}

export function validatePlan(plan: CollectivePlan): boolean {
  try {
    if (!plan || plan.schema !== 'CHX-COLLECTIVE-PLAN-1' || !/^CHX008-[A-Z0-9-]{1,60}$/.test(plan.missionId)) return false;
    if (typeof plan.objective !== 'string' || Buffer.byteLength(plan.objective, 'utf8') < 10 || Buffer.byteLength(plan.objective, 'utf8') > 2048 || hash(plan.objective) !== plan.objectiveHash) return false;
    const expected = plan.kind ? tasksFor(plan.kind) : [];
    if (JSON.stringify(plan.tasks) !== JSON.stringify(expected)) return false;
    if (plan.executable !== (plan.kind !== null) || plan.status !== (plan.executable ? 'ready' : 'review-required') || plan.risk !== (plan.executable ? 'low' : 'review')) return false;
    if (JSON.stringify(plan.limits) !== JSON.stringify({ maxAgents: 4, maxDepth: 2, maxMessages: 6, maxRetries: 0, globalTokens: 3000, missionTokens: 960, perAgentTokens: 320, maxCalls: 9 })) return false;
    if (plan.kind === null) return plan.tasks.length === 0;
    if (!['diagnosis', 'knowledge', 'engineering'].includes(plan.kind) || plan.tasks.length > plan.limits.maxAgents || new Set(plan.tasks.map(task => task.id)).size !== plan.tasks.length) return false;
    const taskIds = new Set(plan.tasks.map(task => task.id));
    for (const task of plan.tasks) {
      if (!/^CHX-(0[1-9]|1[0-2])$/.test(task.agentId) || !task.id || !task.title || task.dependsOn.some(id => !taskIds.has(id) || id === task.id)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
