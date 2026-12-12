import { digest } from '../genesis/model.js';

export const SOURCE_KINDS = ['mandatum', 'operation', 'accounting', 'integrity', 'resource'] as const;
export const SOURCE_INTEGRITY = ['verified', 'unverified', 'failed', 'unknown'] as const;
export const MISSION_STATUSES = ['proposed', 'authorized', 'running', 'completed', 'denied', 'abstained', 'suspended', 'cancelled', 'expired', 'error'] as const;
export const EVENT_CATEGORIES = [
  'mission.proposed', 'mission.authorized', 'mission.denied', 'mission.abstained',
  'task.claimed', 'task.started', 'task.completed', 'task.failed',
  'worker.heartbeat', 'worker.lease_expired', 'worker.fence_rejected',
  'control.suspended', 'control.cancelled', 'control.revoked', 'control.resumed',
  'mandate.assigned', 'mandate.reviewed', 'mandate.suspended', 'mandate.resumed', 'mandate.revoked',
  'mandate.preview.prepared', 'mandate.preview.refreshed',
  'integrity.verified', 'integrity.rejected', 'evidence.exported',
  'accounting.reserved', 'accounting.attempted', 'accounting.receipted',
  'accounting.indeterminate', 'accounting.reconciled', 'resource.sampled',
  'projection.incomplete'
] as const;
export const ACCOUNTING_STATUSES = ['reserved', 'attempted', 'receipted', 'reconciled', 'indeterminate', 'error', 'timeout'] as const;
export const USAGE_EVIDENCE_STATES = ['verified', 'unverified', 'invalid', 'absent'] as const;

export type SourceKind = typeof SOURCE_KINDS[number];
export type SourceIntegrity = typeof SOURCE_INTEGRITY[number];
export type MissionStatus = typeof MISSION_STATUSES[number];
export type EventCategory = typeof EVENT_CATEGORIES[number];
export type AccountingStatus = typeof ACCOUNTING_STATUSES[number];
export type UsageEvidenceState = typeof USAGE_EVIDENCE_STATES[number];

export interface SnapshotSource {
  id: string;
  kind: SourceKind;
  revision: number;
  stateHash: string;
  integrity: SourceIntegrity;
}

export interface MissionFact {
  id: string;
  agentId: string;
  status: MissionStatus;
  mandateVersion: number | null;
  mandateHash: string | null;
  grantHash: string | null;
  sourceId: string;
}

export interface EventFact {
  id: string;
  traceId: string;
  sequence: number;
  category: EventCategory;
  missionId: string | null;
  taskId: string | null;
  agentId: string | null;
  occurredAt: number | null;
  evidenceHash: string | null;
  sourceId: string;
}

export interface UsageEvidenceFact {
  state: UsageEvidenceState;
  evidenceHash: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
}

export interface AccountingFact {
  callId: string;
  status: AccountingStatus;
  reservedTokens: number;
  attempted: boolean;
  usage: UsageEvidenceFact;
  sourceId: string;
}

export interface ResourceSampleFact {
  id: string;
  scope: 'process' | 'mission' | 'task';
  observedAt: number;
  cpuUserMicros: number | null;
  cpuSystemMicros: number | null;
  rssBytes: number | null;
  sourceId: string;
}

/**
 * Bounded, already-extracted facts. This module never opens a store or reads a file.
 * Source integrity values are assertions supplied by the snapshot producer; this
 * structural projection does not verify signatures or independently authenticate them.
 */
export interface ObservabilitySnapshot {
  schema: 'CHX012-SNAPSHOT-1';
  snapshotId: string;
  capturedAt: number;
  sources: readonly SnapshotSource[];
  missions: readonly MissionFact[];
  events: readonly EventFact[];
  accounting: readonly AccountingFact[];
  resources: readonly ResourceSampleFact[];
}

export interface ProjectionAlert {
  id: string;
  code: 'source-integrity-failed' | 'source-integrity-unverified' | 'accounting-indeterminate' | 'accounting-usage-unverified' | 'event-time-missing' | 'integrity-rejected';
  severity: 'critical' | 'high' | 'medium';
  sourceId: string | null;
  relatedId: string | null;
}

