import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SQLiteStore } from '../persistence/store.js';
import { KeyVault } from '../custody/vault.js';
import { digest } from '../genesis/model.js';
import { Memory, contentHash, type Lease, type Proposal } from '../memory/engine.js';

async function main() {
  const evidencePath = resolve('docs/evidence/CHX008-LIVE-0001.json');
  const keyPath = resolve('docs/evidence/CHX008_LIVE_ROOT.public.pem');
  if (!existsSync(evidencePath) || !existsSync(keyPath)) throw new Error('Recibo CHX-008 requerido');
  const folder = resolve('var/chx008-knowledge');
  if (existsSync(join(folder, 'memory.json'))) throw new Error('No repetir admisión CHX-008 entregada');
  mkdirSync(folder, { recursive: true });

  const passphrase = randomBytes(32).toString('hex');
  const human = KeyVault.create(join(folder, 'human.pem'), passphrase);
  const agent = KeyVault.create(join(folder, 'CHX-11.pem'), passphrase);
  const store = new SQLiteStore(join(folder, 'memory.sqlite'));
  const memory = new Memory(store, 'chx008-knowledge', human.publicKey);
  await memory.initialize();

  const missionId = 'CHX008-LIVE-B';
  const lease: Lease = {
    kind: 'memory-lease',
    storeId: 'chx008-knowledge',
    agentId: 'CHX-11',
    publicKey: agent.publicKey,
    missionId,
    scopes: ['collective'],
    expiresAt: Date.now() + 600000,
    nonce: randomUUID(),
  };
  await memory.grant(human.signed(lease));
  const leaseHash = digest(human.signed(lease));
  const source = readFileSync(evidencePath);
  const proposal: Proposal = {
    kind: 'propose',
    id: 'CHX008-LIVE-KNOWLEDGE-0001',
    expectedVersion: 0,
    leaseHash,
    scope: 'collective',
    readers: ['CHX-11', 'CHX-03', 'CHX-07'],
    fact: {
      subject: 'notice',
      state: 'notice',
      impact: 'none',
    },
    source: {
      id: 'CHX008-LIVE-0001',
      digest: digest(source),
    },
    expiresAt: Date.now() + 300000,
    nonce: randomUUID(),
  };
  const proposed = await memory.propose(agent.signed(proposal));
  const snapshotBefore = await memory.snapshot();
  const record = snapshotBefore.records.find(item => item.id === proposal.id && item.version === proposed.version);
  if (!record || record.status !== 'quarantine') throw new Error('Conocimiento no quedó en cuarentena');

  await memory.admin(human.signed({
    kind: 'admit',
    id: record.id,
    version: record.version,
    contentHash: contentHash(record),
    confidence: 'reviewed',
    nonce: randomUUID(),
  }));
  const admitted = await memory.snapshot();
  const valid = admitted.records.find(item => item.id === proposal.id && item.version === proposed.version);
  if (!valid || valid.status !== 'valid' || valid.confidence !== 'reviewed') throw new Error('Admisión humana fallida');

  writeFileSync(join(folder, 'memory.json'), JSON.stringify({
    schema: 'CHX008-KNOWLEDGE-ADMISSION-1',
    missionId,
    source: proposal.source,
    record: valid,
  }) + '\n', { flag: 'wx' });
  writeFileSync(join(folder, 'trusted-human.public.pem'), human.publicKey, { flag: 'wx' });
  await store.close();
  console.log(JSON.stringify({
    admitted: true,
    id: valid.id,
    version: valid.version,
    source: valid.source,
    inferenceTokens: 0,
  }));
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Fallo');
  process.exitCode = 1;
});
