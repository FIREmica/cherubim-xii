import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startConsole } from '../src/console/server.js';
import { KeyVault } from '../src/custody/vault.js';
import { digest } from '../src/genesis/model.js';
import { OperationQueue } from '../src/operation/queue.js';
import { FileStop } from '../src/operation/stop.js';
import { executeCollectiveMission } from '../src/collective/engine.js';
import { ToolRegistry } from '../src/collective/tools.js';

const passphrase = 'synthetic-console-delivery-passphrase';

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
      permission: 'console-test.' + id,
      agents: allowedAgents,
      maxInputBytes: 16_384,
      maxOutputBytes: 16_384,
      validate: () => true,
      run: (input, context) => {
        if (id === 'generate-report') {
          const body = '# Console EDEN report\n\nSynthetic, deterministic, no external effects.\n';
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

test('console projects a completed queue mission as a human-pending verifiable deliverable without launching a worker process', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-eden-console-delivery-'));
  const app = await startConsole({ directory: folder, port: 0 });
  try {
    await app.service.setup(passphrase);
    const keys = app.service.unlock(passphrase);
    await app.service.action({ kind: 'operation-open' }, keys);

    const created = await app.service.action({
      kind: 'eden-org-create',
      name: 'Organización de consola',
      sector: 'Investigación',
      brief: 'Validar la vista supervisada de una entrega sintética.',
      plan: 'professional',
      monthlyBudget: 500,
      tools: [],
      resources: [],
      commercialGoals: [],
      successMetrics: [],
      risks: [],
    }, keys) as { organizationId: string; revision: number };
    const active = await app.service.action({
      kind: 'eden-org-approve', id: created.organizationId, revision: created.revision,
    }, keys) as { organizationId: string; revision: number };
    const proposed = await app.service.action({
      kind: 'eden-mission-propose',
      orgId: active.organizationId,
      revision: active.revision,
      title: 'Analizar documentación',
      objective: 'Analizar documentos autorizados y consultar memoria colectiva de la organización.',
      area: 'research',
      guardianId: 'CHX-11',
      priority: 'alta',
      successCriteria: 'Informe local verificable y revisión humana pendiente.',
      budgetTokens: 1200,
    }, keys) as { organizationId: string; revision: number; mission: { id: string } };
    const approved = await app.service.action({
      kind: 'eden-mission-approve',
      orgId: proposed.organizationId,
      revision: proposed.revision,
      missionId: proposed.mission.id,
    }, keys) as { organizationId: string; revision: number };
    await app.service.action({
      kind: 'eden-mission-prepare',
      orgId: approved.organizationId,
      revision: approved.revision,
      missionId: proposed.mission.id,
    }, keys);
    await app.service.action({
      kind: 'eden-mission-authorize',
      orgId: approved.organizationId,
      missionId: proposed.mission.id,
    }, keys);

    type MissionView = {
      id: string;
      engineExecutionId: string | null;
      engineQueueId: string | null;
      grantHash: string | null;
      delivery: { deliverable: { contentHash: string }; receipt: { receiptHash: string; acceptanceStatus: string; reportHash: string } } | null;
      deliveryStatus: string;
    };
    const before = await app.service.state(false) as unknown as {
      edenOrganizations: { organizations: { id: string; missions: MissionView[] }[] };
    };
    const organization = before.edenOrganizations.organizations.find(item => item.id === approved.organizationId)!;
    const mission = organization.missions.find(item => item.id === proposed.mission.id)!;
    const executionId = mission.engineExecutionId, queueId = mission.engineQueueId;
    if (!executionId || !queueId || !mission.grantHash) throw new Error('La misión no quedó vinculada a la cola');

    mkdirSync(join(folder, 'workers'), { recursive: true });
    const queue = new OperationQueue(
      app.service.store,
      queueId,
      keys.root.publicKey,
      new FileStop(join(folder, 'operation-stop', queueId)),
    );
    const workerId = 'worker-console-delivery';
    const worker = KeyVault.create(join(folder, 'workers', workerId + '.pem'), passphrase);
    await queue.register(keys.human.signed({
      kind: 'register-worker', workerId, agentId: 'CHX-05', publicKey: worker.publicKey, nonce: 'register-console-worker',
    }));
    const claim = await queue.claim(worker.signed({
      kind: 'claim', workerId, jobId: executionId, fence: 0, nonce: 'claim-console-job',
    }));
    if (!claim || claim.spec.kind !== 'collective-mission') throw new Error('La misión no pudo reclamarse');
    const plan = claim.spec.collectivePlan;
    const execution = await executeCollectiveMission(plan, folder, [], syntheticRegistry());
    for (let index = 0; index < plan.tasks.length; index++) {
      const task = plan.tasks[index]!;
      const result = execution.tasks.find(item => item.taskId === task.id);
      assert.ok(result);
      await queue.heartbeat(worker.signed({
        kind: 'heartbeat', workerId, jobId: executionId, fence: claim.fence, nonce: 'heartbeat-' + index,
      }));
      await queue.progress(worker.signed({
        kind: 'progress', workerId, jobId: executionId, fence: claim.fence, nonce: 'progress-start-' + index,
        progress: { taskId: task.id, agentId: task.agentId, status: 'running', startedAt: null, completedAt: null, resultHash: null },
      }));
      await queue.progress(worker.signed({
        kind: 'progress', workerId, jobId: executionId, fence: claim.fence, nonce: 'progress-done-' + index,
        progress: { taskId: task.id, agentId: task.agentId, status: 'completed', startedAt: null, completedAt: null, resultHash: result.resultHash },
      }));
    }
    await queue.complete(worker.signed({
      kind: 'complete', workerId, jobId: executionId, fence: claim.fence, nonce: 'complete-console-job',
      result: { synthetic: false, collective: execution },
    }));

    const state = await app.service.state(false) as unknown as {
      edenOrganizations: { organizations: { id: string; missions: MissionView[] }[] };
      operation: { processes: { pid: number; alive: boolean }[] };
    };
    const completedMission = state.edenOrganizations.organizations.find(item => item.id === approved.organizationId)!.missions.find(item => item.id === proposed.mission.id)!;
    assert.equal(completedMission.deliveryStatus, 'pending-human-review');
    const delivery = completedMission.delivery;
    if (!delivery) throw new Error('La consola no proyectó el entregable');
    assert.equal(delivery.deliverable.contentHash, execution.report.sha256);
    assert.equal(delivery.receipt.reportHash, execution.report.sha256);
    assert.equal(delivery.receipt.acceptanceStatus, 'pending-human-review');
    assert.equal(state.operation.processes.length, 0);

    const observerState = await app.service.state(true) as unknown as {
      edenOrganizations: { organizations: { id: string; missions: MissionView[] }[] };
    };
    const observerMission = observerState.edenOrganizations.organizations.find(item => item.id === approved.organizationId)!.missions.find(item => item.id === proposed.mission.id)!;
    assert.equal(observerMission.delivery?.receipt.receiptHash, delivery.receipt.receiptHash);

    const client = await fetch(app.origin + '/client.js');
    assert.equal(client.status, 200);
    const javascript = await client.text();
    assert.match(javascript, /eden-delivery-/);
    assert.match(javascript, /Receipt SHA-256/);
  } finally {
    await app.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
