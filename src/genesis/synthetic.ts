import { identify } from '../core/registry.js';
import { digest, type Result, type Task, type Output } from './model.js';

// Datos ficticios cerrados. Ningún adaptador recibe DB, claves, funciones del host o red.
const rows = Object.freeze([
  Object.freeze({ id: 'SOL-01', priority: 3 }), Object.freeze({ id: 'SOL-02', priority: 1 }),
  Object.freeze({ id: 'SOL-01', priority: 3 }), Object.freeze({ id: 'SOL-03', priority: 2 }),
]);
export function executeSynthetic(task: Task, dependency: readonly Output[]): Result {
  const agent = identify(task.agentId);
  if (!agent.permissions.some(a => a === task.action)) throw new Error('Competencia denegada');
  const previous = dependency[0]?.result;
  const base = { synthetic: true, agent: agent.name, decision: agent.responsibilities[0]!, inputDigests: dependency.map(o => o.digest) };
  const data = (() => {
    switch (agent.id) {
      case 'CHX-01': return { identitiesVerified: 12, authorityScope: 'solo misión sintética firmada' };
      case 'CHX-02': return { threats: [], externalEffectsAllowed: false, containment: 'adaptadores puros sin puertos externos' };
      case 'CHX-03': return { governanceChecked: previous?.['externalEffectsAllowed'] === false, constitutionVersion: '1.0.0', evidencePolicy: 'solo resultados calculados' };
      case 'CHX-11': return { discovered: rows.map(r => ({ ...r })), source: 'fixture cola-sintetica-v1' };
      case 'CHX-07': {
        const discovered = previous?.['discovered'] as typeof rows | undefined;
        if (!discovered) throw new Error('Falta investigación');
        const unique = [...new Map(discovered.map(r => [r.id, r])).values()];
        return { unique, duplicatesRemoved: discovered.length - unique.length, validated: unique.every(r => r.priority >= 1 && r.priority <= 3) };
      }
      case 'CHX-08': {
        const unique = previous?.['unique'] as typeof rows | undefined;
        if (!unique || previous?.['validated'] !== true) throw new Error('Falta conocimiento validado');
        return { strategy: 'deduplicar y ordenar por prioridad ascendente', queue: [...unique].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id)) };
      }
      case 'CHX-04': {
        const queue = previous?.['queue'];
        if (!Array.isArray(queue)) throw new Error('Falta planificación');
        return { artifact: { type: 'plan de operación sintética', queue }, artifactDigest: digest(queue) };
      }
      case 'CHX-05': {
        const artifact = previous?.['artifact'] as { queue?: typeof rows } | undefined;
        if (!artifact?.queue || digest(artifact.queue) !== previous?.['artifactDigest']) throw new Error('Artefacto inválido');
        return { orderedIds: artifact.queue.map(r => r.id), processed: artifact.queue.length, externalEffects: 0 };
      }
      case 'CHX-06': {
        const ordered = previous?.['orderedIds'];
        return { healthy: Array.isArray(ordered) && ordered.join(',') === 'SOL-02,SOL-03,SOL-01', recovery: 'recalcular función pura si no hubo commit', orderedIds: ordered };
      }
      case 'CHX-09': return { consolidated: previous?.['healthy'] === true, internalOnly: true, summary: 'Tres solicitudes únicas ordenadas; cero operaciones externas', orderedIds: previous?.['orderedIds'] };
      case 'CHX-10': return { observedHealthy: previous?.['consolidated'] === true, anomalies: previous?.['consolidated'] === true ? 0 : 1, observedResult: previous?.['orderedIds'] };
      case 'CHX-12': return { accepted: previous?.['observedHealthy'] === true && previous?.['anomalies'] === 0, improvement: 'Probar más fixtures bajo nueva orden', evidenceType: 'simulación determinista; sin inteligencia artificial real' };
      default: throw new Error('Adaptador inexistente');
    }
  })();
  // Desacopla y valida que el artefacto sea JSON sin referencias mutables.
  return JSON.parse(JSON.stringify({ ...base, ...data })) as Result;
}
