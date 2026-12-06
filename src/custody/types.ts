import type { Signed, Task, Output } from '../genesis/model.js';
export interface Certificate { kind: 'human-key'; id: string; role: 'human-supervisor'; publicKey: string; epoch: number; notBefore: number; notAfter: number; globalUnits: number }
export interface MissionGrant { kind: 'mission-grant'; id: string; missionId: string; planHash: string; keyId: string; epoch: number; issuedAt: number; expiresAt: number; maxUnits: number; agentUnits: number; nonce: string }
export interface MissionControl { kind: 'cancel-mission' | 'revoke-mission'; missionId: string; keyId: string; nonce: string }
export interface Rotation { kind: 'rotate'; nonce: string; certificate: Signed<Certificate> }
export interface Renewal { kind: 'renew-certificate'; nonce: string; certificate: Signed<Certificate> }
export interface KeyRevocation { kind: 'revoke-key'; keyId: string; nonce: string }
export interface Invalidation { kind: 'invalidate-cache'; nonce: string }
export interface CustodyPlan { id: string; scope: 'synthetic-v1'; tasks: Task[]; budget: number; agentBudget: number; contextMode: 'minimal' | 'reference' }
export interface Metrics { units: number; perAgent: Record<string, number>; contextBytes: number; referenceBytes: number; cacheHits: number; modelTokens: 0; tokensSaved: null }
export interface MissionRecord { plan: CustodyPlan; status: 'creada' | 'autorizada' | 'ejecutando' | 'completada' | 'cancelada'; grant: Signed<MissionGrant> | null; revoked: boolean; outputs: Output[]; metrics: Metrics }
export interface CustodyEvent { seq: number; kind: string; missionId: string; actor: string; detail: string; stateHash: string; previous: string; hash: string }
export interface Ledger { schema: 2; revision: number; root: string; certificates: Signed<Certificate>[]; revokedKeys: string[]; nonces: string[]; missions: Record<string, MissionRecord>; events: CustodyEvent[]; globalUnits: number; cache: Record<string, Output>; cacheVersion: string }
export interface Checkpoint { schema: 'CHX-CUSTODY-1'; revision: number; ledger: Ledger }
export type SignedCheckpoint = Signed<Checkpoint>;
