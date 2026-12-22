import { digest } from '../genesis/model.js';
import { verifyCollectiveExecution, type CollectiveExecution } from '../collective/engine.js';
import { validatePlan, type CollectivePlan } from '../collective/planner.js';
import { makeCollectiveSpec } from '../operation/tasks.js';
import {
  isEdenDeliverableBoundToMission,
  isEdenDeliverableContract,
  isEdenMissionContract,
  isEdenOrganizationProfile,
  type EdenDeliverableContract,
  type EdenMissionContract,
  type EdenOrganizationProfile,
} from './product-contract.js';

export interface EdenDeliveryReceipt {
  readonly schema: 'EDEN-DELIVERY-RECEIPT-1';
  readonly id: string;
  readonly organizationId: string;
  readonly missionId: string;
  readonly executionId: string;
  readonly planHash: string;
  readonly specificationHash: string;
  readonly resultHash: string;
  readonly deliverableId: string;
  readonly deliverableHash: string;
  readonly reportPath: string;
  readonly reportHash: string;
  readonly reportBytes: number;
  readonly model: {
    readonly status: 'not-connected';
    readonly provider: null;
    readonly tokens: 0;
  };
  readonly acceptanceStatus: 'pending-human-review';
  readonly trustBoundary: 'local-deterministic-hash';
  readonly issuedAt: number;
  readonly receiptHash: string;
}

export interface EdenDeliveryBundle {
  readonly deliverable: EdenDeliverableContract;
  readonly receipt: EdenDeliveryReceipt;
}

const HASH = /^[a-f0-9]{64}$/;
const ORGANIZATION_ID = /^ORG-[A-F0-9-]{36}$/;
const MISSION_ID = /^EDEN-MISSION-[A-F0-9-]{36}$/;
const EXECUTION_ID = /^CHX008-EDEN-[A-F0-9]{32}$/;
const DELIVERABLE_ID = /^EDEN-DELIVERABLE-[A-F0-9-]{36}$/;
const RECEIPT_ID = /^EDEN-RECEIPT-[A-F0-9-]{36}$/;
const REPORT_PATH = /^var\/console\/reports\/CHX008-[A-Z0-9-]+\.md$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).sort().join(',') === [...keys].sort().join(',');
}

