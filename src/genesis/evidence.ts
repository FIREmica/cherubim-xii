import { canonical, digest, fingerprint, validatePlan, verifySigned, type Plan, type Grant, type Signed, type Report, type Output } from './model.js';
import { executeSynthetic } from './synthetic.js';

export interface Evidence {
  schema: 'CHX-GENESIS-1'; implementation: 'sintetica-determinista';
  publicKey: string; plan: Plan; grant: Signed<Grant> | null; report: Report;
}
// Verificación offline: no ejecuta código recibido, no utiliza claves privadas ni DB.
export function verifyEvidence(e: Evidence): boolean {
  try {
    if (e.schema !== 'CHX-GENESIS-1' || e.implementation !== 'sintetica-determinista') return false;
    validatePlan(e.plan);
    if (!e.grant || e.report.missionId !== e.plan.id) return false;
    verifySigned(e.grant, e.publicKey);
    const g = e.grant.payload;
    if (g.kind !== 'grant' || g.missionId !== e.plan.id || g.planHash !== digest(e.plan) || g.authority !== fingerprint(e.publicKey)) return false;
    let previous = 'ROOT'; let seq = 0;
    for (const { hash, ...body } of e.report.events) {
      if (body.seq !== ++seq || body.previous !== previous || hash !== digest(body) || body.missionId !== e.plan.id) return false;
      previous = hash;
    }
    if (previous !== e.report.auditRoot || !e.report.events.some(event => event.kind === 'mission.authorized' && event.detail === digest(g))) return false;
    const recomputed: Output[] = [];
    for (const output of e.report.outputs) {
      const task = e.plan.tasks[recomputed.length];
      if (!task || output.agentId !== task.agentId || output.taskId !== task.id) return false;
      const dependencies = task.dependencies.map(d => recomputed.find(o => o.taskId === d)!);
      if (dependencies.some(d => !d)) return false;
      const result = executeSynthetic(task, dependencies);
      if (digest(result) !== output.digest || canonical(result) !== canonical(output.result)) return false;
      recomputed.push(output);
    }
    const taskEvents = e.report.events.filter(event => event.kind === 'task.completed');
    if (taskEvents.length !== recomputed.length || taskEvents.some((event, i) => event.actor !== recomputed[i]?.agentId || event.detail !== recomputed[i]?.digest)) return false;
    const expectedState = e.report.events.some(event => event.kind === 'mission.cancelled') ? 'cancelada'
      : e.report.events.some(event => event.kind === 'mission.completada') ? 'completada'
      : e.report.events.some(event => ['mission.limited', 'mission.limitada'].includes(event.kind)) ? 'limitada'
      : recomputed.length ? 'ejecutando' : 'autorizada';
    if (e.report.status !== expectedState) return false;
    const expectedMessages = recomputed.flatMap(output => e.plan.tasks.find(t => t.id === output.taskId)!.dependencies.map(dep => {
      const source = recomputed.find(o => o.taskId === dep)!;
      return { id: digest([e.plan.id, dep, output.taskId]), missionId: e.plan.id, sender: source.agentId, recipient: output.agentId, dependency: dep, resultDigest: source.digest };
    }));
    if (canonical(expectedMessages) !== canonical(e.report.messages)) return false;
    if (e.report.outputs.length > g.maxSteps || e.report.resultDigest !== digest(recomputed)) return false;
    if (e.report.status === 'completada' && (recomputed.length !== 12 || !e.report.events.some(event => event.kind === 'mission.completada'))) return false;
    return true;
  } catch { return false; }
}
