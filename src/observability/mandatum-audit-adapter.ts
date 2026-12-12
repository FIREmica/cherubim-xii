import { readMandatumReadonly, type MandatumState } from '../mandatum/engine.js';
import { digest } from '../genesis/model.js';
import { projectSnapshot, type EventCategory, type ObservabilityReport, type ObservabilitySnapshot } from './projection.js';

const SOURCE_ID = 'mandatum-command-ledger';
const CATEGORY: Readonly<Record<string, EventCategory>> = {
  'mandatum:assign': 'mandate.assigned',
  'mandatum:review': 'mandate.reviewed',
  'mandatum:suspend': 'mandate.suspended',
  'mandatum:resume': 'mandate.resumed',
  'mandatum:revoke': 'mandate.revoked',
  'eden-prepare': 'mandate.preview.prepared',
  'eden-refresh': 'mandate.preview.refreshed'
};

export type MandatumAuditObservation =
  | {status:'unknown';reason:'unsupported-source'|'read-failed'|'missing-document'|'invalid-source'|'empty-ledger'|'unsupported-event'|'invalid-event';report:null}
  | {status:'indeterminate';reason:'prepared-transaction'|'reference-changed';report:null}
  | {status:'unknown';reason:'unverified-anchor';report:ObservabilityReport;sourceEvents:readonly MandatumState['commands'][number][];signatureVerification:'valid-under-supplied-keys';trustBoundary:'structural-only'};

function eventKind(event:MandatumState['commands'][number]):string {
  const payload=event.payload as unknown as Record<string,unknown>;
  return payload.kind==='mandatum'&&typeof payload.action==='string'?`mandatum:${payload.action}`:String(payload.kind);
}

/** Observe only a constructed Mandatum instance through its captured integrity inspector. */
export async function observeMandatumAudit(source:unknown,snapshotId:string,capturedAt:number):Promise<MandatumAuditObservation>{
  const read=await readMandatumReadonly(source);
  if(read.status==='indeterminate')return{status:'indeterminate',reason:read.reason,report:null};
  if(read.status==='unknown'){
    const reason=read.reason==='unsupported-instance'?'unsupported-source':read.reason==='missing-document'?'missing-document':read.reason==='read-failed'?'read-failed':'invalid-source';
    return{status:'unknown',reason,report:null};
  }
  const events=read.proof.payload.commands;
  if(!events.length)return{status:'unknown',reason:'empty-ledger',report:null};
  const facts:ObservabilitySnapshot['events'][number][]=[];
  for(let index=0;index<events.length;index++){
    const event=events[index]!;const category=CATEGORY[eventKind(event)];
    if(!category)return{status:'unknown',reason:'unsupported-event',report:null};
    const payload=event.payload as unknown as Record<string,unknown>;
    if(!Number.isSafeInteger(payload.at)||typeof payload.nonce!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(payload.nonce))return{status:'unknown',reason:'invalid-event',report:null};
    facts.push({id:`mandatum-event-${index+1}`,traceId:`mandatum-${payload.nonce}`,sequence:index+1,category,missionId:null,taskId:null,agentId:null,occurredAt:payload.at as number,evidenceHash:digest(event),sourceId:SOURCE_ID});
  }
  const snapshot:ObservabilitySnapshot={schema:'CHX012-SNAPSHOT-1',snapshotId,capturedAt,sources:[{id:SOURCE_ID,kind:'mandatum',revision:read.revision,stateHash:read.stateHash,integrity:'unverified'}],missions:[],events:facts,accounting:[],resources:[]};
  try{return{status:'unknown',reason:'unverified-anchor',report:projectSnapshot(snapshot),sourceEvents:structuredClone(events),signatureVerification:read.signatureVerification,trustBoundary:read.trustBoundary};}
  catch{return{status:'unknown',reason:'invalid-event',report:null};}
}
