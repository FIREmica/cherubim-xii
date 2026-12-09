import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConsoleService } from '../src/console/service.js';

test('pausing an EDEN organization cancels its queued technical mission and cannot revive its grant', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'eden-pause-'));
  const service = new ConsoleService(directory);
  const passphrase = 'eden-pause-synthetic-test-passphrase';
  try {
    await service.setup(passphrase);
    const keys = service.unlock(passphrase);
    const created = await service.action({ kind: 'eden-org-create', name: 'Org pause test', brief: 'Organización sintética para probar la cancelación segura de misiones al pausar.', plan: 'professional' }, keys) as { organizationId: string; revision: number };
    await service.action({ kind: 'eden-org-approve', id: created.organizationId, revision: created.revision }, keys);
    let state = await service.state(false);
    let organization = state.edenOrganizations.organizations.find(item => item.id === created.organizationId)!;
    const proposed = await service.action({ kind: 'eden-mission-propose', orgId: organization.id, revision: organization.revision, title: 'Revisar documentos', objective: 'Analizar documentos autorizados y registrar conocimiento organizacional.', area: 'developer', guardianId: 'CHX-08', priority: 'media', successCriteria: 'Informe determinista revisado por una persona.', budgetTokens: 1000 }, keys) as { revision: number; mission: { id: string } };
    await service.action({ kind: 'eden-mission-approve', orgId: organization.id, revision: proposed.revision, missionId: proposed.mission.id }, keys);
    await service.action({ kind: 'operation-open' }, keys);
    state = await service.state(false);
    organization = state.edenOrganizations.organizations.find(item => item.id === created.organizationId)!;
    await service.action({ kind: 'eden-mission-prepare', orgId: organization.id, revision: organization.revision, missionId: proposed.mission.id }, keys);
    await service.action({ kind: 'eden-mission-authorize', orgId: organization.id, missionId: proposed.mission.id }, keys);
    state = await service.state(false);
    organization = state.edenOrganizations.organizations.find(item => item.id === created.organizationId)!;
    const mission = organization.missions.find(item => item.id === proposed.mission.id)!;
    assert.equal(mission.queueStatus, 'queued');
    assert.equal(mission.grantStatus, 'issued');
    const paused = await service.action({ kind: 'eden-org-pause', id: organization.id, revision: organization.revision }, keys) as { revision: number; cancelledMissions: number };
    assert.equal(paused.cancelledMissions, 1);
    state = await service.state(false);
    organization = state.edenOrganizations.organizations.find(item => item.id === created.organizationId)!;
    assert.equal(organization.status, 'paused');
    assert.equal(organization.missions[0]!.queueStatus, 'cancelled');
    await assert.rejects(service.action({ kind: 'eden-mission-execute', orgId: organization.id, missionId: proposed.mission.id }, keys));
    await service.action({ kind: 'eden-org-resume', id: organization.id, revision: paused.revision }, keys);
    await assert.rejects(service.action({ kind: 'eden-mission-authorize', orgId: organization.id, missionId: proposed.mission.id }, keys));
    const resumed = await service.state(false);
    const finalOrganization = resumed.edenOrganizations.organizations.find(item => item.id === created.organizationId)!;
    assert.equal(finalOrganization.status, 'active');
    assert.equal(finalOrganization.missions[0]!.queueStatus, 'cancelled');
  } finally {
    await service.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
