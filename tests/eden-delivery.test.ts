import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KeyVault } from '../src/custody/vault.js';
import { digest, fingerprint } from '../src/genesis/model.js';
import { IntegrityStore } from '../src/persistence/integrity.js';
import { SQLiteStore } from '../src/persistence/store.js';
import { EdenOrganizations } from '../src/eden/organizations.js';
import { toEdenMissionContract, toEdenOrganizationProfile } from '../src/eden/product-contract.js';
import { buildEdenDelivery, verifyEdenDeliveryReceipt } from '../src/eden/delivery.js';
import { executeCollectiveMission } from '../src/collective/engine.js';
import { planObjective } from '../src/collective/planner.js';
import { ToolRegistry } from '../src/collective/tools.js';
import { makeCollectiveSpec } from '../src/operation/tasks.js';

const passphrase = 'synthetic-eden-delivery-test-passphrase';
const organizationInput = {
  name: 'Organización sintética',
  sector: 'Investigación',
  brief: 'Validar un flujo local de misión y entrega sin efectos externos.',
  plan: 'professional',
  monthlyBudget: 500,
};

async function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'chx-eden-delivery-'));
  const root = KeyVault.create(join(directory, 'root.pem'), passphrase);
  const human = KeyVault.create(join(directory, 'human.pem'), passphrase);
  const base = new SQLiteStore(join(directory, 'store.sqlite'));
  const store = new IntegrityStore(base, join(directory, 'integrity'), fingerprint(root.publicKey));
  const organizations = new EdenOrganizations(store, root.publicKey, human.publicKey);
  const humanSign = human.signed.bind(human);
  const rootSign = root.signed.bind(root);
  return {
    directory, root, human, base, store, organizations, humanSign, rootSign,
    cleanup: async () => { await store.close(); rmSync(directory, { recursive: true, force: true }); },
  };
}

function syntheticRegistry() {
  const registry = new ToolRegistry();
  const agents: Record<string, string[]> = {
    'analyze-documents': ['CHX-11'],
    'search-local-information': ['CHX-11'],
    'query-memory': ['CHX-07'],
    'read-authorized-file': ['CHX-07'],
    'validate-results': ['CHX-03'],
    'generate-report': ['CHX-03'],
  };
  for (const [id, allowedAgents] of Object.entries(agents)) {
    registry.register({
      id,
      permission: 'synthetic.' + id,
      agents: allowedAgents,
      maxInputBytes: 16_384,
      maxOutputBytes: 16_384,
      validate: () => true,
      run: (input, context) => {
        if (id === 'generate-report') {
          const body = '# Synthetic EDEN report\n\nDeterministic fixture; no external effects.\n';
          return {
            path: 'var/console/reports/' + context.missionId + '.md',
            sha256: digest(body),
            bytes: Buffer.byteLength(body, 'utf8'),
          };
        }
        return { toolId: id, missionId: context.missionId, inputHash: digest(input) };
      },
    });
  }
  return registry;
}

test('EDEN executes an approved synthetic mission through the existing deterministic engine and builds a verifiable delivery receipt', async () => {
  const f = await fixture();
  try {
    const draft = await f.organizations.create(organizationInput, f.humanSign, f.rootSign);
    const active = await f.organizations.approve(draft.id, draft.revision, f.humanSign, f.rootSign);
    const proposed = await f.organizations.proposeMission(active.id, active.revision, {
      title: 'Analizar documentación',
      objective: 'Analizar documentos autorizados y consultar memoria colectiva de la organización.',
      area: 'research',
      guardianId: 'CHX-11',
      priority: 'alta',
      successCriteria: 'Informe con hashes verificables y revisión humana pendiente.',
      budgetTokens: 1200,
    }, f.humanSign, f.rootSign);
    const mission = proposed.missions[0]!;
    const approved = await f.organizations.approveMission(proposed.id, proposed.revision, mission.id, f.humanSign, f.rootSign);
    const executionId = 'CHX008-EDEN-' + digest([approved.id, mission.id]).slice(0, 32).toUpperCase();
    const plan = planObjective(mission.objective, executionId);
    assert.equal(plan.kind, 'knowledge');
    const binding = { organizationId: approved.id, missionId: mission.id, guardianId: mission.guardianId };
    const spec = makeCollectiveSpec(plan, undefined, binding);
    const queueId = 'console-operation-123e4567-e89b-42d3-a456-426614174000';
    const prepared = await f.organizations.bindEngineExecution(
      approved.id, approved.revision, mission.id, spec.id, digest(spec), queueId, f.humanSign, f.rootSign,
    );
    const preparedMission = prepared.missions.find(item => item.id === mission.id)!;
    const profile = toEdenOrganizationProfile(prepared);
    const missionContract = toEdenMissionContract(prepared, preparedMission);
    const result = await executeCollectiveMission(plan, f.directory, [], syntheticRegistry());
    const bundle = buildEdenDelivery(profile, missionContract, plan, result, 200);
    assert.equal(bundle.deliverable.lifecycle, 'submitted');
    assert.equal(bundle.deliverable.contentHash, result.report.sha256);
    assert.equal(bundle.receipt.acceptanceStatus, 'pending-human-review');
    assert.equal(bundle.receipt.model.status, 'not-connected');
    assert.equal(bundle.receipt.model.tokens, 0);
    assert.equal(verifyEdenDeliveryReceipt(bundle.receipt, bundle.deliverable, profile, missionContract, plan, result), true);
    assert.equal(verifyEdenDeliveryReceipt(bundle.receipt, { ...bundle.deliverable, contentHash: 'f'.repeat(64) }, profile, missionContract, plan, result), false);
    const { receiptHash: _oldHash, ...receiptBody } = bundle.receipt;
    const changedTime = { ...receiptBody, issuedAt: 201 };
    const mismatchedReceipt = { ...changedTime, receiptHash: digest(changedTime) };
    assert.equal(verifyEdenDeliveryReceipt(mismatchedReceipt, bundle.deliverable, profile, missionContract, plan, result), false);
    assert.equal(JSON.stringify(bundle).includes('private-key'), false);
  } finally {
    await f.cleanup();
  }
});

test('EDEN delivery refuses a mission without a prepared engine binding', async () => {
  const f = await fixture();
  try {
    const draft = await f.organizations.create(organizationInput, f.humanSign, f.rootSign);
    const active = await f.organizations.approve(draft.id, draft.revision, f.humanSign, f.rootSign);
    const proposed = await f.organizations.proposeMission(active.id, active.revision, {
      title: 'Analizar documentación',
      objective: 'Analizar documentos autorizados y consultar memoria colectiva de la organización.',
      area: 'research',
      guardianId: 'CHX-11',
      budgetTokens: 0,
    }, f.humanSign, f.rootSign);
    const approved = await f.organizations.approveMission(proposed.id, proposed.revision, proposed.missions[0]!.id, f.humanSign, f.rootSign);
    const profile = toEdenOrganizationProfile(approved);
    const missionContract = toEdenMissionContract(approved, approved.missions[0]!);
    assert.equal(missionContract.execution.status, 'not-prepared');
    assert.equal(missionContract.inferenceGrant.status, 'not-issued');
    assert.throws(() => buildEdenDelivery(profile, missionContract, {} as never, {} as never, 200));
  } finally {
    await f.cleanup();
  }
});
