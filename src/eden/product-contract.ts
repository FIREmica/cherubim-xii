import type {
  OrganizationDepartment,
  OrganizationMandate,
  OrganizationMission,
  OrganizationRecord,
} from './organizations.js';
import type { EdenPlanCode } from './catalog.js';

export const EDEN_PRODUCT_CONTRACT_VERSION = 1 as const;

export type EdenOrganizationLifecycle = 'draft' | 'active' | 'paused';
export type EdenMissionLifecycle = 'proposed' | 'approved-for-engine-review';
export type EdenDeliverableKind = 'document' | 'report' | 'code-change' | 'dataset' | 'other';
export type EdenDeliverableLifecycle =
  | 'draft'
  | 'submitted'
  | 'accepted'
  | 'rejected'
  | 'revision-requested'
  | 'superseded';
export type EdenAcceptanceDecision = 'accepted' | 'rejected' | 'revision-requested';

export interface EdenDepartmentProfile {
  readonly id: string;
  readonly name: string;
  readonly purpose: string;
  readonly guardianIds: readonly string[];
}

export interface EdenOrganizationalRoleProfile {
  readonly id: string;
  readonly departmentId: string;
  readonly guardianId: string;
  readonly contractHash: string;
  readonly mandate: string;
  readonly responsibilities: readonly string[];
  readonly objectives: readonly string[];
  readonly authority: 'inherited-only';
  readonly executionAuthority: false;
}

export interface EdenOrganizationProfile {
  readonly contractVersion: typeof EDEN_PRODUCT_CONTRACT_VERSION;
  readonly profileType: 'organization';
  readonly organizationId: string;
  readonly name: string;
  readonly sector: string;
  readonly summary: string;
  readonly brief: string;
  readonly plan: EdenPlanCode;
  readonly lifecycle: EdenOrganizationLifecycle;
  readonly departments: readonly EdenDepartmentProfile[];
  readonly roles: readonly EdenOrganizationalRoleProfile[];
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly approvedAt: number | null;
}

export interface EdenMissionContract {
  readonly contractVersion: typeof EDEN_PRODUCT_CONTRACT_VERSION;
  readonly organizationId: string;
  readonly missionId: string;
  readonly title: string;
  readonly objective: string;
  readonly area: string;
  readonly responsibleGuardianId: string;
  readonly priority: 'alta' | 'media' | 'baja';
  readonly successCriteria: string;
  readonly lifecycle: EdenMissionLifecycle;
  readonly declaredBudgetTokens: number;
  readonly executionMode: 'manual';
  readonly createdAt: number;
  readonly approvedAt: number | null;
  readonly technicalGrant: {
    readonly status: 'not-issued';
    readonly grantId: null;
    readonly reservedTokens: 0;
  };
  readonly execution: {
    readonly status: 'not-prepared' | 'prepared';
    readonly executionId: string | null;
    readonly specificationHash: string | null;
    readonly queueId: string | null;
  };
}

export interface EdenDeliverableContract {
  readonly contractVersion: typeof EDEN_PRODUCT_CONTRACT_VERSION;
  readonly id: string;
  readonly organizationId: string;
  readonly missionId: string;
  readonly title: string;
  readonly kind: EdenDeliverableKind;
  readonly mediaType: string;
  readonly byteLength: number;
  readonly contentHash: string;
  readonly responsibleGuardianId: string;
  readonly mandateContractHash: string;
  readonly createdAt: number;
  readonly lifecycle: EdenDeliverableLifecycle;
}

export interface EdenAcceptanceCriterion {
  readonly criterionId: string;
  readonly outcome: 'pass' | 'fail' | 'not-applicable';
  readonly evidenceHash: string | null;
}

export interface EdenAcceptanceRecord {
  readonly contractVersion: typeof EDEN_PRODUCT_CONTRACT_VERSION;
  readonly id: string;
  readonly organizationId: string;
  readonly missionId: string;
  readonly deliverableId: string;
  readonly decision: EdenAcceptanceDecision;
  readonly reviewerAuthority: 'human-supervisor';
  readonly reviewedAt: number;
  readonly criteria: readonly EdenAcceptanceCriterion[];
  readonly signatureStatus: 'not-represented';
}

