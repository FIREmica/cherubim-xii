import {requireReconciledBudget} from '../conscience/inference-hold.js';
import { randomBytes, createHash } from 'node:crypto';
import { existsSync, mkdirSync, openSync, closeSync, readFileSync, writeFileSync, createReadStream } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import { SQLiteStore } from '../persistence/store.js';
import { KeyVault } from '../custody/vault.js';
import { digest } from '../genesis/model.js';
import { Conscience, type Policy, type Grant } from '../conscience/engine.js';
import { LocalProvider } from '../conscience/providers.js';
import type { Receipt } from '../conscience/types.js';
import { planObjective } from './planner.js';

async function fileHash(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

async function main() {
  requireReconciledBudget();
  const rootPath = resolve('.');
  const folder = resolve(rootPath, 'var', 'chx008-live');
  if (existsSync(join(folder, 'evidence.json'))) throw new Error('No repetir la demostración CHX-008 entregada');
  mkdirSync(folder, { recursive: true });

  const runtime = join(rootPath, 'var', 'consciencia-runtime');
  const download = JSON.parse(readFileSync(join(runtime, 'download-receipt.json'), 'utf8')) as {
    runtimeTag: string;
    files: { name: string; sha256: string; source: string }[];
  };
  const modelFile = join(runtime, 'qwen2.5-0.5b-instruct-q4_k_m.gguf');
  const serverCandidates = [
    join(runtime, 'bin', 'llama-b13024', 'llama-server'),
    join(runtime, 'bin', 'llama-server'),
  ].filter(existsSync);
  if (!serverCandidates[0]) throw new Error('Runtime llama.cpp Linux ausente');
  const executable = serverCandidates[0];
  const modelExpected = download.files.find(file => file.name.endsWith('.gguf'))?.sha256;
  if (!modelExpected || await fileHash(modelFile) !== modelExpected) throw new Error('Modelo CHX-008 no coincide');
  const executableHash = await fileHash(executable);

  const passphrase = randomBytes(32).toString('hex');
  const root = KeyVault.create(join(folder, 'root.pem'), passphrase);
  const human = KeyVault.create(join(folder, 'human.pem'), passphrase);
  const policy: Policy = {
    kind: 'ai-policy',
    version: 1,
    ledgerId: 'chx008-live',
    provider: 'llama-cpp',
    endpoint: 'http://127.0.0.1:11435',
    model: 'chx-qwen-local',
    authorityPublicKey: human.publicKey,
    maxInputTokens: 256,
    maxOutputTokens: 64,
    globalTokens: 3000,
    missionTokens: 960,
    agentTokens: 320,
    maxCalls: 9,
    timeoutMs: 90000,
    expiresAt: Date.now() + 900000,
  };
  const store = new SQLiteStore(join(folder, 'ai.sqlite'));
  const engine = new Conscience(store, policy.ledgerId, root.publicKey, new LocalProvider(policy.provider, policy.endpoint));
  await engine.initialize(root.signed(policy));

  const missions = [
    { id: 'CONSCIENCIA-CHX008-A', missionId: 'CHX008-LIVE-A', agentId: 'CHX-10', evidenceId: 'FIX-008-A', evidence: 'Diagnostic evidence: local CPU, memory and repository status must be inspected; no external command or secret access.' },
    { id: 'CONSCIENCIA-CHX008-B', missionId: 'CHX008-LIVE-B', agentId: 'CHX-11', evidenceId: 'FIX-008-B', evidence: 'Knowledge evidence: authorized project documentation is available locally and must be classified as routine, not urgent.' },
    { id: 'CONSCIENCIA-CHX008-C', missionId: 'CHX008-LIVE-C', agentId: 'CHX-04', evidenceId: 'FIX-008-C', evidence: 'Engineering evidence: a source visibility defect needs a review-required proposal and isolated verification.' },
  ];
  for (const mission of missions) {
    const grant: Grant = {
      kind: 'ai-grant',
      missionId: mission.id,
      policyHash: digest(policy),
      agents: [mission.agentId],
      tokenLimit: 960,
      perAgentLimit: 320,
      expiresAt: Date.now() + 600000,
      nonce: `grant-${mission.id}`,
    };
    await engine.authorize(human.signed(grant));
  }

  const log = openSync(join(folder, 'server.log'), 'a');
  const child = spawn(executable, [
    '--model', modelFile,
    '--alias', policy.model,
    '--host', '127.0.0.1',
    '--port', '11435',
    '--ctx-size', '512',
    '--parallel', '1',
    '--threads', '2',
    '--threads-batch', '2',
    '--n-gpu-layers', '0',
    '--batch-size', '32',
    '--ubatch-size', '32',
    '--no-webui',
    '--offline',
  ], { stdio: ['ignore', log, log] });
  let childError: Error | undefined;
  child.on('error', error => { childError = error; });

  const receipts: Receipt[] = [];
  let runError: string | null = null;
  let stopped = false;
  try {
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (childError || child.exitCode !== null) throw new Error('Servidor local no arrancó');
      try {
        const health = await fetch(policy.endpoint + '/health', { signal: AbortSignal.timeout(1000) });
        if (health.ok) { ready = true; break; }
      } catch {}
      await pause(500);
    }
    if (!ready) throw new Error('Servidor local no quedó listo');

    for (const mission of missions) {
      const receipt = await engine.infer({
        id: `CHX008-${mission.agentId}-LIVE`,
        missionId: mission.id,
        agentId: mission.agentId,
        evidence: { id: mission.evidenceId, text: mission.evidence },
      });
      receipts.push(receipt);
    }
    for (const mission of missions) {
      await engine.control(human.signed({ kind: 'complete', missionId: mission.id, nonce: `complete-${mission.id}` }));
    }
  } catch (error) {
    runError = error instanceof Error ? error.message : 'Fallo no determinado';
  } finally {
    if (child.exitCode === null && !child.killed) child.kill();
    if (child.exitCode === null && !childError) await Promise.race([once(child, 'exit'), pause(5000)]);
    stopped = child.exitCode !== null || child.signalCode !== null;
    closeSync(log);
  }

  try {
    const reports = await Promise.all(missions.map(mission => engine.report(mission.id)));
    const proof = await engine.evidence(proposal => root.signed({
      ...proposal,
      metadata: {
        order: 'CHX-008',
        runtimeTag: download.runtimeTag,
        serverExecutableSha256: executableHash,
        modelSha256: modelExpected,
        serverStopped: stopped,
        runError,
        reports,
        deterministicMissions: [
          planObjective('Diagnosticar recursos del equipo y el estado del repositorio', 'CHX008-LIVE-A').kind,
          planObjective('Analizar documentación autorizada y guardar conocimiento validado', 'CHX008-LIVE-B').kind,
          planObjective('Detectar una deficiencia del código, proponer una mejora y verificarla', 'CHX008-LIVE-C').kind,
        ],
      },
    }));
    writeFileSync(join(folder, 'evidence.json'), JSON.stringify(proof) + '\n', { flag: 'wx' });
    writeFileSync(join(folder, 'trusted-root.public.pem'), root.publicKey, { flag: 'wx' });

    const accepted = receipts.filter(receipt => receipt.status === 'completed').length;
    const knownTokens = reports.reduce((sum, report) => sum + (report.modelTokens ?? 0), 0);
    const evidenceRoot = resolve('docs', 'evidence');
    mkdirSync(evidenceRoot, { recursive: true });
    writeFileSync(join(evidenceRoot, 'CHX008-LIVE-0001.json'), JSON.stringify(proof) + '\n', { flag: 'wx' });
    writeFileSync(join(evidenceRoot, 'CHX008_LIVE_ROOT.public.pem'), root.publicKey, { flag: 'wx' });

    console.log(JSON.stringify({
      mission: 'CHX008-LIVE-0001',
      realModel: true,
      accepted,
      knownTokens,
      phaseCeiling: 3000,
      serverStopped: stopped,
      runError,
    }));
    if (runError || !stopped || accepted !== 3 || knownTokens > 3000) {
      throw new Error('Demostración CHX-008 incompleta; evidencias guardadas sin declarar éxito');
    }
  } finally {
    await store.close();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Fallo');
  process.exitCode = 1;
});
