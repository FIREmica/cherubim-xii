export const STATES = Object.freeze(['registrado', 'listo', 'ocupado', 'suspendido', 'error'] as const);
export type OperationalState = typeof STATES[number];
export const ACTIONS = Object.freeze(['registro.leer', 'mision.planificar', 'mision.ejecutar', 'evento.leer', 'conocimiento.validar', 'sistema.diagnosticar', 'mensaje.enviar'] as const);
export type Action = typeof ACTIONS[number];
export interface AgentContract {
  readonly id: string;
  readonly name: string;
  readonly order: 'I' | 'II' | 'III' | 'IV';
  readonly purpose: string;
  readonly responsibilities: readonly string[];
  readonly permissions: readonly Action[];
  readonly prohibitions: readonly string[];
  readonly states: readonly OperationalState[];
  readonly capabilities: readonly string[];
  readonly implementation: 'contrato';
}
export interface Mission {
  readonly id: string;
  readonly objective: string;
  readonly agentId: string;
  readonly authorizedActions: readonly Action[];
  readonly status: 'propuesta';
}
export interface Message {
  readonly id: string;
  readonly missionId: string;
  readonly sender: string;
  readonly recipient: string;
  readonly content: string;
}
export interface CommunicationPort { send(message: Message): Promise<void>; }
export interface AIProvider {
  readonly id: string;
  generate(request: { missionId: string; prompt: string; signal: AbortSignal }): Promise<{ text: string; model: string }>;
}
export interface PersistencePort {
  saveMission(mission: Mission): Promise<void>;
  findMission(id: string): Promise<Mission | undefined>;
}
