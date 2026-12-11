import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digest } from '../src/genesis/model.js';
import { projectSnapshot, type ObservabilitySnapshot } from '../src/observability/projection.js';

function fixture(): ObservabilitySnapshot {
  return {
    schema: 'CHX012-SNAPSHOT-1',
    snapshotId: 'offline-fixture-01',
    capturedAt: 1_800_000_000_000,
    sources: [
      { id: 'operation-doc', kind: 'operation', revision: 3, stateHash: digest({ operation: 3 }), integrity: 'verified' },
      { id: 'accounting-doc', kind: 'accounting', revision: 2, stateHash: digest({ accounting: 2 }), integrity: 'verified' },
      { id: 'resource-doc', kind: 'resource', revision: 1, stateHash: digest({ resources: 1 }), integrity: 'verified' }
    ],
    missions: [
      { id: 'MISSION-01', agentId: 'CHX-05', status: 'completed', mandateVersion: 1, mandateHash: digest({ mandate: 1 }), grantHash: digest({ grant: 1 }), sourceId: 'operation-doc' },
      { id: 'MISSION-02', agentId: 'CHX-10', status: 'abstained', mandateVersion: 1, mandateHash: digest({ mandate: 2 }), grantHash: null, sourceId: 'operation-doc' }
    ],
    events: [
      { id: 'EV-01', traceId: 'TRACE-01', sequence: 1, category: 'mission.authorized', missionId: 'MISSION-01', taskId: null, agentId: 'CHX-05', occurredAt: 1_800_000_000_001, evidenceHash: digest({ grant: 1 }), sourceId: 'operation-doc' },
      { id: 'EV-02', traceId: 'TRACE-01', sequence: 2, category: 'task.completed', missionId: 'MISSION-01', taskId: 'TASK-01', agentId: 'CHX-05', occurredAt: 1_800_000_000_010, evidenceHash: digest({ result: 1 }), sourceId: 'operation-doc' }
    ],
    accounting: [
      { callId: 'CALL-01', status: 'receipted', reservedTokens: 100, attempted: true, usage: { state: 'verified', evidenceHash: digest({ receipt: 1 }), inputTokens: 12, outputTokens: 5 }, sourceId: 'accounting-doc' },
      { callId: 'CALL-02', status: 'reserved', reservedTokens: 40, attempted: false, usage: { state: 'absent', evidenceHash: null, inputTokens: null, outputTokens: null }, sourceId: 'accounting-doc' }
    ],
    resources: [
      { id: 'SAMPLE-01', scope: 'process', observedAt: 1_800_000_000_020, cpuUserMicros: 150, cpuSystemMicros: 30, rssBytes: 1_048_576, sourceId: 'resource-doc' },
      { id: 'SAMPLE-02', scope: 'mission', observedAt: 1_800_000_000_030, cpuUserMicros: null, cpuSystemMicros: null, rssBytes: null, sourceId: 'resource-doc' }
    ]
  };
}

test('projection is deterministic, detached and does not mutate the source snapshot', () => {
  const snapshot = fixture();
  const before = structuredClone(snapshot);
  const first = projectSnapshot(snapshot);
  const second = projectSnapshot(snapshot);
  assert.deepEqual(snapshot, before);
  assert.deepEqual(first, second);
  assert.equal(first.snapshotHash, digest(snapshot));
  assert.equal(first.reportHash, digest(Object.fromEntries(Object.entries(first).filter(([key]) => key !== 'reportHash'))));
  assert.equal(first.trustBoundary, 'structural-only');
  assert.equal(first.dataQuality, 'incomplete');
  assert.equal(first.missions.total, 2);
  assert.equal(first.missions.byStatus.completed, 1);
  assert.equal(first.missions.byStatus.abstained, 1);
  assert.equal(first.events.total, 2);
  assert.equal(first.accounting.reservedTokens, 140);
  assert.equal(first.accounting.verifiedUsageTokens, 17);
  assert.equal(first.accounting.verifiedUsageCalls, 1);
  assert.equal(first.accounting.unknownUsageCalls, 1);
  assert.equal(first.accounting.usageComplete, false);
  assert.equal(first.resources.cpuSamples, 1);
  assert.equal(first.resources.memorySamples, 1);
  assert.equal(first.resources.peakRssBytes, 1_048_576);
});

