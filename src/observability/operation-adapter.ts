import { inspectIntegrityDocument, isIntegrityStoreInstance } from '../persistence/integrity.js';
import { isSQLiteStoreInstance, readSQLiteDocument } from '../persistence/store.js';
import { digest } from '../genesis/model.js';
import { projectSnapshot, type ObservabilityReport, type ObservabilitySnapshot } from './projection.js';

export type OperationObservation =
  | { status: 'unknown'; reason: 'unsupported-store' | 'missing-document' | 'read-failed' | 'unsupported-base' | 'restore-quarantine' | 'missing-reference' | 'invalid-reference' | 'unsafe-reference' | 'reference-mismatch'; report: null }
  | { status: 'unknown'; reason: 'unverified-source'; report: ObservabilityReport }
  | { status: 'indeterminate'; reason: 'prepared-transaction' | 'reference-changed'; report: null };

/**
 * Reads a document only from the already-open, inspected SQLite implementation.
 * IntegrityStore and arbitrary DocumentStore implementations are rejected because
 * their read paths may recover, reconcile, or otherwise mutate state.
 * OperationQueue instances are not read capabilities: snapshot() delegates to the
 * recovery-capable store read path and must never be probed by this adapter.
 * The document is deliberately not interpreted as operational truth.
 */
export async function observeOperationDocument(
  store: unknown,
  documentId: string,
  snapshotId: string,
  capturedAt: number
): Promise<OperationObservation> {
  try {
    let revision:number,stateHash:string,integrity:'unknown'|'unverified';
    if(isIntegrityStoreInstance(store)){
      const inspected=await inspectIntegrityDocument(store,documentId);
      if(inspected.status==='indeterminate')return{status:'indeterminate',reason:inspected.reason,report:null};
      if(inspected.status==='unknown')return{status:'unknown',reason:inspected.reason,report:null};
      revision=inspected.revision;stateHash=inspected.stateHash;integrity=inspected.integrity;
    }else{
      if (!isSQLiteStoreInstance(store)) return { status: 'unknown', reason: 'unsupported-store', report: null };
      const row = await readSQLiteDocument(store, documentId);
      if (!row) return { status: 'unknown', reason: 'missing-document', report: null };
      revision=row.revision;stateHash=digest(row.state);integrity='unknown';
    }
    const snapshot: ObservabilitySnapshot = {
      schema: 'CHX012-SNAPSHOT-1', snapshotId, capturedAt,
      sources: [{ id: 'operation-store', kind: 'operation', revision, stateHash, integrity }],
      missions: [], events: [], accounting: [], resources: []
    };
    return { status: 'unknown', reason: 'unverified-source', report: projectSnapshot(snapshot) };
  } catch {
    return { status: 'unknown', reason: 'read-failed', report: null };
  }
}