function safeTime(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function stableId(prefix: 'EDEN-DELIVERABLE' | 'EDEN-RECEIPT', seed: unknown): string {
  const hex = digest(seed).slice(0, 32).toUpperCase();
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return prefix + '-' + uuid;
}

function receiptBody(receipt: EdenDeliveryReceipt): Omit<EdenDeliveryReceipt, 'receiptHash'> {
  const { receiptHash: _receiptHash, ...body } = receipt;
  return body;
}

function expectedSpecificationHash(
  profile: EdenOrganizationProfile,
  mission: EdenMissionContract,
  plan: CollectivePlan,
): string {
  return digest(makeCollectiveSpec(plan, undefined, {
    organizationId: profile.organizationId,
    missionId: mission.missionId,
    guardianId: mission.responsibleGuardianId,
  }));
}

export function isEdenDeliveryReceipt(value: unknown): value is EdenDeliveryReceipt {
  if (!isObject(value) || !hasExactKeys(value, [
    'schema', 'id', 'organizationId', 'missionId', 'executionId', 'planHash',
    'specificationHash', 'resultHash', 'deliverableId', 'deliverableHash',
    'reportPath', 'reportHash', 'reportBytes', 'model', 'acceptanceStatus',
    'trustBoundary', 'issuedAt', 'receiptHash',
  ])) return false;
  const receipt = value as unknown as EdenDeliveryReceipt;
  return receipt.schema === 'EDEN-DELIVERY-RECEIPT-1'
    && RECEIPT_ID.test(receipt.id)
    && ORGANIZATION_ID.test(receipt.organizationId)
    && MISSION_ID.test(receipt.missionId)
    && EXECUTION_ID.test(receipt.executionId)
    && HASH.test(receipt.planHash)
    && HASH.test(receipt.specificationHash)
    && HASH.test(receipt.resultHash)
    && DELIVERABLE_ID.test(receipt.deliverableId)
    && HASH.test(receipt.deliverableHash)
    && REPORT_PATH.test(receipt.reportPath)
    && HASH.test(receipt.reportHash)
    && Number.isSafeInteger(receipt.reportBytes) && receipt.reportBytes > 0 && receipt.reportBytes <= 100_000_000
    && isObject(receipt.model)
    && hasExactKeys(receipt.model, ['status', 'provider', 'tokens'])
    && receipt.model.status === 'not-connected'
    && receipt.model.provider === null
    && receipt.model.tokens === 0
    && receipt.acceptanceStatus === 'pending-human-review'
    && receipt.trustBoundary === 'local-deterministic-hash'
    && safeTime(receipt.issuedAt)
    && HASH.test(receipt.receiptHash)
    && receipt.receiptHash === digest(receiptBody(receipt));
}

/**
 * Crea un paquete de entrega direccionado por contenido a partir de un resultado local ya verificado.
 * No ejecuta misiones, persiste artefactos, emite concesiones ni firma aceptaciones.
 */
export function buildEdenDelivery(
  profile: EdenOrganizationProfile,
  mission: EdenMissionContract,
  plan: CollectivePlan,
  result: CollectiveExecution,
  issuedAt = Date.now(),
): EdenDeliveryBundle {
  if (!isEdenOrganizationProfile(profile) || !isEdenMissionContract(mission)
    || !validatePlan(plan) || !verifyCollectiveExecution(plan, result)
    || !safeTime(issuedAt)) throw new TypeError('Evidencia de misión EDEN inválida');
  if (profile.organizationId !== mission.organizationId || mission.lifecycle !== 'approved-for-engine-review'
    || mission.objective !== plan.objective || mission.execution.status !== 'prepared'
    || mission.execution.executionId !== plan.missionId || !mission.execution.queueId
    || mission.inferenceGrant.status !== 'not-issued' || mission.inferenceGrant.grantId !== null
    || mission.inferenceGrant.reservedTokens !== 0
    || result.model.status !== 'not-connected' || result.model.provider !== null || result.model.tokens !== 0) {
    throw new Error('La misión no satisface el flujo local supervisado');
  }
  const specificationHash = expectedSpecificationHash(profile, mission, plan);
  if (mission.execution.specificationHash !== specificationHash) throw new Error('La especificación ejecutada no coincide con la misión aprobada');
  const role = profile.roles.find(item => item.guardianId === mission.responsibleGuardianId);
  if (!role) throw new Error('Mandato del guardián ausente en el perfil');
  const deliverable: EdenDeliverableContract = {
    contractVersion: 1,
    id: stableId('EDEN-DELIVERABLE', [profile.organizationId, mission.missionId, result.resultHash]),
    organizationId: profile.organizationId,
    missionId: mission.missionId,
    title: (mission.title + ' — resultado').slice(0, 160),
    kind: 'report',
    mediaType: 'text/markdown',
    byteLength: result.report.bytes,
    contentHash: result.report.sha256,
    responsibleGuardianId: mission.responsibleGuardianId,
    mandateContractHash: role.contractHash,
    createdAt: issuedAt,
    lifecycle: 'submitted',
  };
  if (!isEdenDeliverableContract(deliverable) || !isEdenDeliverableBoundToMission(profile, mission, deliverable)) {
    throw new Error('Entregable EDEN no vinculado a su mandato y misión');
  }
  const body: Omit<EdenDeliveryReceipt, 'receiptHash'> = {
    schema: 'EDEN-DELIVERY-RECEIPT-1',
    id: stableId('EDEN-RECEIPT', [deliverable.id, specificationHash, result.resultHash]),
    organizationId: profile.organizationId,
    missionId: mission.missionId,
    executionId: plan.missionId,
    planHash: digest(plan),
    specificationHash,
    resultHash: result.resultHash,
    deliverableId: deliverable.id,
    deliverableHash: digest(deliverable),
    reportPath: result.report.path,
    reportHash: result.report.sha256,
    reportBytes: result.report.bytes,
    model: { status: 'not-connected', provider: null, tokens: 0 },
    acceptanceStatus: 'pending-human-review',
    trustBoundary: 'local-deterministic-hash',
    issuedAt,
  };
  const receipt: EdenDeliveryReceipt = { ...body, receiptHash: digest(body) };
  if (!verifyEdenDeliveryReceipt(receipt, deliverable, profile, mission, plan, result)) {
    throw new Error('Recibo EDEN no verificable');
  }
  return { deliverable, receipt };
}

export function verifyEdenDeliveryReceipt(
  receipt: EdenDeliveryReceipt,
  deliverable: EdenDeliverableContract,
  profile: EdenOrganizationProfile,
  mission: EdenMissionContract,
  plan: CollectivePlan,
  result: CollectiveExecution,
): boolean {
  try {
    if (!isEdenDeliveryReceipt(receipt) || !isEdenDeliverableContract(deliverable)
      || !isEdenOrganizationProfile(profile) || !isEdenMissionContract(mission)
      || !validatePlan(plan) || !verifyCollectiveExecution(plan, result)) return false;
    const specificationHash = expectedSpecificationHash(profile, mission, plan);
    const expectedDeliverableId = stableId('EDEN-DELIVERABLE', [profile.organizationId, mission.missionId, result.resultHash]);
    const expectedReceiptId = stableId('EDEN-RECEIPT', [deliverable.id, specificationHash, result.resultHash]);
    return profile.organizationId === mission.organizationId
      && mission.lifecycle === 'approved-for-engine-review'
      && mission.objective === plan.objective
      && mission.execution.status === 'prepared'
      && mission.execution.executionId === plan.missionId
      && mission.execution.specificationHash === specificationHash
      && mission.execution.queueId !== null
      && mission.inferenceGrant.status === 'not-issued'
      && mission.inferenceGrant.grantId === null
      && mission.inferenceGrant.reservedTokens === 0
      && result.model.status === 'not-connected'
      && result.model.provider === null
      && result.model.tokens === 0
      && isEdenDeliverableBoundToMission(profile, mission, deliverable)
      && deliverable.id === expectedDeliverableId
      && deliverable.kind === 'report'
      && deliverable.mediaType === 'text/markdown'
      && deliverable.contentHash === result.report.sha256
      && deliverable.byteLength === result.report.bytes
      && deliverable.lifecycle === 'submitted'
      && receipt.id === expectedReceiptId
      && receipt.organizationId === profile.organizationId
      && receipt.missionId === mission.missionId
      && receipt.executionId === plan.missionId
      && receipt.planHash === digest(plan)
      && receipt.specificationHash === specificationHash
      && receipt.resultHash === result.resultHash
      && receipt.deliverableId === deliverable.id
      && receipt.deliverableHash === digest(deliverable)
      && receipt.reportPath === result.report.path
      && receipt.reportHash === result.report.sha256
      && receipt.reportBytes === result.report.bytes
      && receipt.issuedAt === deliverable.createdAt;
  } catch {
    return false;
  }
}
