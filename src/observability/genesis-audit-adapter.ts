import { readGenesisAuditReadonly } from '../genesis/engine.js';
import { digest, type Event as GenesisEvent } from '../genesis/model.js';
import { projectSnapshot, type EventCategory, type ObservabilityReport, type ObservabilitySnapshot } from './projection.js';

const SOURCE_ID = 'genesis-event-ledger';
const MAX_EVENTS = 20_000;
const HASH = /^[a-f0-9]{64}$/;
const AGENT = /^CHX-(0[1-9]|1[0-2])$/;
const SYSTEM_ACTORS = new Set(['supervisor', 'humano-local', 'nucleo']);

// These mappings preserve the existing event meaning. Other Genesis event kinds
// remain unknown until the projection contract can represent them without loss.
const CATEGORY_BY_KIND: Readonly<Record<string, EventCategory>> = {
  'mission.created': 'mission.proposed',
  'mission.authorized': 'mission.authorized',
  'mission.cancelled': 'control.cancelled',
  'grant.revoked': 'control.revoked',
  'task.completed': 'task.completed'
};

export type GenesisAuditObservation =
  | { status: 'unknown'; reason: 'unsupported-source' | 'read-failed' | 'empty-source' | 'event-limit' | 'unsupported-event-kind' | 'invalid-event'; auditChain: 'unknown'; report: null }
  | { status: 'unknown'; reason: 'unverified-source' | 'audit-chain-invalid'; auditChain: 'structurally-valid' | 'invalid'; sourceEvents: readonly GenesisEvent[]; report: ObservabilityReport };

function validActor(actor: string): string | null | undefined {
  if (AGENT.test(actor)) return actor;
  if (SYSTEM_ACTORS.has(actor)) return null;
  return undefined;
}

/**
 * Observe an already-open Genesis Engine through its registered SELECT-only
 * capability. It never constructs an Engine or calls operational methods.
 */
export function observeGenesisAudit(engine: unknown, snapshotId: string, capturedAt: number): GenesisAuditObservation {
  const read = readGenesisAuditReadonly(engine);
  if (read.status === 'unknown') {
    return { status: 'unknown', reason: read.reason === 'unsupported-instance' ? 'unsupported-source' : 'read-failed', auditChain: 'unknown', report: null };
  }
  if (read.events.length === 0) return { status: 'unknown', reason: 'empty-source', auditChain: 'unknown', report: null };
  if (read.events.length > MAX_EVENTS) return { status: 'unknown', reason: 'event-limit', auditChain: 'unknown', report: null };

  const facts: ObservabilitySnapshot['events'][number][] = [];
  for (const event of read.events) {
    const category = CATEGORY_BY_KIND[event.kind];
    if (!category) return { status: 'unknown', reason: 'unsupported-event-kind', auditChain: 'unknown', report: null };
    const agentId = validActor(event.actor);
    if (agentId === undefined || !HASH.test(event.detail)) {
      return { status: 'unknown', reason: 'invalid-event', auditChain: 'unknown', report: null };
    }
    facts.push({
      id: `genesis-event-${event.seq}`,
      traceId: event.missionId,
      sequence: event.seq,
      category,
      missionId: event.missionId,
      taskId: null,
      agentId,
      occurredAt: null,
      evidenceHash: event.detail,
      sourceId: SOURCE_ID
    });
  }

  const integrity = read.chainValid ? 'unverified' : 'failed';
  const snapshot: ObservabilitySnapshot = {
    schema: 'CHX012-SNAPSHOT-1',
    snapshotId,
    capturedAt,
    sources: [{ id: SOURCE_ID, kind: 'integrity', revision: read.events.at(-1)!.seq, stateHash: digest({ events: read.events, auditHead: read.auditHead }), integrity }],
    missions: [],
    events: facts,
    accounting: [],
    resources: []
  };
  try {
    const report = projectSnapshot(snapshot);
    return {
      status: 'unknown',
      reason: read.chainValid ? 'unverified-source' : 'audit-chain-invalid',
      auditChain: read.chainValid ? 'structurally-valid' : 'invalid',
      sourceEvents: read.events,
      report
    };
  } catch {
    return { status: 'unknown', reason: 'invalid-event', auditChain: 'unknown', report: null };
  }
}