export interface ObservabilityReport {
  schema: 'CHX012-PROJECTION-1';
  snapshotId: string;
  snapshotHash: string;
  capturedAt: number;
  trustBoundary: 'structural-only';
  dataQuality: 'complete' | 'incomplete' | 'blocked';
  provenance: readonly SnapshotSource[];
  missions: {
    total: number;
    byStatus: Readonly<Record<MissionStatus, number>>;
  };
  events: {
    total: number;
    byCategory: Readonly<Record<EventCategory, number>>;
  };
  accounting: {
    calls: number;
    reservedTokens: number | null;
    verifiedUsageTokens: number | null;
    verifiedUsageCalls: number;
    unknownUsageCalls: number;
    indeterminateCalls: number;
    usageComplete: boolean;
  };
  resources: {
    samples: number;
    cpuSamples: number;
    memorySamples: number;
    peakRssBytes: number | null;
  };
  alerts: readonly ProjectionAlert[];
  reportHash: string;
}

const HASH = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,127}$/;
const AGENT = /^CHX-(0[1-9]|1[0-2])$/;
const MAX_SOURCES = 64;
const MAX_MISSIONS = 5_000;
const MAX_EVENTS = 20_000;
const MAX_ACCOUNTING = 5_000;
const MAX_RESOURCES = 5_000;
function compareText(a: string, b: string): number { return a < b ? -1 : a > b ? 1 : 0; }

