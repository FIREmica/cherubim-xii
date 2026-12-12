import { isSQLiteStoreInstance, readSQLiteDocument } from '../persistence/store.js';
import { digest } from '../genesis/model.js';
import { projectSnapshot, type ObservabilityReport, type ObservabilitySnapshot } from './projection.js';

export type OperationObservation =
  | { status: 'unknown'; reason: 'unsupported-store' | 'missing-document' | 'read-failed'; report: null }
  | { status: 'unknown'; reason: 'unverified-source'; report: ObservabilityReport };

/**
 * Reads a document only from the already-open, inspected SQLite implementation.
 * IntegrityStore and arbitrary DocumentStore implementations are rejected because
 * their read paths may recover, reconcile, or otherwise mutate state.
 * The document is deliberately not interpreted as operational truth.
 */
export async function observeOperationDocument(
  store: unknown,
  documentId: string,
  snapshotId: string,
  capturedAt: number
): Promise<OperationObservation> {
  try {
    if (!isSQLiteStoreInstance(store)) return { status: 'unknown', reason: 'unsupported-store', report: null };
    const row = await readSQLiteDocument(store, documentId);
    if (!row) return { status: 'unknown', reason: 'missing-document', report: null };
    const snapshot: ObservabilitySnapshot = {
      schema: 'CHX012-SNAPSHOT-1', snapshotId, capturedAt,
      sources: [{ id: 'operation-store', kind: 'operation', revision: row.revision, stateHash: digest(row.state), integrity: 'unknown' }],
      missions: [], events: [], accounting: [], resources: []
    };
    return { status: 'unknown', reason: 'unverified-source', report: projectSnapshot(snapshot) };
  } catch {
    return { status: 'unknown', reason: 'read-failed', report: null };
  }
}