const ORGANIZATION_ID = /^ORG-[A-F0-9-]{36}$/;
const MISSION_ID = /^EDEN-MISSION-[A-F0-9-]{36}$/;
const DELIVERABLE_ID = /^EDEN-DELIVERABLE-[A-F0-9-]{36}$/;
const ACCEPTANCE_ID = /^EDEN-ACCEPTANCE-[A-F0-9-]{36}$/;
const GUARDIAN_ID = /^CHX-(0[1-9]|1[0-2])$/;
const HASH = /^[a-f0-9]{64}$/;
const EXECUTION_ID = /^CHX008-EDEN-[A-F0-9]{32}$/;
const QUEUE_ID = /^console-operation-[a-f0-9-]{36}$/;
const PLAN_CODES = new Set<EdenPlanCode>(['free', 'professional', 'business', 'enterprise']);
const DELIVERABLE_KINDS = new Set<EdenDeliverableKind>(['document', 'report', 'code-change', 'dataset', 'other']);
const DELIVERABLE_STATES = new Set<EdenDeliverableLifecycle>(['draft', 'submitted', 'accepted', 'rejected', 'revision-requested', 'superseded']);
const ACCEPTANCE_DECISIONS = new Set<EdenAcceptanceDecision>(['accepted', 'rejected', 'revision-requested']);

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).sort().join(',') === [...keys].sort().join(',');
}

function boundedText(value: unknown, max: number, required = false): value is string {
  return typeof value === 'string' && value.length <= max && value.trim() === value && (!required || value.length > 0);
}