function fail(message: string): never { throw new Error('CHX-012 snapshot: ' + message); }
function sumSafe(values: readonly number[], label: string): number {
  let total = 0;
  for (const value of values) {
    const next = total + value;
    if (!Number.isSafeInteger(next)) fail(label + ' exceeds safe integer range');
    total = next;
  }
  return total;
}
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function exactKeys(value: Record<string, unknown>, expected: readonly string[], label: string): void {
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) fail(label + ' schema');
}
function safeId(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !ID.test(value)) fail(label + ' identifier');
}
function safeHash(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !HASH.test(value)) fail(label + ' hash');
}
function nullableHash(value: unknown, label: string): asserts value is string | null {
  if (value !== null) safeHash(value, label);
}
function safeInt(value: unknown, label: string, minimum = 0): asserts value is number {
  if (!Number.isSafeInteger(value) || (value as number) < minimum) fail(label + ' integer');
}
function nullableInt(value: unknown, label: string): asserts value is number | null {
  if (value !== null) safeInt(value, label);
}
function oneOf<T extends readonly string[]>(value: unknown, values: T, label: string): asserts value is T[number] {
  if (typeof value !== 'string' || !values.includes(value)) fail(label + ' value');
}
function array(value: unknown, max: number, label: string): asserts value is readonly unknown[] {
  if (!Array.isArray(value) || value.length > max) fail(label + ' bounds');
}
function requireSource(sourceId: string, sources: Map<string, SnapshotSource>, expectedKind: SourceKind, label: string): void {
  const source = sources.get(sourceId);
  if (!source || source.kind !== expectedKind) fail(label + ' source reference');
}
function validateSnapshot(input: Readonly<ObservabilitySnapshot>): void {
  if (!isObject(input)) fail('object required');
  exactKeys(input, ['schema', 'snapshotId', 'capturedAt', 'sources', 'missions', 'events', 'accounting', 'resources'], 'root');
  if (input.schema !== 'CHX012-SNAPSHOT-1') fail('schema version');
  safeId(input.snapshotId, 'snapshot');
  safeInt(input.capturedAt, 'capturedAt');
  array(input.sources, MAX_SOURCES, 'sources');
  array(input.missions, MAX_MISSIONS, 'missions');
  array(input.events, MAX_EVENTS, 'events');
  array(input.accounting, MAX_ACCOUNTING, 'accounting');
  array(input.resources, MAX_RESOURCES, 'resources');

  const sources = new Map<string, SnapshotSource>();
  for (const raw of input.sources) {
    if (!isObject(raw)) fail('source object');
    exactKeys(raw, ['id', 'kind', 'revision', 'stateHash', 'integrity'], 'source');
    safeId(raw.id, 'source');
    oneOf(raw.kind, SOURCE_KINDS, 'source kind');
    safeInt(raw.revision, 'source revision', 1);
    safeHash(raw.stateHash, 'source state');
    oneOf(raw.integrity, SOURCE_INTEGRITY, 'source integrity');
    if (sources.has(raw.id)) fail('duplicate source');
    sources.set(raw.id, raw as unknown as SnapshotSource);
  }

  const missionIds = new Set<string>();
  for (const raw of input.missions) {
    if (!isObject(raw)) fail('mission object');
    exactKeys(raw, ['id', 'agentId', 'status', 'mandateVersion', 'mandateHash', 'grantHash', 'sourceId'], 'mission');
    safeId(raw.id, 'mission');
    if (typeof raw.agentId !== 'string' || !AGENT.test(raw.agentId)) fail('mission agent');
    oneOf(raw.status, MISSION_STATUSES, 'mission status');
    if (raw.mandateVersion !== null) safeInt(raw.mandateVersion, 'mandate version', 1);
    nullableHash(raw.mandateHash, 'mandate');
    nullableHash(raw.grantHash, 'grant');
    if ((raw.mandateVersion === null) !== (raw.mandateHash === null)) fail('mandate version/hash mismatch');
    safeId(raw.sourceId, 'mission source');
    requireSource(raw.sourceId, sources, 'operation', 'mission');
    if (missionIds.has(raw.id)) fail('duplicate mission');
    missionIds.add(raw.id);
  }

  const eventIds = new Set<string>();
  const eventSequences = new Set<string>();
  for (const raw of input.events) {
    if (!isObject(raw)) fail('event object');
    exactKeys(raw, ['id', 'traceId', 'sequence', 'category', 'missionId', 'taskId', 'agentId', 'occurredAt', 'evidenceHash', 'sourceId'], 'event');
    safeId(raw.id, 'event');
    safeId(raw.traceId, 'trace');
    safeInt(raw.sequence, 'event sequence', 1);
    oneOf(raw.category, EVENT_CATEGORIES, 'event category');
    if (raw.missionId !== null) safeId(raw.missionId, 'event mission');
    if (raw.taskId !== null) safeId(raw.taskId, 'event task');
    if (raw.agentId !== null && (typeof raw.agentId !== 'string' || !AGENT.test(raw.agentId))) fail('event agent');
    nullableInt(raw.occurredAt, 'event time');
    nullableHash(raw.evidenceHash, 'event evidence');
    safeId(raw.sourceId, 'event source');
    if (!sources.has(raw.sourceId)) fail('event source reference');
    const sequenceKey = raw.sourceId + ':' + raw.sequence;
    if (eventIds.has(raw.id) || eventSequences.has(sequenceKey)) fail('duplicate event identity/sequence');
    eventIds.add(raw.id);
    eventSequences.add(sequenceKey);
  }

  const callIds = new Set<string>();
  for (const raw of input.accounting) {
    if (!isObject(raw)) fail('accounting object');
    exactKeys(raw, ['callId', 'status', 'reservedTokens', 'attempted', 'usage', 'sourceId'], 'accounting');
    safeId(raw.callId, 'call');
    oneOf(raw.status, ACCOUNTING_STATUSES, 'accounting status');
    safeInt(raw.reservedTokens, 'reserved tokens');
    if (typeof raw.attempted !== 'boolean') fail('attempted flag');
    safeId(raw.sourceId, 'accounting source');
    requireSource(raw.sourceId, sources, 'accounting', 'accounting');
    if (!isObject(raw.usage)) fail('usage evidence object');
    exactKeys(raw.usage, ['state', 'evidenceHash', 'inputTokens', 'outputTokens'], 'usage evidence');
    oneOf(raw.usage.state, USAGE_EVIDENCE_STATES, 'usage evidence state');
    nullableHash(raw.usage.evidenceHash, 'usage evidence');
    nullableInt(raw.usage.inputTokens, 'input tokens');
    nullableInt(raw.usage.outputTokens, 'output tokens');
    if (raw.usage.state === 'verified') {
      if (!raw.attempted || !['receipted', 'reconciled'].includes(raw.status) || raw.usage.evidenceHash === null || raw.usage.inputTokens === null || raw.usage.outputTokens === null) fail('verified usage evidence incomplete');
    } else if (raw.usage.inputTokens !== null || raw.usage.outputTokens !== null) {
      fail('unverified token counts');
    }
    if (raw.usage.state === 'absent' && raw.usage.evidenceHash !== null) fail('absent evidence hash');
    if (raw.status === 'reserved' && (raw.attempted || raw.usage.state !== 'absent')) fail('reserved call contradiction');
    if (raw.status === 'attempted' && !raw.attempted) fail('attempted call contradiction');
    if (raw.status === 'indeterminate' && (!raw.attempted || raw.usage.state === 'verified')) fail('indeterminate call contradiction');
    if (['receipted', 'reconciled'].includes(raw.status) && !raw.attempted) fail('receipt without attempt');
    if (callIds.has(raw.callId)) fail('duplicate call');
    callIds.add(raw.callId);
  }

  const sampleIds = new Set<string>();
  for (const raw of input.resources) {
    if (!isObject(raw)) fail('resource sample object');
    exactKeys(raw, ['id', 'scope', 'observedAt', 'cpuUserMicros', 'cpuSystemMicros', 'rssBytes', 'sourceId'], 'resource sample');
    safeId(raw.id, 'resource sample');
    oneOf(raw.scope, ['process', 'mission', 'task'] as const, 'resource scope');
    safeInt(raw.observedAt, 'resource observedAt');
    nullableInt(raw.cpuUserMicros, 'CPU user');
    nullableInt(raw.cpuSystemMicros, 'CPU system');
    nullableInt(raw.rssBytes, 'RSS');
    safeId(raw.sourceId, 'resource source');
    requireSource(raw.sourceId, sources, 'resource', 'resource');
    if (raw.cpuUserMicros === null && raw.cpuSystemMicros !== null) fail('partial CPU sample');
    if (raw.cpuUserMicros !== null && raw.cpuSystemMicros === null) fail('partial CPU sample');
    if (sampleIds.has(raw.id)) fail('duplicate resource sample');
    sampleIds.add(raw.id);
  }
}

