import { createHash, createPublicKey, verify } from 'node:crypto';
import { AGENTS, identify } from '../core/registry.js';

export function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const result = JSON.stringify(value);
    if (result === undefined) throw new Error('Valor no serializable');
    return result;
  }
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => JSON.stringify(k) + ':' + canonical(v)).join(',') + '}';
}
export function digest(value: unknown): string { return createHash('sha256').update(canonical(value)).digest('hex'); }
export function fingerprint(pem: string): string {
  const key = createPublicKey(pem);
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Autoridad requiere Ed25519');
  return createHash('sha256').update(key.export({ type: 'spki', format: 'der' })).digest('hex');
}
export interface Signed<T> { payload: T; signature: string }
export interface Grant {
  kind: 'grant'; id: string; missionId: string; planHash: string;
  authority: string; expiresAt: number; maxSteps: number;
}
export interface Control { kind: 'cancel' | 'revoke'; missionId: string; grantId: string; nonce: string }
export interface Task { id: string; agentId: string; action: string; dependencies: string[] }
export interface Plan { id: string; synthetic: true; problem: 'cola-sintetica-v1'; tasks: Task[] }
export type MissionState = 'creada' | 'autorizada' | 'ejecutando' | 'completada' | 'cancelada' | 'limitada';
export type Result = Record<string, unknown>;
export interface Output { taskId: string; agentId: string; result: Result; digest: string }
export interface Event { seq: number; missionId: string; kind: string; actor: string; detail: string; previous: string; hash: string }
export interface InternalMessage { id: string; missionId: string; sender: string; recipient: string; dependency: string; resultDigest: string }
export interface Report { missionId: string; status: MissionState; outputs: Output[]; messages: InternalMessage[]; events: Event[]; auditRoot: string; resultDigest: string }

const sequence = ['CHX-01', 'CHX-02', 'CHX-03', 'CHX-11', 'CHX-07', 'CHX-08', 'CHX-04', 'CHX-05', 'CHX-06', 'CHX-09', 'CHX-10', 'CHX-12'];
export function genesisPlan(): Plan {
  return { id: 'GENESIS-0001', synthetic: true, problem: 'cola-sintetica-v1', tasks: sequence.map((id, index) => ({ id, agentId: id, action: identify(id).permissions[0]!, dependencies: index ? [sequence[index - 1]!] : [] })) };
}
export function validatePlan(p: Plan): void {
  if (!p || !/^GENESIS-\d{4}$/.test(p.id) || p.synthetic !== true || p.problem !== 'cola-sintetica-v1' || !Array.isArray(p.tasks) || p.tasks.length !== 12) throw new Error('Plan sintético inválido');
  if (new Set(p.tasks.map(t => t.id)).size !== 12 || new Set(p.tasks.map(t => t.agentId)).size !== 12) throw new Error('Tareas duplicadas');
  for (const task of p.tasks) {
    const agent = identify(task.agentId);
    if (task.id !== task.agentId || !agent.permissions.some(a => a === task.action) || !Array.isArray(task.dependencies)) throw new Error('Competencia inválida');
    if (new Set(task.dependencies).size !== task.dependencies.length || task.dependencies.some(d => !p.tasks.some(t => t.id === d))) throw new Error('Dependencia inválida');
  }
  const reference = genesisPlan();
  reference.id = p.id;
  // Fase cerrada: fija el DAG y las competencias para impedir planes que omitan controles.
  if (canonical(p) !== canonical(reference) || AGENTS.length !== 12) throw new Error('Plan fuera de alcance o cíclico');
}
export function verifySigned<T>(value: Signed<T>, pem: string): void {
  if (!value || typeof value.signature !== 'string' || !verify(null, Buffer.from(canonical(value.payload)), pem, Buffer.from(value.signature, 'base64'))) throw new Error('Firma de autoridad inválida');
}