test('missing evidence remains unknown, not zero', () => {
  const snapshot = fixture();
  const report = projectSnapshot({ ...snapshot, accounting: [] });
  assert.equal(report.accounting.reservedTokens, null);
  assert.equal(report.accounting.verifiedUsageTokens, null);
  assert.equal(report.accounting.usageComplete, false);
});

test('failed integrity source blocks the projection and emits a critical alert', () => {
  const snapshot = fixture();
  const sources = snapshot.sources.map((source, index) => index === 0 ? { ...source, integrity: 'failed' as const } : source);
  const report = projectSnapshot({ ...snapshot, sources });
  assert.equal(report.dataQuality, 'blocked');
  assert.ok(report.alerts.some(alert => alert.code === 'source-integrity-failed' && alert.severity === 'critical'));
});

test('indeterminate accounting is visible and never counted as measured usage', () => {
  const snapshot = fixture();
  const accounting = snapshot.accounting.map((call, index) => index === 0 ? {
    ...call, status: 'indeterminate' as const,
    usage: { state: 'unverified' as const, evidenceHash: null, inputTokens: null, outputTokens: null }
  } : call);
  const report = projectSnapshot({ ...snapshot, accounting });
  assert.equal(report.accounting.verifiedUsageTokens, null);
  assert.equal(report.accounting.indeterminateCalls, 1);
  assert.equal(report.dataQuality, 'incomplete');
  assert.ok(report.alerts.some(alert => alert.code === 'accounting-indeterminate'));
});

test('empty source set is incomplete rather than a healthy empty system', () => {
  const snapshot = fixture();
  const report = projectSnapshot({ ...snapshot, sources: [], missions: [], events: [], accounting: [], resources: [] });
  assert.equal(report.dataQuality, 'incomplete');
  assert.equal(report.provenance.length, 0);
});

test('attempted accounting state cannot contradict its attempt flag', () => {
  const snapshot = fixture();
  const accounting = snapshot.accounting.map((call, index) => index === 1 ? { ...call, status: 'attempted' as const } : call);
  assert.throws(() => projectSnapshot({ ...snapshot, accounting }), /attempted call contradiction/);
});

test('token totals reject arithmetic beyond the safe integer range', () => {
  const snapshot = fixture();
  const accounting = snapshot.accounting.map(call => ({ ...call, reservedTokens: Number.MAX_SAFE_INTEGER }));
  assert.throws(() => projectSnapshot({ ...snapshot, accounting }), /reserved tokens total exceeds safe integer range/);
});

test('unknown free-text and unapproved fields are rejected before projection', () => {
  const snapshot = fixture() as ObservabilitySnapshot & { privatePrompt?: string };
  snapshot.privatePrompt = 'must not enter operational telemetry';
  assert.throws(() => projectSnapshot(snapshot), /root schema/);
});

test('untrusted source references and duplicate event sequences are rejected', () => {
  const snapshot = fixture();
  const missions = snapshot.missions.map((mission, index) => index === 0 ? { ...mission, sourceId: 'not-present' } : mission);
  assert.throws(() => projectSnapshot({ ...snapshot, missions }), /mission source reference/);

  const events = snapshot.events.map((event, index) => index === 1 ? { ...event, sequence: 1 } : event);
  assert.throws(() => projectSnapshot({ ...snapshot, events }), /duplicate event identity\/sequence/);
});

test('an integrity rejection event blocks the projection even when source status is verified', () => {
  const snapshot = fixture();
  const events = snapshot.events.map((event, index) => index === 1 ? { ...event, category: 'integrity.rejected' as const } : event);
  const report = projectSnapshot({ ...snapshot, events });
  assert.equal(report.dataQuality, 'blocked');
  assert.ok(report.alerts.some(alert => alert.code === 'integrity-rejected' && alert.severity === 'critical'));
});
