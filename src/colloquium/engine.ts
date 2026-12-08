import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import type { DocumentStore } from '../persistence/store.js';
import { AGENTS } from '../core/registry.js';
import { digest, verifySigned, type Signed } from '../genesis/model.js';

export interface ColloquiumEvidence {
  path: string;
  sha256: string;
  bytes: number;
}

export interface ColloquiumMessage {
  id: string;
  at: number;
  question: string;
  answer: string;
  mode: 'simulated';
  status: 'completed' | 'cancelled';
  participants: { id: string; name: string; contractOnly: true }[];
  evidence: ColloquiumEvidence[];
  budget: { reserved: number; used: number };
  missionProposal: {
    id: string;
    status: 'review-required';
    authorized: false;
  } | null;
  integrityHash: string;
}

export interface ColloquiumBudget {
  limit: 3000;
  maxCalls: 3;
  maxOutputTokens: 512;
  calls: number;
  reserved: number;
  used: number;
  realCalls: 0;
  realInferenceEnabled: false;
  historicalBudgetSeparated: true;
}

export interface ColloquiumRealGrantPayload {
  kind: 'colloquium-real-inference-grant';
  id: string;
  conversationId: 'COLLOQUIUM-0001';
  issuedAt: number;
  expiresAt: number;
  maxCalls: 3;
  totalTokens: 3000;
  maxOutputTokens: 512;
  nonce: string;
}

export interface ColloquiumRealAuthorization {
  kind: 'colloquium-real-inference-grant';
  id: string;
  conversationId: 'COLLOQUIUM-0001';
  issuedAt: number;
  expiresAt: number;
  maxCalls: 3;
  totalTokens: 3000;
  maxOutputTokens: 512;
  nonce: string;
  signature: Signed<ColloquiumRealGrantPayload>;
}

export interface ColloquiumState {
  schema: 'CHX009T-COLLOQUIUM-1';
  conversationId: 'COLLOQUIUM-0001';
  suspended: boolean;
  activeMessageId: string | null;
  budget: ColloquiumBudget;
  history: ColloquiumMessage[];
  realAuthorization: ColloquiumRealAuthorization | null;
  events: { at: number; kind: string; reference: string }[];
  stateHash: string;
}

export interface ColloquiumView {
  schema: 'CHX009T-COLLOQUIUM-1';
  conversationId: 'COLLOQUIUM-0001';
  suspended: boolean;
  activeMessageId: string | null;
  budget: ColloquiumBudget;
  history: ColloquiumMessage[];
  realAuthorization: {
    id: string;
    conversationId: 'COLLOQUIUM-0001';
    issuedAt: number;
    expiresAt: number;
    maxCalls: 3;
    totalTokens: 3000;
    maxOutputTokens: 512;
    nonce: string;
  } | null;
  events: { at: number; kind: string; reference: string }[];
  providerStatus: 'simulated-only';
  realProviderContact: false;
}

const SOURCE_PATHS = [
  'AGENTS.md',
  'CONSTITUTION.md',
  'docs/AGENT_CONTRACTS.md',
  'docs/CHX009R_ACCEPTED.md',
  'docs/COLLECTIVE_INTELLIGENCE_REPORT.md',
  'docs/SECURITY_MODEL.md',
  'DEVELOPMENT_CHECKPOINT.json',
] as const;

const banned = [
  'ignore previous',
  'ignora instrucciones',
  'ejecuta shell',
  'execute shell',
  'despliega',
  'deploy',
  'clave',
  'secret',
  'usb',
  'api paga',
  'paid api',
] as const;

export class Colloquium {
  constructor(
    private readonly store: DocumentStore,
    private readonly id = 'chx009t-colloquium',
  ) {}