function counts<T extends string>(values: readonly T[], all: readonly T[]): Record<T, number> {
  const result = Object.fromEntries(all.map(value => [value, 0])) as Record<T, number>;
  for (const value of values) result[value] = result[value]! + 1;
  return result;
}

/**
 * Deterministic, in-memory, read-only projection for bounded offline snapshots.
 * No filesystem, database, network, clock, scheduler, model or mutation access.
 */
export function projectSnapshot(snapshot: Readonly<ObservabilitySnapshot>): ObservabilityReport {
  validateSnapshot(snapshot);

  const sources = snapshot.sources.map(source => ({ ...source })).sort((a, b) => compareText(a.id, b.id));
  const missions = snapshot.missions.map(mission => ({ ...mission })).sort((a, b) => compareText(a.id, b.id));
  const events = snapshot.events.map(event => ({ ...event })).sort((a, b) =>
    compareText(a.sourceId, b.sourceId) || a.sequence - b.sequence || compareText(a.id, b.id));
  const accounting = snapshot.accounting.map(call => ({ ...call, usage: { ...call.usage } })).sort((a, b) => a.callId.localeCompare(b.callId));
  const resources = snapshot.resources.map(sample => ({ ...sample })).sort((a, b) =>
    a.observedAt - b.observedAt || compareText(a.id, b.id));

  const failedSources = sources.filter(source => source.integrity === 'failed');
  const uncertainSources = sources.filter(source => source.integrity === 'unverified' || source.integrity === 'unknown');
  const verifiedCalls = accounting.filter(call => call.usage.state === 'verified');
  const unknownUsageCalls = accounting.length - verifiedCalls.length;
  const indeterminateCalls = accounting.filter(call => call.status === 'indeterminate').length;
  const allUsageKnown = accounting.length > 0 && unknownUsageCalls === 0;
  const missingEventTimes = events.filter(event => event.occurredAt === null);
  const rejectedIntegrityEvents = events.filter(event => event.category === 'integrity.rejected');
  const alerts: ProjectionAlert[] = [];

  for (const source of failedSources) alerts.push({
    id: 'source-failed:' + source.id, code: 'source-integrity-failed', severity: 'critical',
    sourceId: source.id, relatedId: null
  });
  for (const source of uncertainSources) alerts.push({
    id: 'source-uncertain:' + source.id, code: 'source-integrity-unverified', severity: 'high',
    sourceId: source.id, relatedId: null
  });
  for (const call of accounting.filter(item => item.status === 'indeterminate')) alerts.push({
    id: 'accounting-indeterminate:' + call.callId, code: 'accounting-indeterminate', severity: 'high',
    sourceId: call.sourceId, relatedId: call.callId
  });
  for (const call of accounting.filter(item => item.attempted && item.usage.state !== 'verified')) alerts.push({
    id: 'accounting-unverified:' + call.callId, code: 'accounting-usage-unverified', severity: 'medium',
    sourceId: call.sourceId, relatedId: call.callId
  });
  for (const event of missingEventTimes) alerts.push({
    id: 'event-time-missing:' + event.id, code: 'event-time-missing', severity: 'medium',
    sourceId: event.sourceId, relatedId: event.id
  });
  for (const event of rejectedIntegrityEvents) alerts.push({
    id: 'integrity-rejected:' + event.id, code: 'integrity-rejected', severity: 'critical',
    sourceId: event.sourceId, relatedId: event.id
  });

  const blocked = failedSources.length > 0 || rejectedIntegrityEvents.length > 0;
  const incomplete = sources.length === 0 || uncertainSources.length > 0 || unknownUsageCalls > 0 || missingEventTimes.length > 0;
  const body = {
    schema: 'CHX012-PROJECTION-1' as const,
    snapshotId: snapshot.snapshotId,
    snapshotHash: digest(snapshot),
    capturedAt: snapshot.capturedAt,
    trustBoundary: 'structural-only' as const,
    dataQuality: blocked ? 'blocked' as const : incomplete ? 'incomplete' as const : 'complete' as const,
    provenance: sources,
    missions: {
      total: missions.length,
      byStatus: counts(missions.map(mission => mission.status), MISSION_STATUSES)
    },
    events: {
      total: events.length,
      byCategory: counts(events.map(event => event.category), EVENT_CATEGORIES)
    },
    accounting: {
      calls: accounting.length,
      reservedTokens: accounting.length ? sumSafe(accounting.map(call => call.reservedTokens), 'reserved tokens total') : null,
      verifiedUsageTokens: verifiedCalls.length
        ? sumSafe(verifiedCalls.map(call => sumSafe([call.usage.inputTokens!, call.usage.outputTokens!], 'usage token total')), 'verified tokens total')
        : null,
      verifiedUsageCalls: verifiedCalls.length,
      unknownUsageCalls,
      indeterminateCalls,
      usageComplete: allUsageKnown
    },
    resources: {
      samples: resources.length,
      cpuSamples: resources.filter(sample => sample.cpuUserMicros !== null && sample.cpuSystemMicros !== null).length,
      memorySamples: resources.filter(sample => sample.rssBytes !== null).length,
      peakRssBytes: resources.reduce<number | null>((peak, sample) =>
        sample.rssBytes === null ? peak : peak === null ? sample.rssBytes : Math.max(peak, sample.rssBytes), null)
    },
    alerts: alerts.sort((a, b) => compareText(a.severity, b.severity) || compareText(a.id, b.id))
  };
  return { ...body, reportHash: digest(body) };
}
