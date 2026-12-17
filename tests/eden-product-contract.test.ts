import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { OrganizationMission, OrganizationRecord } from '../src/eden/organizations.js';
import {
  canTransitionEdenDeliverable,
  isEdenAcceptanceRecord,
  isEdenDeliverableBoundToMission,
  isEdenDeliverableContract,
  isEdenMissionContract,
  isEdenOrganizationProfile,
  matchesEdenAcceptance,
  toEdenMissionContract,
  toEdenOrganizationProfile,
  type EdenAcceptanceRecord,
  type EdenDeliverableContract,
} from '../src/eden/product-contract.js';

const guardians = Array.from({ length: 12 }, (_, index) => `CHX-${String(index + 1).padStart(2, '0')}`);
const organizationId = 'ORG-123E4567-E89B-42D3-A456-426614174000';
const missionId = 'EDEN-MISSION-123E4567-E89B-42D3-A456-426614174000';
const deliverableId = 'EDEN-DELIVERABLE-123E4567-E89B-42D3-A456-426614174000';
const acceptanceId = 'EDEN-ACCEPTANCE-123E4567-E89B-42D3-A456-426614174000';
const hash = 'a'.repeat(64);

function organization(): OrganizationRecord {
  const departments = [
    { id: 'custodia', name: 'CUSTODIA', purpose: 'Seguridad', guardians: guardians.slice(0, 3) },
    { id: 'ministerium', name: 'MINISTERIUM', purpose: 'Ejecución', guardians: guardians.slice(3, 6) },
    { id: 'foedus', name: 'FOEDUS', purpose: 'Coordinación', guardians: guardians.slice(6, 9) },
    { id: 'vigilantia', name: 'VIGILANTIA', purpose: 'Observación', guardians: guardians.slice(9, 12) },
  ];
  return {
    schema: 1, id: organizationId, revision: 1, name: 'Organización de prueba', sector: 'Tecnología',
    summary: 'Perfil sintético', brief: 'Objetivo de prueba suficientemente descriptivo.',
    status: 'active', plan: 'professional',
    planLimits: { organizations: 3, missionsPerMonth: 30, mandateSlots: 12, declaredBudgetUsd: 2000 },
    monthlyBudget: 500, currency: 'USD', departments,
    mandates: guardians.map(guardianId => ({
      guardianId, contractHash: hash, mandate: 'Mandato heredado', responsibilities: ['Revisar'],
      tools: [], objectives: ['Calidad'], authority: 'inherited-only', executionAuthority: false,
    })),
    tools: [], resources: [], commercialGoals: [], successMetrics: [], risks: [],
    proposalSource: 'local-deterministic-template', baseMandatumCatalogHash: hash,
    createdAt: 100, updatedAt: 100, approvedAt: 100, missions: [],
  };
}

function mission(): OrganizationMission {
  return {
    id: missionId, title: 'Revisar entregable', objective: 'Validar un resultado sintético.',
    area: 'developer', guardianId: 'CHX-04', priority: 'alta', successCriteria: 'Criterios reproducibles.',
    budgetTokens: 1200, status: 'approved-for-engine-review', executionMode: 'manual',
    grantStatus: 'not-issued', grantId: null, reservedTokens: 0, approvedAt: 110,
    engineStatus: 'not-prepared', engineExecutionId: null, engineSpecHash: null,
    engineQueueId: null, createdAt: 105,
  };
}

function deliverable(lifecycle: EdenDeliverableContract['lifecycle'] = 'submitted'): EdenDeliverableContract {
  return {
    contractVersion: 1, id: deliverableId, organizationId, missionId, title: 'Informe sintético',
    kind: 'report', mediaType: 'application/pdf', byteLength: 1024, contentHash: 'b'.repeat(64),
    responsibleGuardianId: 'CHX-04', mandateContractHash: hash, createdAt: 120, lifecycle,
  };
}

function acceptance(decision: EdenAcceptanceRecord['decision'] = 'accepted'): EdenAcceptanceRecord {
  return {
    contractVersion: 1, id: acceptanceId, organizationId, missionId, deliverableId, decision,
    reviewerAuthority: 'human-supervisor', reviewedAt: 130,
    criteria: [{ criterionId: 'correctness', outcome: decision === 'accepted' ? 'pass' : 'fail', evidenceHash: 'c'.repeat(64) }],
    signatureStatus: 'not-represented',
  };
}

test('organization profile is a read-only projection over existing departments and inherited mandates', () => {
  const profile = toEdenOrganizationProfile(organization());
  assert.equal(profile.profileType, 'organization');
  assert.equal(profile.roles.length, 12);
  assert.equal(profile.departments.length, 4);
  assert.equal(profile.roles[3]?.guardianId, 'CHX-04');
  assert.equal(profile.roles[3]?.departmentId, 'ministerium');
  assert.equal(profile.roles.every(role => role.authority === 'inherited-only' && role.executionAuthority === false), true);
  assert.equal(Object.hasOwn(profile.roles[3]!, 'tools'), false);
  assert.equal(isEdenOrganizationProfile(profile), true);
  assert.equal(Object.hasOwn(profile, 'userId'), false);
});

