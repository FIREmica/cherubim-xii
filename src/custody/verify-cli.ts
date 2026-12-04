import { readFileSync } from 'node:fs';
import { verifyCheckpoint } from './verify.js';
import { fingerprint } from '../genesis/model.js';
import type { SignedCheckpoint } from './types.js';
try {
  const [file, rootPath, floor] = process.argv.slice(2);
  if (!file || !rootPath || !floor || !Number.isSafeInteger(Number(floor)) || Number(floor) < 1) throw new Error('Uso: verify-cli evidencia.json raiz-publica.pem revision-minima');
  const evidence = JSON.parse(readFileSync(file, 'utf8')) as { checkpoint: SignedCheckpoint };
  const trustedRoot = readFileSync(rootPath, 'utf8');
  if (!verifyCheckpoint(evidence.checkpoint, trustedRoot, Number(floor))) throw new Error('Checkpoint rechazado');
  console.log(JSON.stringify({ verified: true, revision: evidence.checkpoint.payload.revision, rootFingerprint: fingerprint(trustedRoot) }));
} catch (error) { console.error(error instanceof Error ? error.message : 'Evidencia rechazada'); process.exitCode = 1; }
