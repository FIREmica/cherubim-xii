import { ACTIONS, type Mission, type OperationalState } from '../contracts/types.js';
import type { AuditSink } from '../adapters/audit.js';
import { AGENTS, identify, validateRegistry } from './registry.js';

const transitions: Record<OperationalState, readonly OperationalState[]> = {
  registrado: ['listo', 'suspendido'], listo: ['ocupado', 'suspendido', 'error'],
  ocupado: ['listo', 'suspendido', 'error'], suspendido: ['registrado'], error: ['registrado', 'suspendido'],
};

// Infraestructura local: no autentica personas ni despacha efectos externos.
export class Kernel {
  private suspended = false;
  private readonly states = new Map<string, OperationalState>(AGENTS.map(a => [a.id, 'registrado']));
  constructor(private readonly audit: AuditSink) { validateRegistry(); }

  state(id: string): OperationalState { identify(id); return this.states.get(id)!; }

  transition(id: string, target: OperationalState): void {
    const current = this.state(id);
    const allowed = !this.suspended && transitions[current].includes(target);
    this.audit.record({ kind: 'transicion', actor: id, outcome: allowed ? 'permitido' : 'denegado', reason: allowed ? 'Transición válida' : 'Transición inválida o suspensión global' });
    if (!allowed) throw new Error('Transición denegada');
    this.states.set(id, target);
  }

  // Las concesiones son datos de un llamador humano de confianza, nunca entrada de un modelo.
  authorize(id: string, action: string, humanGrants: readonly string[] = []): boolean {
    let allowed = false;
    try {
      const agent = identify(id);
      allowed = !this.suspended && this.state(id) === 'listo' &&
        ACTIONS.some(a => a === action) && agent.permissions.some(a => a === action) && humanGrants.includes(action);
    } catch { /* Identidad desconocida: denegar. */ }
    this.audit.record({ kind: 'politica', actor: AGENTS.some(a => a.id === id) ? id : 'desconocido', outcome: allowed ? 'permitido' : 'denegado', reason: allowed ? 'Contrato y concesión humana compatibles' : 'Sin autorización efectiva' });
    return allowed;
  }

  suspend(): void {
    this.suspended = true;
    for (const agent of AGENTS) this.states.set(agent.id, 'suspendido');
    this.audit.record({ kind: 'suspension', actor: 'humano-local', outcome: 'registrado', reason: 'Suspensión global; reinicio explícito del núcleo requerido' });
  }

  createMission(input: unknown): Mission {
    try {
      if (this.suspended || !input || typeof input !== 'object') throw new Error();
      const m = input as Record<string, unknown>;
      if (typeof m['id'] !== 'string' || !/^CHXM-[A-Za-z0-9-]{1,64}$/.test(m['id']) ||
          typeof m['objective'] !== 'string' || !m['objective'].trim() || m['objective'].length > 4000 ||
          typeof m['agentId'] !== 'string' || m['status'] !== 'propuesta' || !Array.isArray(m['authorizedActions'])) throw new Error();
      const agent = identify(m['agentId']);
      const actions: unknown[] = m['authorizedActions'];
      if (!actions.every(a => typeof a === 'string' && agent.permissions.some(p => p === a))) throw new Error();
      const mission: Mission = Object.freeze({ id: m['id'], objective: m['objective'], agentId: agent.id, status: 'propuesta', authorizedActions: Object.freeze([...actions]) as Mission['authorizedActions'] });
      this.audit.record({ kind: 'mision', actor: agent.id, outcome: 'registrado', reason: 'Contrato validado; no ejecutado ni concesión de permisos' });
      return mission;
    } catch {
      this.audit.record({ kind: 'mision', actor: 'desconocido', outcome: 'denegado', reason: 'Contrato inválido o sistema suspendido' });
      throw new Error('Misión rechazada');
    }
  }

  diagnose() {
    validateRegistry();
    this.audit.record({ kind: 'diagnostico', actor: 'nucleo', outcome: 'registrado', reason: 'Diagnóstico local realizado' });
    return { version: '0.1.0-alpha', agents: AGENTS.length, registry: 'válido', suspended: this.suspended, aiConnected: false, autonomousExecution: false, persistence: 'eventos JSONL locales; PostgreSQL pendiente' };
  }
}