function safeTime(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function boundedStringList(value: unknown, maxItems: number, maxLength: number): value is readonly string[] {
  return Array.isArray(value)
    && value.length <= maxItems
    && value.every(item => boundedText(item, maxLength, true));
}

export function isEdenOrganizationProfile(value: unknown): value is EdenOrganizationProfile {
  if (!isObject(value) || !hasExactKeys(value, [
    'contractVersion', 'profileType', 'organizationId', 'name', 'sector', 'summary', 'brief',
    'plan', 'lifecycle', 'departments', 'roles', 'createdAt', 'updatedAt', 'approvedAt',
  ])) return false;
  const profile = value as unknown as EdenOrganizationProfile;
  if (profile.contractVersion !== EDEN_PRODUCT_CONTRACT_VERSION || profile.profileType !== 'organization'
    || !ORGANIZATION_ID.test(profile.organizationId) || !boundedText(profile.name, 120, true)
    || !boundedText(profile.sector, 120) || !boundedText(profile.summary, 1200)
    || !boundedText(profile.brief, 2000, true) || !PLAN_CODES.has(profile.plan)
    || !['draft', 'active', 'paused'].includes(profile.lifecycle)
    || !safeTime(profile.createdAt) || !safeTime(profile.updatedAt) || profile.updatedAt < profile.createdAt
    || (profile.lifecycle === 'draft' ? profile.approvedAt !== null : !safeTime(profile.approvedAt))
    || !Array.isArray(profile.departments) || profile.departments.length > 6
    || !Array.isArray(profile.roles) || profile.roles.length < 1 || profile.roles.length > 12) return false;

  const departmentByGuardian = new Map<string, string>();
  const departmentIds = new Set<string>();
  for (const department of profile.departments) {
    if (!isObject(department) || !hasExactKeys(department, ['id', 'name', 'purpose', 'guardianIds'])
      || !boundedText(department.id, 40, true) || !/^[a-z0-9-]+$/.test(department.id)
      || !boundedText(department.name, 120, true) || !boundedText(department.purpose, 500)
      || !boundedStringList(department.guardianIds, 12, 12) || departmentIds.has(department.id)) return false;
    departmentIds.add(department.id);
    for (const guardianId of department.guardianIds) {
      if (!GUARDIAN_ID.test(guardianId) || departmentByGuardian.has(guardianId)) return false;
      departmentByGuardian.set(guardianId, department.id);
    }
  }

  const roleGuardians = new Set<string>();
  for (const role of profile.roles) {
    if (!isObject(role) || !hasExactKeys(role, [
      'id', 'departmentId', 'guardianId', 'contractHash', 'mandate', 'responsibilities',
      'objectives', 'authority', 'executionAuthority',
    ]) || typeof role.id !== 'string' || typeof role.departmentId !== 'string' || typeof role.guardianId !== 'string'
      || !GUARDIAN_ID.test(role.guardianId) || roleGuardians.has(role.guardianId)
      || role.departmentId !== departmentByGuardian.get(role.guardianId)
      || role.id !== profile.organizationId + ':' + role.guardianId
      || typeof role.contractHash !== 'string' || !HASH.test(role.contractHash) || !boundedText(role.mandate, 500)
      || !boundedStringList(role.responsibilities, 6, 200)
      || !boundedStringList(role.objectives, 6, 240)
      || role.authority !== 'inherited-only' || role.executionAuthority !== false) return false;
    roleGuardians.add(role.guardianId);
  }
  return roleGuardians.size === departmentByGuardian.size;
}

/** A read-only product projection. It does not create user accounts or new authority. */
export function toEdenOrganizationProfile(record: OrganizationRecord): EdenOrganizationProfile {
  if (!record || !Array.isArray(record.departments) || !Array.isArray(record.mandates)) {
    throw new TypeError('Registro de organización EDEN inválido');
  }
  const departments: EdenDepartmentProfile[] = record.departments.map((department: OrganizationDepartment) => ({
    id: department.id,
    name: department.name,
    purpose: department.purpose,
    guardianIds: [...department.guardians],
  }));
  const roles: EdenOrganizationalRoleProfile[] = record.mandates.map((mandate: OrganizationMandate) => {
    const department = departments.find(item => item.guardianIds.includes(mandate.guardianId));
    if (!department) throw new TypeError('Mandato sin departamento organizacional');
    return {
      id: record.id + ':' + mandate.guardianId,
      departmentId: department.id,
      guardianId: mandate.guardianId,
      contractHash: mandate.contractHash,
      mandate: mandate.mandate,
      responsibilities: [...mandate.responsibilities],
      objectives: [...mandate.objectives],
      authority: 'inherited-only',
      executionAuthority: false,
    };
  });
  const profile: EdenOrganizationProfile = {
    contractVersion: EDEN_PRODUCT_CONTRACT_VERSION,
    profileType: 'organization',
    organizationId: record.id,
    name: record.name,
    sector: record.sector,
    summary: record.summary,
    brief: record.brief,
    plan: record.plan,
    lifecycle: record.status,
    departments,
    roles,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    approvedAt: record.approvedAt,
  };
  if (!isEdenOrganizationProfile(profile)) throw new TypeError('Proyección de perfil EDEN inválida');
  return profile;
}

export function isEdenMissionContract(value: unknown): value is EdenMissionContract {
  if (!isObject(value) || !hasExactKeys(value, [
    'contractVersion', 'organizationId', 'missionId', 'title', 'objective', 'area',
    'responsibleGuardianId', 'priority', 'successCriteria', 'lifecycle', 'declaredBudgetTokens', 'executionMode', 'createdAt',
    'approvedAt', 'technicalGrant', 'execution',
  ])) return false;
  const mission = value as unknown as EdenMissionContract;
  if (mission.contractVersion !== EDEN_PRODUCT_CONTRACT_VERSION || !ORGANIZATION_ID.test(mission.organizationId)
    || !MISSION_ID.test(mission.missionId) || !boundedText(mission.title, 160, true)
    || !boundedText(mission.objective, 1200) || !boundedText(mission.area, 32, true)
    || !GUARDIAN_ID.test(mission.responsibleGuardianId)
    || !['alta', 'media', 'baja'].includes(mission.priority) || !boundedText(mission.successCriteria, 600)
    || !['proposed', 'approved-for-engine-review'].includes(mission.lifecycle)
    || !Number.isSafeInteger(mission.declaredBudgetTokens) || mission.declaredBudgetTokens < 0 || mission.declaredBudgetTokens > 100_000_000
    || mission.executionMode !== 'manual' || !safeTime(mission.createdAt)
    || (mission.lifecycle === 'proposed' ? mission.approvedAt !== null : !safeTime(mission.approvedAt))
    || !isObject(mission.technicalGrant) || !hasExactKeys(mission.technicalGrant, ['status', 'grantId', 'reservedTokens'])
    || mission.technicalGrant.status !== 'not-issued' || mission.technicalGrant.grantId !== null
    || mission.technicalGrant.reservedTokens !== 0
    || !isObject(mission.execution) || !hasExactKeys(mission.execution, ['status', 'executionId', 'specificationHash', 'queueId'])) return false;
  const execution = mission.execution;
  return execution.status === 'not-prepared'
    ? execution.executionId === null && execution.specificationHash === null && execution.queueId === null
    : execution.status === 'prepared' && typeof execution.executionId === 'string' && EXECUTION_ID.test(execution.executionId)
      && typeof execution.specificationHash === 'string' && HASH.test(execution.specificationHash)
      && typeof execution.queueId === 'string' && QUEUE_ID.test(execution.queueId)
      && mission.lifecycle === 'approved-for-engine-review';
}

/** Maps the existing persisted mission without issuing a grant or changing its lifecycle. */
export function toEdenMissionContract(organization: OrganizationRecord, mission: OrganizationMission): EdenMissionContract {
  if (!organization.mandates.some(item => item.guardianId === mission.guardianId)
    || mission.executionMode !== 'manual' || mission.grantStatus !== 'not-issued'
    || mission.grantId !== null || mission.reservedTokens !== 0) {
    throw new TypeError('La misión no cumple el límite de autoridad EDEN');
  }
  const contract: EdenMissionContract = {
    contractVersion: EDEN_PRODUCT_CONTRACT_VERSION,
    organizationId: organization.id,
    missionId: mission.id,
    title: mission.title,
    objective: mission.objective,
    area: mission.area,
    responsibleGuardianId: mission.guardianId,
    priority: mission.priority,
    successCriteria: mission.successCriteria,
    lifecycle: mission.status,
    declaredBudgetTokens: mission.budgetTokens,
    executionMode: 'manual',
    createdAt: mission.createdAt,
    approvedAt: mission.approvedAt,
    technicalGrant: { status: 'not-issued', grantId: null, reservedTokens: 0 },
    execution: {
      status: mission.engineStatus,
      executionId: mission.engineExecutionId,
      specificationHash: mission.engineSpecHash,
      queueId: mission.engineQueueId,
    },
  };
  if (!isEdenMissionContract(contract)) throw new TypeError('Contrato de misión EDEN inválido');
  return contract;
}

export function isEdenDeliverableContract(value: unknown): value is EdenDeliverableContract {
  if (!isObject(value) || !hasExactKeys(value, [
    'contractVersion', 'id', 'organizationId', 'missionId', 'title', 'kind', 'mediaType',
    'byteLength', 'contentHash', 'responsibleGuardianId', 'mandateContractHash', 'createdAt', 'lifecycle',
  ])) return false;
  const deliverable = value as unknown as EdenDeliverableContract;
  return deliverable.contractVersion === EDEN_PRODUCT_CONTRACT_VERSION
    && DELIVERABLE_ID.test(deliverable.id)
    && ORGANIZATION_ID.test(deliverable.organizationId)
    && MISSION_ID.test(deliverable.missionId)
    && boundedText(deliverable.title, 160, true)
    && DELIVERABLE_KINDS.has(deliverable.kind)
    && typeof deliverable.mediaType === 'string'
    && /^[a-z0-9][a-z0-9!#$&^_.+-]{0,63}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,63}$/i.test(deliverable.mediaType)
    && Number.isSafeInteger(deliverable.byteLength) && deliverable.byteLength >= 0 && deliverable.byteLength <= 100_000_000
    && HASH.test(deliverable.contentHash)
    && GUARDIAN_ID.test(deliverable.responsibleGuardianId)
    && HASH.test(deliverable.mandateContractHash)
    && safeTime(deliverable.createdAt)
    && DELIVERABLE_STATES.has(deliverable.lifecycle);
}

export function isEdenDeliverableBoundToMission(
  profile: EdenOrganizationProfile,
  mission: EdenMissionContract,
  deliverable: EdenDeliverableContract,
): boolean {
  if (!isEdenOrganizationProfile(profile) || !isEdenMissionContract(mission) || !isEdenDeliverableContract(deliverable)) return false;
  const role = profile.roles.find(item => item.guardianId === mission.responsibleGuardianId);
  return profile.organizationId === mission.organizationId
    && deliverable.organizationId === mission.organizationId
    && deliverable.missionId === mission.missionId
    && deliverable.responsibleGuardianId === mission.responsibleGuardianId
    && !!role && deliverable.mandateContractHash === role.contractHash;
}

export function isEdenAcceptanceRecord(value: unknown): value is EdenAcceptanceRecord {
  if (!isObject(value) || !hasExactKeys(value, [
    'contractVersion', 'id', 'organizationId', 'missionId', 'deliverableId', 'decision',
    'reviewerAuthority', 'reviewedAt', 'criteria', 'signatureStatus',
  ])) return false;
  const acceptance = value as unknown as EdenAcceptanceRecord;
  if (acceptance.contractVersion !== EDEN_PRODUCT_CONTRACT_VERSION || !ACCEPTANCE_ID.test(acceptance.id)
    || !ORGANIZATION_ID.test(acceptance.organizationId) || !MISSION_ID.test(acceptance.missionId)
    || !DELIVERABLE_ID.test(acceptance.deliverableId) || !ACCEPTANCE_DECISIONS.has(acceptance.decision)
    || acceptance.reviewerAuthority !== 'human-supervisor' || !safeTime(acceptance.reviewedAt)
    || acceptance.signatureStatus !== 'not-represented' || !Array.isArray(acceptance.criteria)
    || acceptance.criteria.length < 1 || acceptance.criteria.length > 20) return false;
  const ids = new Set<string>();
  for (const criterion of acceptance.criteria) {
    if (!isObject(criterion) || !hasExactKeys(criterion, ['criterionId', 'outcome', 'evidenceHash'])
      || !boundedText(criterion.criterionId, 80, true) || ids.has(criterion.criterionId)
      || typeof criterion.outcome !== 'string' || !['pass', 'fail', 'not-applicable'].includes(criterion.outcome)
      || (criterion.evidenceHash !== null && (typeof criterion.evidenceHash !== 'string' || !HASH.test(criterion.evidenceHash)))) return false;
    ids.add(criterion.criterionId);
  }
  if (acceptance.decision === 'accepted') return acceptance.criteria.every(item => item.outcome === 'pass');
  if (acceptance.decision === 'rejected') return acceptance.criteria.some(item => item.outcome === 'fail');
  return acceptance.criteria.some(item => item.outcome !== 'pass');
}

/** Acceptance metadata is not a signature and cannot itself authorize an operation. */
export function matchesEdenAcceptance(
  acceptance: EdenAcceptanceRecord,
  deliverable: EdenDeliverableContract,
): boolean {
  if (!isEdenAcceptanceRecord(acceptance) || !isEdenDeliverableContract(deliverable)
    || deliverable.lifecycle !== 'submitted') return false;
  return acceptance.organizationId === deliverable.organizationId
    && acceptance.missionId === deliverable.missionId
    && acceptance.deliverableId === deliverable.id;
}

const DELIVERABLE_TRANSITIONS: Readonly<Record<EdenDeliverableLifecycle, readonly EdenDeliverableLifecycle[]>> = {
  draft: ['submitted'],
  submitted: ['accepted', 'rejected', 'revision-requested'],
  accepted: ['superseded'],
  rejected: ['superseded'],
  'revision-requested': ['submitted', 'superseded'],
  superseded: [],
};

export function canTransitionEdenDeliverable(
  from: EdenDeliverableLifecycle,
  to: EdenDeliverableLifecycle,
): boolean {
  return DELIVERABLE_STATES.has(from) && DELIVERABLE_STATES.has(to)
    && DELIVERABLE_TRANSITIONS[from].includes(to);
}
