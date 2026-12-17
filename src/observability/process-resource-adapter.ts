import process from 'node:process';
import { digest } from '../genesis/model.js';
import { projectSnapshot, type ObservabilityReport, type ObservabilitySnapshot, type ResourceSampleFact } from './projection.js';

const SOURCE_ID = 'local-process-resource-sample';
const ID = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,119}$/;

export type ProcessResourceObservation =
  | { status: 'available'; report: ObservabilityReport; snapshot: ObservabilitySnapshot; trustBoundary: 'structural-only' }
  | { status: 'unknown'; reason: 'invalid-snapshot-id' | 'sample-failed'; report: null; snapshot: null };

/**
 * Capture only in-memory metrics for this Node process. This function does not
 * inspect the console, workers, queues, files, databases, environment or network.
 * The sample is deliberately unverified and reports only process-scoped totals.
 */
export function observeLocalProcessResources(snapshotId: string): ProcessResourceObservation {
  if (!ID.test(snapshotId)) return { status: 'unknown', reason: 'invalid-snapshot-id', report: null, snapshot: null };

  try {
    const cpu = process.cpuUsage();
    const memory = process.memoryUsage();
    const observedAt = Date.now();
    const sample: ResourceSampleFact = {
      id: `process-${snapshotId}`,
      scope: 'process',
      observedAt,
      cpuUserMicros: cpu.user,
      cpuSystemMicros: cpu.system,
      rssBytes: memory.rss,
      sourceId: SOURCE_ID
    };
    const snapshot: ObservabilitySnapshot = {
      schema: 'CHX012-SNAPSHOT-1',
      snapshotId,
      capturedAt: observedAt,
      sources: [{ id: SOURCE_ID, kind: 'resource', revision: 1, stateHash: digest(sample), integrity: 'unverified' }],
      missions: [],
      events: [],
      accounting: [],
      resources: [sample]
    };
    const report = projectSnapshot(snapshot);
    return { status: 'available', report, snapshot, trustBoundary: 'structural-only' };
  } catch {
    return { status: 'unknown', reason: 'sample-failed', report: null, snapshot: null };
  }
}
