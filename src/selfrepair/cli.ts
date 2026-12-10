import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { scanSource, DEVELOPER_LANGUAGES, type DeveloperLanguage } from '../eden/developer.js';
import { diagnoseRepair } from './diagnose.js';
import { runRepairTrial } from './trial.js';

const hash = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
function language(value: string | undefined): DeveloperLanguage {
  if (!value || !DEVELOPER_LANGUAGES.includes(value as DeveloperLanguage)) {
    throw new Error('Lenguaje inválido. Opciones: ' + DEVELOPER_LANGUAGES.join(', '));
  }
  return value as DeveloperLanguage;
}
try {
  const [, , command, ...args] = process.argv;
  if (command === 'hash') {
    if (!args[0]) throw new Error('Uso: npm run chx011 -- hash <archivo-candidato>');
    console.log(hash(readFileSync(resolve(args[0]))));
  } else if (command === 'diagnose') {
    if (!args[0]) throw new Error('Uso: npm run chx011 -- diagnose <archivo> <lenguaje>');
    const code = readFileSync(resolve(args[0]), 'utf8');
    console.log(JSON.stringify(diagnoseRepair(scanSource({ code, language: language(args[1]) })), null, 2));
  } else if (command === 'trial') {
    if (args.length !== 5) throw new Error('Uso: npm run chx011 -- trial <raíz-repo> <ruta-src-o-tests> <archivo-candidato> <lenguaje> <sha256-aprobado>');
    const [repositoryRoot, targetPath, candidateFile, languageName, approvedHash] = args;
    const root = resolve(repositoryRoot!);
    const target = resolve(root, targetPath!);
    const original = readFileSync(target, 'utf8');
    const replacement = readFileSync(resolve(candidateFile!), 'utf8');
    const result = runRepairTrial({
      repositoryRoot: root,
      candidate: { path: targetPath!, expectedSha256: hash(original), replacement },
      language: language(languageName),
      humanApproval: { approved: true, candidateSha256: approvedHash! },
    });
    console.log(JSON.stringify({
      schema: result.schema, status: result.status, candidateSha256: result.candidateSha256,
      originalPreserved: result.originalPreserved, temporaryWorkspaceRemoved: result.temporaryWorkspaceRemoved,
      appliedToOriginal: result.appliedToOriginal, timedOut: result.timedOut,
      installExitCode: result.installExitCode, verifyExitCode: result.verifyExitCode,
      output: result.output,
    }, null, 2));
    if (result.status !== 'aprobado_en_pruebas') process.exitCode = 1;
  } else {
    throw new Error('Comandos: hash | diagnose | trial');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Error inesperado');
  process.exitCode = 1;
}
