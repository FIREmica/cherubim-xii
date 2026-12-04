import { generateKeyPairSync, sign, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { Engine, canonical, digest, fingerprint, genesisPlan, type Grant, type Control } from './engine.js';
import { verifyEvidence, type Evidence } from './evidence.js';

async function main(): Promise<void> {
  const command = process.argv[2];
  const folder = process.argv[3];
  if (!folder || !['preparar', 'autorizar', 'ejecutar', 'informe', 'cancelar', 'revocar', 'verificar'].includes(command ?? '')) throw new Error('Uso: genesis <preparar|autorizar|ejecutar|informe|cancelar|revocar|verificar> <directorio>');
  const root = resolve(folder);
  const privatePath = join(root, 'authority.private.pem');
  const publicPath = join(root, 'authority.public.pem');
  const grantPath = join(root, 'grant.json');
  const evidencePath = join(root, 'evidence.json');
  const dbPath = join(root, 'mission.sqlite');
  const plan = genesisPlan();
  if (command === 'verificar') {
    if (!verifyEvidence(JSON.parse(readFileSync(evidencePath, 'utf8')) as Evidence)) throw new Error('Evidencia inválida');
    console.log('Evidencia sintética verificada offline'); return;
  }
  if (command === 'preparar') {
    if ([privatePath, publicPath, dbPath].some(existsSync)) throw new Error('Entorno existente; no sobrescribir autoridad');
    mkdirSync(root, { recursive: true });
    const keys = generateKeyPairSync('ed25519');
    writeFileSync(privatePath, keys.privateKey.export({ type: 'pkcs8', format: 'pem' }), { flag: 'wx', mode: 0o600 });
    writeFileSync(publicPath, keys.publicKey.export({ type: 'spki', format: 'pem' }), { flag: 'wx' });
    const engine = new Engine(dbPath, readFileSync(publicPath, 'utf8'));
    try { engine.create(plan); } finally { engine.close(); }
    console.log('Preparado: propuesta sin autorización; clave privada solo para supervisor local'); return;
  }
  if (!existsSync(dbPath)) throw new Error('Preparar entorno primero');
  const publicKey = readFileSync(publicPath, 'utf8');
  const engine = new Engine(dbPath, publicKey);
  const envelope = <T>(payload: T) => ({ payload, signature: sign(null, Buffer.from(canonical(payload)), readFileSync(privatePath, 'utf8')).toString('base64') });
  try {
    if (['autorizar', 'cancelar', 'revocar'].includes(command!)) {
      if (process.argv[4] !== '--confirmar' || process.argv[5] !== plan.id) throw new Error('Requiere --confirmar GENESIS-0001 de autoridad humana local');
      if (command === 'autorizar') {
        const grant = envelope<Grant>({ kind: 'grant', id: randomUUID(), missionId: plan.id, authority: fingerprint(publicKey), planHash: digest(plan), expiresAt: Date.now() + 3600000, maxSteps: 12 });
        engine.authorize(grant);
        writeFileSync(grantPath, JSON.stringify(grant, null, 2) + '\n', { flag: 'wx' });
      } else {
        const grant = JSON.parse(readFileSync(grantPath, 'utf8')) as { payload: Grant };
        engine.control(envelope<Control>({ kind: command === 'cancelar' ? 'cancel' : 'revoke', missionId: plan.id, grantId: grant.payload.id, nonce: randomUUID() }));
      }
    } else if (command === 'ejecutar') {
      const limit = process.argv[4] === '--pasos' ? Number(process.argv[5]) : 12;
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 12 || (process.argv[4] && process.argv[4] !== '--pasos')) throw new Error('Límite de pasos inválido');
      for (let n = 0; n < limit; n++) {
        const result = engine.step(plan.id);
        if (['cancelada', 'completada', 'limitada'].includes(result.status)) break;
        await setImmediate(); // Permite control humano entre transacciones, sin scheduler.
      }
    }
    const evidence: Evidence = { schema: 'CHX-GENESIS-1', implementation: 'sintetica-determinista', publicKey, plan, grant: existsSync(grantPath) ? JSON.parse(readFileSync(grantPath, 'utf8')) as Evidence['grant'] : null, report: engine.report(plan.id) };
    const temporary = evidencePath + '.' + randomUUID() + '.tmp';
    writeFileSync(temporary, JSON.stringify(evidence, null, 2) + '\n');
    renameSync(temporary, evidencePath);
    console.log(JSON.stringify({ mission: plan.id, status: evidence.report.status, completed: evidence.report.outputs.length, resultDigest: evidence.report.resultDigest, aiConnected: false }));
  } finally { engine.close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Fallo de GÉNESIS'); process.exitCode = 1; });
