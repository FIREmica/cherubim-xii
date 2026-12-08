import { digest } from '../genesis/model.js';
import { planObjective, validatePlan, type CollectivePlan, type PlannedTask, type PlannedTool } from './planner.js';
import { createToolRegistry, type CollectiveMemoryFact, type ToolAudit, type ToolContext, type ToolRegistry } from './tools.js';

export interface AgentTaskResult {
  taskId: string;
  agentId: string;
  status: 'completed';
  dependencies: string[];
  tools: { id: string; output: unknown; audit: ToolAudit }[];
  resultHash: string;
}

export interface CollaborationMessage {
  id: string;
  from: string;
  to: string;
  dependency: string;
  payloadHash: string;
}

export interface CollectiveExecution {
  schema: 'CHX-COLLECTIVE-RESULT-1';
  missionId: string;
  planHash: string;
  tasks: AgentTaskResult[];
  messages: CollaborationMessage[];
  report: { path: string; sha256: string; bytes: number };
  model: {
    status: 'not-connected' | 'verified-live-evidence';
    provider: null | 'llama-cpp';
    tokens: number;
    evidence?: string;
  };
  resultHash: string;
}

interface ToolInvocation {
  id: PlannedTool;
  input: Record<string, unknown>;
}

function invocations(task: PlannedTask, plan: CollectivePlan, prior: Map<string, AgentTaskResult>): ToolInvocation[] {
  if (task.id === 'diagnosis-resources') return [
    { id: 'diagnose-resources', input: {} },
    { id: 'process-data', input: { operation: 'mean', values: [1, 2, 3] } },
  ];
  if (task.id === 'diagnosis-repository') return [
    { id: 'read-authorized-file', input: { path: 'package.json' } },
    { id: 'analyze-source', input: { path: plan.missionId.startsWith('CHX008-ALBEDRIO-') ? 'src/operation/runtime.ts' : 'src/operation/tasks.ts' } },
  ];
  if (task.id === 'knowledge-documents') return [
    { id: 'analyze-documents', input: { paths: ['docs/ARCHITECTURE.md', 'docs/SECURITY_MODEL.md', 'docs/MEMORY_SYSTEM.md'] } },
    { id: 'search-local-information', input: { query: 'memoria colectiva permiso', paths: ['docs/ARCHITECTURE.md', 'docs/SECURITY_MODEL.md', 'docs/MEMORY_SYSTEM.md'] } },
  ];
  if (task.id === 'knowledge-memory') return [
    { id: 'query-memory', input: { query: 'proyecto' } },
    { id: 'read-authorized-file', input: { path: 'docs/MEMORY_SYSTEM.md' } },
  ];
  if (task.id === 'engineering-analysis') return [
    { id: 'analyze-source', input: { path: 'src/operation/runtime.ts' } },
    { id: 'read-authorized-file', input: { path: 'src/operation/runtime.ts' } },
  ];
  if (task.id === 'engineering-proposal') {
    const analysis = prior.get('engineering-analysis');
    const analysisTool = analysis?.tools.find(tool => tool.id === 'analyze-source');
    const findings = analysisTool?.output && typeof analysisTool.output === 'object' && 'findings' in analysisTool.output
      ? analysisTool.output.findings
      : undefined;
    if (!Array.isArray(findings) || !findings.some(item => !!item && typeof item === 'object' && 'id' in item && item.id === 'worker-error-visibility')) {
      throw new Error('No se confirmó una deficiencia verificable para la propuesta');
    }
    const sourceAudit = analysisTool?.audit;
    if (!sourceAudit?.outputHash) throw new Error('No existe evidencia para proponer una mejora');
    return [{
      id: 'propose-improvement',
      input: { findingId: 'worker-error-visibility', evidenceHash: sourceAudit.outputHash, proposal: 'Exponer en la consola una categoría de error y el código de salida del trabajador, sin guardar texto de stderr ni objetivos.' },
    }];
  }
  if (task.id.endsWith('-validation')) {
    const evidence = task.dependsOn.flatMap(id => {
      const taskResult = prior.get(id);
      return taskResult?.tools.flatMap(tool => tool.audit.outputHash ? [{ id: `${id}-${tool.id}`, sha256: tool.audit.outputHash }] : []) ?? [];
    });
    const proposal = prior.get('engineering-proposal');
    if (proposal) {
      const tool = proposal.tools.find(item => item.id === 'propose-improvement');
      if (tool?.audit.outputHash) evidence.push({ id: 'engineering-proposal', sha256: tool.audit.outputHash });
    }
    return [
      { id: 'validate-results', input: { evidence, suite: plan.kind === 'engineering' ? 'operation' : null } },
      { id: 'generate-report', input: { title: `Informe ${plan.kind} ${plan.missionId}`, body: JSON.stringify({
        planHash: digest(plan),
        tasks: task.dependsOn.map(id => {
          const dependency = prior.get(id);
          return {
            taskId: id,
            agentId: dependency?.agentId,
            resultHash: dependency?.resultHash,
            tools: dependency?.tools.map(tool => ({
              id: tool.id,
              output: tool.id === 'read-authorized-file' && tool.output && typeof tool.output === 'object'
                ? Object.fromEntries(Object.entries(tool.output).filter(([key]) => key !== 'text'))
                : tool.output,
            })),
          };
        }),
        evidence,
      }) } },
    ];
  }
  throw new Error('Tarea colectiva fuera de alcance');
}

