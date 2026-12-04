import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { SQLiteStore, PostgresStore } from '../persistence/store.js';
import { digest } from '../genesis/model.js';
import { Custody, custodyPlan, type Certificate, type MissionGrant } from './engine.js';
import { KeyVault } from './vault.js';
import { verifyCheckpoint } from './verify.js';

async function main(): Promise<void> {
  const folder = resolve(process.argv[2] ?? 'var/custodia-0001');
  if (existsSync(join(folder, 'evidence.json')) || existsSync(join(folder, 'root.pem'))) throw new Error('No reiniciar demostración existente; verificar evidencia o elegir directorio vacío');
  mkdirSync(folder, { recursive: true });
  // Claves nuevas de demostración, no credenciales del usuario. Passphrase efímera.
  const passphrase = randomBytes(32).toString('hex');
  const root = KeyVault.create(join(folder, 'root.pem'), passphrase);
  const human = KeyVault.create(join(folder, 'human.pem'), passphrase);
  const database = join(folder, 'ledger.sqlite'); const store = new SQLiteStore(database);
  const engine = new Custody(store, 'custody', root.publicKey);
  const scenarios: { id: string; passed: boolean; detail: unknown }[] = [];
  const record = (id: string, passed: boolean, detail: unknown) => { if (!passed) throw new Error('Escenario fallido: ' + id); scenarios.push({ id, passed, detail }); };
  const rejected = async (work: () => Promise<unknown>) => { try { await work(); return false; } catch { return true; } };
  const cert: Certificate = { kind: 'human-key', id: human.id, role: 'human-supervisor', publicKey: human.publicKey, epoch: 1, notBefore: Date.now() - 1000, notAfter: Date.now() + 3600000, globalUnits: 256 };
  const authorize = async (id: string, key = human, epoch = 1, mode: 'minimal' | 'reference' = 'minimal') => {
    const plan = custodyPlan(id, 'all', mode); await engine.create(plan);
    const grant = key.signed<MissionGrant>({ kind: 'mission-grant', id: 'grant-' + id, missionId: id, planHash: digest(plan), keyId: key.id, epoch, issuedAt: Date.now(), expiresAt: Date.now() + 600000, maxUnits: 12, agentUnits: 1, nonce: 'grant-' + id });
    await engine.authorize(grant); return { plan, grant };
  };
  const complete = async (id: string) => { for (let n = 0; n < 12; n++) await engine.step(id); return engine.report(id); };
  try {
    await engine.initialize(root.signed(cert));
    const ok = 'CUSTODIA-0001-OK'; await authorize(ok); const report = await complete(ok);
    record('1-authorized', report.outputs.length === 12 && report.status === 'completada', { mission: ok, agents: report.outputs.map(o => ({ id: o.agentId, digest: o.digest })), resultDigest: report.resultDigest });
    const invalid = custodyPlan('CUSTODIA-0001-INVALID'); await engine.create(invalid);
    record('2-invalid-authorization', await rejected(() => engine.authorize({ payload: { ...((report.grant)!.payload), missionId: invalid.id }, signature: 'falsa' })), { outputs: (await engine.report(invalid.id)).outputs.length });
    const before = report.outputs.length; await engine.step(ok);
    record('3-duplicate', await rejected(() => engine.create(custodyPlan(ok))) && (await engine.report(ok)).outputs.length === before, { confirmed: before });
    const revoke = 'CUSTODIA-0001-REVOKE'; await authorize(revoke); await engine.step(revoke); await engine.step(revoke);
    await engine.control(human.signed({ kind: 'revoke-mission', missionId: revoke, keyId: human.id, nonce: 'revoke-during-execution' }));
    record('4-revoked-during-execution', await rejected(() => engine.step(revoke)), { confirmed: (await engine.report(revoke)).outputs.length });
    const crash = 'CUSTODIA-0001-RECOVERY'; await authorize(crash);
    const childCode = `import{Custody}from ${JSON.stringify(new URL('./engine.js', import.meta.url).href)};import{SQLiteStore}from ${JSON.stringify(new URL('../persistence/store.js', import.meta.url).href)};import{DatabaseSync}from'node:sqlite';const s=new SQLiteStore(process.argv[1]);const e=new Custody(s,'custody',process.argv[2]);await e.step(process.argv[3]);await e.step(process.argv[3]);await s.close();const d=new DatabaseSync(process.argv[1]);d.exec("BEGIN IMMEDIATE;UPDATE documents SET body='{}'");process.exit(73);`;
    const interrupted = spawnSync(process.execPath, ['--input-type=module', '-e', childCode, database, root.publicKey, crash], { encoding: 'utf8' });
    if (interrupted.status !== 73) throw new Error('Fallo del ensayo de interrupción');
    const recoveredBefore = (await engine.report(crash)).outputs.length; const recovered = await complete(crash);
    record('5-interrupted-and-recovered', recoveredBefore === 2 && recovered.outputs.length === 12, { exitCode: 73, before: recoveredBefore, after: recovered.outputs.length });
    const proof = await engine.checkpoint(p => root.signed(p)); const altered = structuredClone(proof); altered.payload.ledger.events[0]!.kind = 'alterado';
    record('6-altered-evidence', !verifyCheckpoint(altered, root.publicKey), { trustedRevision: proof.payload.revision });
    const rotating = 'CUSTODIA-0001-OLDKEY'; await authorize(rotating); await engine.step(rotating);
    const successor = KeyVault.create(join(folder, 'successor.pem'), passphrase);
    await engine.rotate(root.signed({ kind: 'rotate', nonce: 'rotate-epoch-2', certificate: root.signed({ ...cert, publicKey: successor.publicKey, id: successor.id, epoch: 2 }) }));
    const next = 'CUSTODIA-0001-NEWKEY'; await authorize(next, successor, 2); const nextReport = await complete(next);
    record('7-key-rotation', (await engine.report(rotating)).status === 'cancelada' && nextReport.status === 'completada', { oldMission: 'cancelada', newEpoch: 2, newResultDigest: nextReport.resultDigest });
    // Comparación reproducible: mismo algoritmo, fixtures y outputs; contexto diferente.
    await engine.invalidateCache(root.signed({ kind: 'invalidate-cache', nonce: 'cold-minimal' }));
    await authorize('CUSTODIA-0001-ECO-A', successor, 2, 'minimal'); const minimal = await complete('CUSTODIA-0001-ECO-A');
    await engine.invalidateCache(root.signed({ kind: 'invalidate-cache', nonce: 'cold-reference' }));
    await authorize('CUSTODIA-0001-ECO-B', successor, 2, 'reference'); const reference = await complete('CUSTODIA-0001-ECO-B');
    if (minimal.resultDigest !== reference.resultDigest || minimal.metrics.contextBytes >= reference.metrics.contextBytes) throw new Error('Referencia de economía no conserva resultados');
    const checkpoint = await engine.checkpoint(p => root.signed(p));
    const restoredStore = new SQLiteStore(join(folder, 'restored.sqlite'));
    let pgRestored: boolean | null = null;
    try {
      const restored = new Custody(restoredStore, 'restored', root.publicKey); await restored.restore(checkpoint, checkpoint.payload.revision);
      const same = (await restored.report(ok)).resultDigest === report.resultDigest;
      if (process.env['CHX_TEST_PG_URL']) {
        const pg = await PostgresStore.open(process.env['CHX_TEST_PG_URL']);
        try { const target = new Custody(pg, 'demo-' + crypto.randomUUID(), root.publicKey); await target.restore(checkpoint, checkpoint.payload.revision); pgRestored = (await target.report(ok)).resultDigest === report.resultDigest; }
        finally { await pg.close(); }
      }
      record('8-persistence-restore', same && pgRestored !== false, { sqlite: same, postgres: pgRestored, minimumRevision: checkpoint.payload.revision });
    } finally { await restoredStore.close(); }
    const evidence = { schema: 'CUSTODIA-0001', synthetic: true, scenarios, checkpoint, economy: { baseline: 'reference-full-context-v1', referenceBytes: reference.metrics.contextBytes, minimalBytes: minimal.metrics.contextBytes, savedBytes: reference.metrics.contextBytes - minimal.metrics.contextBytes, equalResultDigest: minimal.resultDigest, modelTokens: 0, tokensSaved: null, unit: 'bytes UTF-8 serializados; no equivalen a tokens' } };
    writeFileSync(join(folder, 'evidence.json'), JSON.stringify(evidence) + '\n', { flag: 'wx' });
    writeFileSync(join(folder, 'trusted-root.public.pem'), root.publicKey, { flag: 'wx' });
    console.log(JSON.stringify({ mission: 'CUSTODIA-0001', scenarios: scenarios.length, passed: scenarios.every(s => s.passed), revision: checkpoint.payload.revision, rootFingerprint: root.id, economy: evidence.economy }));
  } finally { await store.close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Demostración fallida'); process.exitCode = 1; });