test('organization profile rejects role escalation, duplicate guardians and unknown fields', () => {
  const profile = toEdenOrganizationProfile(organization());
  const escalated = structuredClone(profile) as unknown as { roles: Array<Record<string, unknown>> };
  escalated.roles[0]!.executionAuthority = true;
  assert.equal(isEdenOrganizationProfile(escalated), false);
  const duplicate = structuredClone(profile) as unknown as { roles: Array<Record<string, unknown>> };
  duplicate.roles[1]!.guardianId = duplicate.roles[0]!.guardianId;
  assert.equal(isEdenOrganizationProfile(duplicate), false);
  assert.equal(isEdenOrganizationProfile({ ...profile, unexpected: true }), false);
});

test('mission projection preserves manual execution and never creates a technical grant', () => {
  const contract = toEdenMissionContract(organization(), mission());
  assert.equal(contract.lifecycle, 'approved-for-engine-review');
  assert.equal(contract.declaredBudgetTokens, 1200);
  assert.equal(contract.executionMode, 'manual');
  assert.deepEqual(contract.technicalGrant, { status: 'not-issued', grantId: null, reservedTokens: 0 });
  assert.deepEqual(contract.execution, { status: 'not-prepared', executionId: null, specificationHash: null, queueId: null });
  assert.equal(isEdenMissionContract(contract), true);
});

test('mission contract rejects grant issuance and malformed execution bindings', () => {
  const contract = toEdenMissionContract(organization(), mission());
  const grant = structuredClone(contract) as unknown as { technicalGrant: Record<string, unknown> };
  grant.technicalGrant.grantId = 'grant-created';
  assert.equal(isEdenMissionContract(grant), false);
  const execution = structuredClone(contract) as unknown as { execution: Record<string, unknown> };
  execution.execution = { status: 'prepared', executionId: 'invalid', specificationHash: hash, queueId: 'invalid' };
  assert.equal(isEdenMissionContract(execution), false);
});

test('deliverable metadata binds to the organization mission and inherited role hash', () => {
  const profile = toEdenOrganizationProfile(organization());
  const missionContract = toEdenMissionContract(organization(), mission());
  const artifact = deliverable();
  assert.equal(isEdenDeliverableContract(artifact), true);
  assert.equal(isEdenDeliverableBoundToMission(profile, missionContract, artifact), true);
  assert.equal(Object.hasOwn(artifact, 'content'), false);
  assert.equal(isEdenDeliverableBoundToMission(profile, missionContract, { ...artifact, mandateContractHash: 'd'.repeat(64) }), false);
});

test('deliverable contract rejects unsafe size, bad hashes and extra payload fields', () => {
  const artifact = deliverable();
  assert.equal(isEdenDeliverableContract({ ...artifact, byteLength: 100_000_001 }), false);
  assert.equal(isEdenDeliverableContract({ ...artifact, contentHash: 'bad' }), false);
  assert.equal(isEdenDeliverableContract({ ...artifact, content: 'unbounded payload' }), false);
});

test('deliverable lifecycle allows only explicit forward transitions', () => {
  assert.equal(canTransitionEdenDeliverable('draft', 'submitted'), true);
  assert.equal(canTransitionEdenDeliverable('submitted', 'accepted'), true);
  assert.equal(canTransitionEdenDeliverable('submitted', 'revision-requested'), true);
  assert.equal(canTransitionEdenDeliverable('accepted', 'draft'), false);
  assert.equal(canTransitionEdenDeliverable('superseded', 'submitted'), false);
});

test('acceptance record requires a human-supervisor decision and matching submitted deliverable', () => {
  const record = acceptance();
  const artifact = deliverable('submitted');
  assert.equal(isEdenAcceptanceRecord(record), true);
  assert.equal(matchesEdenAcceptance(record, artifact), true);
  assert.equal(matchesEdenAcceptance(record, deliverable('draft')), false);
  assert.equal(record.signatureStatus, 'not-represented');
});

test('acceptance decisions must agree with criterion outcomes and reject extra fields', () => {
  assert.equal(isEdenAcceptanceRecord(acceptance('accepted')), true);
  assert.equal(isEdenAcceptanceRecord({ ...acceptance('accepted'), criteria: [{ criterionId: 'x', outcome: 'fail', evidenceHash: hash }] }), false);
  assert.equal(isEdenAcceptanceRecord({ ...acceptance(), extra: 'not allowed' }), false);
  assert.equal(isEdenAcceptanceRecord({ ...acceptance(), reviewerAuthority: 'agent' }), false);
});
