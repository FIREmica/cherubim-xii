import { STATES, type AgentContract } from '../contracts/types.js';

const definitions = [
  ['CHX-01', 'CUSTODIO', 'I', 'Identidad, permisos y control de acceso', ['Validar identidades', 'Revisar permisos'], ['registro.leer']],
  ['CHX-02', 'ESCUDO', 'I', 'Detección y contención de amenazas', ['Detectar amenazas', 'Proponer contención'], ['sistema.diagnosticar']],
  ['CHX-03', 'JUSTICIA', 'I', 'Gobernanza, cumplimiento y auditoría', ['Verificar cumplimiento', 'Revisar eventos'], ['evento.leer']],
  ['CHX-04', 'FORJADOR', 'II', 'Ingeniería y construcción', ['Diseñar componentes', 'Construir cambios autorizados'], ['mision.planificar']],
  ['CHX-05', 'EJECUTOR', 'II', 'Operaciones y ejecución de misiones', ['Interpretar misiones', 'Ejecutar operaciones autorizadas'], ['mision.ejecutar']],
  ['CHX-06', 'SANADOR', 'II', 'Diagnóstico, recuperación y reparación', ['Diagnosticar fallos', 'Proponer recuperación'], ['sistema.diagnosticar']],
  ['CHX-07', 'SABIO', 'III', 'Memoria y conocimiento', ['Validar conocimiento', 'Organizar memoria'], ['conocimiento.validar']],
  ['CHX-08', 'ARQUITECTO', 'III', 'Planificación y estrategia', ['Descomponer objetivos', 'Diseñar estrategias'], ['mision.planificar']],
  ['CHX-09', 'MENSAJERO', 'III', 'Comunicación y coordinación', ['Coordinar interfaces', 'Preparar mensajes internos'], ['mensaje.enviar']],
  ['CHX-10', 'VIGÍA', 'IV', 'Observabilidad y detección de anomalías', ['Observar señales', 'Detectar anomalías'], ['sistema.diagnosticar', 'evento.leer']],
  ['CHX-11', 'EXPLORADOR', 'IV', 'Investigación y descubrimiento', ['Investigar fuentes', 'Documentar descubrimientos'], ['registro.leer']],
  ['CHX-12', 'EVOLUCIÓN', 'IV', 'Evaluación y mejora continua', ['Evaluar resultados', 'Proponer mejoras verificables'], ['evento.leer', 'mision.planificar']],
] as const;

export const AGENTS: readonly AgentContract[] = Object.freeze(definitions.map(([id, name, order, purpose, responsibilities, permissions]) => Object.freeze({
  id, name, order, purpose,
  responsibilities: Object.freeze([...responsibilities]),
  permissions: Object.freeze([...permissions]),
  prohibitions: Object.freeze(['Actuar sin autorización humana', 'Revelar secretos', 'Falsificar evidencias', 'Modificar la constitución unilateralmente', 'Ignorar suspensión humana']),
  states: STATES,
  capabilities: Object.freeze([`Contrato declarado: ${purpose}; sin proveedor IA ni ejecutor conectado`]),
  implementation: 'contrato' as const,
})));

export function identify(id: unknown): AgentContract {
  const agent = AGENTS.find(item => item.id === id);
  if (!agent) throw new Error('Identidad inválida');
  return agent;
}

export function validateRegistry(): void {
  if (AGENTS.length !== 12 || new Set(AGENTS.map(a => a.id)).size !== 12) throw new Error('Registro inválido');
  for (const order of ['I', 'II', 'III', 'IV']) {
    if (AGENTS.filter(a => a.order === order).length !== 3) throw new Error('Orden inválida');
  }
  AGENTS.forEach(a => { if (!a.responsibilities.length) throw new Error('Responsabilidades ausentes'); });
}
