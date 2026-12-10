import { createHash } from 'node:crypto';
import { scanSource, type DeveloperScan } from '../eden/developer.js';
import type { DeveloperLanguage } from '../eden/catalog.js';

export interface RepairCandidate {
  path: string;
  expectedSha256: string;
  replacement: string;
}
export interface RepairPlan {
  status: 'propuesta' | 'sin_cambios';
  path: string;
  originalSha256: string;
  candidateSha256: string;
  originalScan: DeveloperScan;
  candidateScan: DeveloperScan;
  improved: boolean;
  requiresHumanApproval: true;
  executable: false;
}
const hash = (value: string): string => createHash('sha256').update(value, 'utf8').digest('hex');
function validatePath(path: string): void {
  if (!/^(src|tests)\/[a-zA-Z0-9_./-]+\.([cm]?ts|[cm]?js)$/.test(path) ||
      path.split('/').includes('..') || path.includes('//') || path.includes('\\')) {
    throw new Error('Ruta fuera del alcance de autorreparación');
  }
}
/** Evalúa un candidato en memoria: nunca escribe archivos, ejecuta código ni autoriza su aplicación. */
export function evaluateRepair(input: {
  candidate: RepairCandidate;
  original: string;
  language: DeveloperLanguage;
}): RepairPlan {
  const { candidate, original, language } = input;
  validatePath(candidate.path);
  if (Buffer.byteLength(original, 'utf8') > 400000 ||
      Buffer.byteLength(candidate.replacement, 'utf8') > 400000 ||
      original.includes('\0') || candidate.replacement.includes('\0')) {
    throw new Error('Contenido fuera de límites');
  }
  const originalSha256 = hash(original);
  if (!/^[a-f0-9]{64}$/.test(candidate.expectedSha256) ||
      candidate.expectedSha256 !== originalSha256) {
    throw new Error('Origen modificado: candidato obsoleto');
  }
  const originalScan = scanSource({ code: original, language });
  const candidateScan = scanSource({ code: candidate.replacement, language });
  const improved = candidateScan.score < originalScan.score &&
    candidateScan.counts.critico <= originalScan.counts.critico &&
    candidateScan.counts.alto <= originalScan.counts.alto;
  return {
    status: original === candidate.replacement ? 'sin_cambios' : 'propuesta',
    path: candidate.path,
    originalSha256,
    candidateSha256: hash(candidate.replacement),
    originalScan,
    candidateScan,
    improved,
    requiresHumanApproval: true,
    executable: false,
  };
}