export async function executeCollectiveMission(
  plan: CollectivePlan,
  repository: string,
  memory: readonly CollectiveMemoryFact[] = [],
  registry: ToolRegistry = createToolRegistry(),
  liveEvidence: { evidence: string; tokens: number } | null = null,
  onTask: ((task: PlannedTask, status: 'running'|'completed'|'blocked', resultHash: string|null)=>void|Promise<void>)|null=null,
): Promise<CollectiveExecution> {
  if (!validatePlan(plan) || !plan.executable || !plan.kind) throw new Error('Plan no autorizado para ejecución');
  const context: ToolContext = { repository, missionId: plan.missionId, reportDirectory: 'var/console/reports', memory };
  const results = new Map<string, AgentTaskResult>();
  const tasks: AgentTaskResult[] = [];
  const messages: CollaborationMessage[] = [];
  let report: CollectiveExecution['report'] | undefined;

  for (const task of plan.tasks) {
    await onTask?.(task,'running',null);
    if (task.dependsOn.some(id => !results.has(id))) throw new Error('Dependencia de tarea no satisfecha');
    for (const dependency of task.dependsOn) {
      const upstream = results.get(dependency)!;
      if (messages.length >= plan.limits.maxMessages) throw new Error('Límite de colaboración agotado');
      messages.push({ id: digest([plan.missionId, dependency, task.id]), from: upstream.agentId, to: task.agentId, dependency, payloadHash: upstream.resultHash });
    }
    const outputs: AgentTaskResult['tools'] = [];
    for (const call of invocations(task, plan, results)) {
      if (!task.tools.includes(call.id)) throw new Error('Herramienta no declarada en el plan');
      const result = await registry.execute(call.id, task.agentId, call.input, context);
      outputs.push({ id: call.id, output: result.output, audit: result.audit });
      if (call.id === 'generate-report') {
        const value = result.output as CollectiveExecution['report'];
        report = value;
      }
    }
    const taskResult: AgentTaskResult = {
      taskId: task.id,
      agentId: task.agentId,
      status: 'completed',
      dependencies: [...task.dependsOn],
      tools: outputs,
      resultHash: digest(outputs.map(item => item.audit.outputHash)),
    };
    tasks.push(taskResult);
    results.set(task.id, taskResult);
    await onTask?.(task,'completed',taskResult.resultHash);
  }

  if (!report || tasks.length !== plan.tasks.length || messages.length > plan.limits.maxMessages) throw new Error('Ejecución incompleta');
  const body = {
    schema: 'CHX-COLLECTIVE-RESULT-1' as const,
    missionId: plan.missionId,
    planHash: digest(plan),
    tasks,
    messages,
    report,
    model: liveEvidence
      ? { status: 'verified-live-evidence' as const, provider: 'llama-cpp' as const, tokens: liveEvidence.tokens, evidence: liveEvidence.evidence }
      : { status: 'not-connected' as const, provider: null, tokens: 0 as const },
  };
  return { ...body, resultHash: digest(body) };
}

export function verifyCollectiveExecution(plan: CollectivePlan, result: CollectiveExecution): boolean {
  try {
    if (!validatePlan(plan) || !plan.executable || !result || result.schema !== 'CHX-COLLECTIVE-RESULT-1' ||
      result.missionId !== plan.missionId || result.planHash !== digest(plan) || result.tasks.length !== plan.tasks.length ||
      !['not-connected','verified-live-evidence'].includes(result.model.status) ||
      (result.model.status === 'not-connected' && (result.model.provider !== null || result.model.tokens !== 0)) ||
      (result.model.status === 'verified-live-evidence' && (result.model.provider !== 'llama-cpp' || !Number.isSafeInteger(result.model.tokens) || result.model.tokens <= 0 || typeof result.model.evidence !== 'string')) ||
      !/^var\/console\/reports\/CHX008-[A-Z0-9-]+\.md$/.test(result.report.path) || !/^[a-f0-9]{64}$/.test(result.report.sha256)) return false;
    const taskMap = new Map(result.tasks.map(task => [task.taskId, task]));
    if (new Set(taskMap.keys()).size !== plan.tasks.length) return false;
    for (const planned of plan.tasks) {
      const completed = taskMap.get(planned.id);
      if (!completed || completed.agentId !== planned.agentId || completed.status !== 'completed' ||
        JSON.stringify(completed.dependencies) !== JSON.stringify(planned.dependsOn) ||
        completed.tools.some(tool => !planned.tools.includes(tool.id as PlannedTool) || !tool.audit.allowed ||
          tool.audit.toolId !== tool.id || tool.audit.agentId !== planned.agentId ||
          !/^[a-f0-9]{64}$/.test(tool.audit.inputHash) || !/^[a-f0-9]{64}$/.test(tool.audit.outputHash ?? ''))) return false;
      if (completed.resultHash !== digest(completed.tools.map(item => item.audit.outputHash))) return false;
    }
    if (result.messages.length > plan.limits.maxMessages ||
      result.messages.some(message => !taskMap.has(message.dependency) || !/^CHX-(0[1-9]|1[0-2])$/.test(message.from) || !/^CHX-(0[1-9]|1[0-2])$/.test(message.to) || !/^[a-f0-9]{64}$/.test(message.payloadHash))) return false;
    const { resultHash: _resultHash, ...body } = result;
    return result.resultHash === digest(body);
  } catch {
    return false;
  }
}

export function reviewObjective(objective: string, missionId: string): CollectivePlan {
  return planObjective(objective, missionId);
}