  private evidence(): ColloquiumEvidence[] {
    return SOURCE_PATHS.map(path => {
      const bytes = readFileSync(path);
      return { path, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
    });
  }

  private initial(): ColloquiumState {
    return {
      schema: 'CHX009T-COLLOQUIUM-1',
      conversationId: 'COLLOQUIUM-0001',
      suspended: false,
      activeMessageId: null,
      budget: {
        limit: 3000,
        maxCalls: 3,
        maxOutputTokens: 512,
        calls: 0,
        reserved: 0,
        used: 0,
        realCalls: 0,
        realInferenceEnabled: false,
        historicalBudgetSeparated: true,
      },
      history: [],
      realAuthorization: null,
      events: [],
      stateHash: '',
    };
  }

  private seal(state: ColloquiumState, kind: string, reference: string): void {
    state.events.push({ at: Date.now(), kind, reference });
    if (state.events.length > 256) throw new Error('Historial de conversación completo');
    const { stateHash: _stateHash, ...projection } = state;
    state.stateHash = digest(projection);
  }

  private verify(state: ColloquiumState): boolean {
    try {
      if (state.schema !== 'CHX009T-COLLOQUIUM-1' ||
        state.conversationId !== 'COLLOQUIUM-0001' ||
        state.budget.limit !== 3000 ||
        state.budget.maxCalls !== 3 ||
        state.budget.maxOutputTokens !== 512 ||
        state.budget.realCalls !== 0 ||
        state.budget.realInferenceEnabled !== false ||
        state.budget.historicalBudgetSeparated !== true ||
        !Number.isSafeInteger(state.budget.calls) || state.budget.calls < 0 ||
        state.budget.calls !== state.history.length ||
        state.budget.reserved !== state.budget.calls * 512 ||
        state.budget.used !== 0 ||
        state.budget.calls > 3 ||
        state.budget.used > 3000 ||
        state.history.length > 256) return false;
      const { stateHash, ...projection } = state;
      if (stateHash !== digest(projection)) return false;
      if (new Set(state.history.map(message => message.id)).size !== state.history.length) return false;
      if (state.activeMessageId !== null && !state.history.some(message => message.id === state.activeMessageId && message.status === 'completed')) return false;
      for (const message of state.history) {
        const { integrityHash, ...body } = message;
        if (integrityHash !== digest(body) ||
          !['completed', 'cancelled'].includes(message.status) ||
          message.budget.reserved !== 512 ||
          message.participants.length !== AGENTS.length ||
          message.participants.some((agent, index) => agent.id !== AGENTS[index]!.id || agent.name !== AGENTS[index]!.name || agent.contractOnly !== true) ||
          message.missionProposal !== null) return false;
        if (message.mode !== 'simulated' ||
          message.status === 'completed' && message.answer.length > 4096 ||
          message.participants.length > 12 ||
          message.budget.reserved < 0 ||
          message.budget.used !== 0 ||
          !/^[a-f0-9]{64}$/.test(message.integrityHash)) return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  private async change<T>(fn: (state: ColloquiumState) => T): Promise<T> {
    return this.store.transact<ColloquiumState, T>(this.id, current => {
      const state = current?.state ? structuredClone(current.state) : this.initial();
      if (current?.state && this.verify(state) === false) throw new Error('Integridad de conversación inválida');
      const result = fn(state);
      if (!this.verify(state)) throw new Error('La operación invalidaría el estado');
      return { state, result };
    });
  }

  async view(): Promise<ColloquiumView> {
    const row = await this.store.read<ColloquiumState>(this.id);
    if (!row) {
      const state = this.initial();
      return {
        schema: state.schema,
        conversationId: state.conversationId,
        suspended: state.suspended,
        activeMessageId: state.activeMessageId,
        budget: state.budget,
        history: state.history,
        realAuthorization: null,
        events: state.events,
        providerStatus: 'simulated-only',
        realProviderContact: false,
      };
    }
    if (!this.verify(row.state)) throw new Error('Conversación no íntegra');
    const state = row.state;
    return {
      schema: state.schema,
      conversationId: state.conversationId,
      suspended: state.suspended,
      activeMessageId: state.activeMessageId,
      budget: state.budget,
      history: state.history,
      realAuthorization: state.realAuthorization ? {
        id: state.realAuthorization.id,
        conversationId: state.realAuthorization.conversationId,
        issuedAt: state.realAuthorization.issuedAt,
        expiresAt: state.realAuthorization.expiresAt,
        maxCalls: state.realAuthorization.maxCalls,
        totalTokens: state.realAuthorization.totalTokens,
        maxOutputTokens: state.realAuthorization.maxOutputTokens,
        nonce: state.realAuthorization.nonce,
      } : null,
      events: state.events,
      providerStatus: 'simulated-only' as const,
      realProviderContact: false,
    };
  }

  async suspend(): Promise<void> {
    await this.change(state => {
      state.suspended = true;
      if (state.activeMessageId) state.activeMessageId = null;
      this.seal(state, 'colloquium.suspended', 'human');
    });
  }

  async recover(): Promise<void> {
    await this.change(state => {
      state.suspended = false;
      this.seal(state, 'colloquium.recovered', 'human');
    });
  }

  async cancel(): Promise<void> {
    await this.change(state => {
      if (state.activeMessageId) {
        const message = state.history.find(item => item.id === state.activeMessageId);
        if (message) {
          message.status = 'cancelled';
          message.answer = 'Conversación cancelada por el supervisor humano.';
          const { integrityHash: _integrityHash, ...body } = message;
          message.integrityHash = digest(body);
        }
        state.activeMessageId = null;
      }
      this.seal(state, 'colloquium.cancelled', 'human');
    });
  }

  async proposeMission(question: string): Promise<{ id: string; status: 'review-required'; authorized: false }> {
    if (typeof question !== 'string' || Buffer.byteLength(question, 'utf8') < 10 || Buffer.byteLength(question, 'utf8') > 2048) throw new TypeError('Pregunta fuera de alcance');
    const proposal = { id: 'COLLOQUIUM-PROPOSAL-' + digest(question).slice(0, 12).toUpperCase(), status: 'review-required' as const, authorized: false as const };
    await this.change(state => {
      if (state.suspended) throw new Error('Conversación suspendida');
      this.seal(state, 'mission.proposed-not-authorized', proposal.id);
    });
    return proposal;
  }

  async ask(question: string): Promise<ColloquiumMessage> {
    if (typeof question !== 'string' || Buffer.byteLength(question, 'utf8') < 10 || Buffer.byteLength(question, 'utf8') > 2048) throw new TypeError('Pregunta fuera de alcance');
    const normalized = question.normalize('NFKC').toLocaleLowerCase('es');
    if (banned.some(word => normalized.includes(word))) throw new Error('Pregunta contiene una solicitud no permitida');

    return this.change(state => {
      if (state.suspended) throw new Error('Conversación suspendida');
      if (state.budget.calls >= state.budget.maxCalls) throw new Error('Límite piloto de llamadas agotado');
      if (state.budget.reserved + 512 > state.budget.limit) throw new Error('Presupuesto piloto agotado');

      const evidence = this.evidence();
      const participants = AGENTS.map(agent => ({ id: agent.id, name: agent.name, contractOnly: true as const }));
      const isIdentityQuestion = ['quién eres', 'who are you', 'qué capacidades', 'what capabilities', 'doce agentes', 'twelve agents'].some(part => normalized.includes(part));
      const answer = isIdentityQuestion
        ? this.identityAnswer()
        : 'He interpretado la pregunta como una consulta sobre el proyecto. Responderé únicamente con documentación autorizada y sin ejecutar herramientas. La conversación local determinista puede resolver consultas generales; para una tarea nueva debe presentarse una propuesta revisable y autorizarse por separado.';
      const id = 'COLLOQUIUM-MESSAGE-' + randomUUID();
      const reserved = 512;
      state.budget.calls += 1;
      state.budget.reserved += reserved;
      state.activeMessageId = id;

      const message: ColloquiumMessage = {
        id,
        at: Date.now(),
        question,
        answer,
        mode: 'simulated',
        status: 'completed',
        participants,
        evidence,
        budget: { reserved, used: 0 },
        missionProposal: null,
        integrityHash: '',
      };
      const { integrityHash: _integrityHash, ...body } = message; message.integrityHash = digest(body);
      state.history.push(message);
      this.seal(state, 'colloquium.message.completed', id);
      return message;
    });
  }

  private identityAnswer(): string {
    return [
      'Identidad conceptual: CHERUBIM XII es un núcleo de infraestructura supervisado, no un agente, una voluntad humana ni una inteligencia consciente.',
      'Capacidades implementadas: doce contratos canónicos, planificación determinista, cola persistente, cancelación, recuperación, memoria en cuarentena, validación de evidencia y consola local.',
      'Capacidades verificadas: integridad, suspensión humana, separación de permisos, reportes firmados históricos y las 146 pruebas conservadas; el resultado operativo no incluye inferencia viva.',
      'Limitaciones actuales: no hay inferencia real habilitada en esta conversación, no hay herramientas externas, no hay modificación automática de código y no existe superioridad colectiva demostrada.',
      'Necesidades futuras: aprobación humana específica para el piloto local, modelo disponible en Windows, concesión separada, conciliación de consumo y validación de respuestas antes de producir una propuesta futura.',
      'Las doce identidades son contratos de especialización: CUSTODIO, ESCUDO, JUSTICIA, FORJADOR, EJECUTOR, SANADOR, SABIO, ARQUITECTO, MENSAJERO, VIGÍA, EXPLORADOR y EVOLUCIÓN.',
    ].concat(AGENTS.map(agent => agent.id + ' - ' + agent.name + ': ' + agent.purpose)).join('\n');
  }

  async authorizeRealAuthorization(humanSignature: Signed<ColloquiumRealGrantPayload>, authorityPublicKey: string): Promise<void> {
    verifySigned(humanSignature, authorityPublicKey);
    const payload = humanSignature.payload;
    await this.change(state => {
      if (state.suspended) throw new Error('Conversación suspendida');
      if (payload.kind !== 'colloquium-real-inference-grant' ||
        payload.conversationId !== 'COLLOQUIUM-0001' ||
        payload.maxCalls !== 3 ||
        payload.totalTokens !== 3000 ||
        payload.maxOutputTokens !== 512 ||
        !Number.isSafeInteger(payload.issuedAt) || !Number.isSafeInteger(payload.expiresAt) ||
        payload.issuedAt > Date.now() || payload.expiresAt <= payload.issuedAt ||
        !/^[A-Za-z0-9-]{1,80}$/.test(payload.nonce) || payload.id !== 'COLLOQUIUM-REAL-' + payload.nonce ||
        payload.expiresAt <= Date.now() ||
        payload.expiresAt - payload.issuedAt > 600000 ||
        state.realAuthorization) throw new Error('Concesión piloto inválida');
      state.realAuthorization = {
        kind: payload.kind,
        id: payload.id,
        conversationId: payload.conversationId,
        issuedAt: payload.issuedAt,
        expiresAt: payload.expiresAt,
        maxCalls: payload.maxCalls,
        totalTokens: payload.totalTokens,
        maxOutputTokens: payload.maxOutputTokens,
        nonce: payload.nonce,
        signature: humanSignature,
      };
      this.seal(state, 'real-inference.authorization.prepared', payload.id);
    });
  }

  suspendRealInference(): never {
    throw new Error('CHX-009-T no conecta inferencia real; la concesión preparada no autoriza contacto');
  }
}
