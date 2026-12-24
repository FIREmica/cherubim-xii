import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative as relativePath, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluateRepair, type RepairCandidate, type RepairPlan } from './evaluate.js';
import type { DeveloperLanguage } from '../eden/catalog.js';

export interface RepairTrialInput {
  repositoryRoot: string;
  candidate: RepairCandidate;
  language: DeveloperLanguage;
  humanApproval: { approved: true; candidateSha256: string };
  timeoutMs?: number;
}
export interface RepairTrialResult {
  schema: 'CHX-011-TRIAL-1';
  status: 'aprobado_en_pruebas' | 'rechazado' | 'error' | 'sin_mejora';
  plan: RepairPlan;
  installExitCode: number | null;
  verifyExitCode: number | null;
  timedOut: boolean;
  output: string;
  baselineSha256: string;
  candidateSha256: string;
  originalPreserved: boolean;
  temporaryWorkspaceRemoved: boolean;
  appliedToOriginal: false;
  requiresHumanReview: true;
}
const sha = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
const MAX_TIMEOUT = 180_000;
const MAX_OUTPUT = 24_000;
function hasVerifiedOsSandbox(): boolean {
  // No supported OS sandbox adapter is available in this build.
  return false;
}
const EXCLUDED = new Set(['.git', 'node_modules', 'dist', '.next', 'coverage', 'var', 'data', '.cache']);
function safeRelativePath(path: string): string {
  const segments = typeof path === 'string' ? path.split('/') : [];
  if (typeof path !== 'string' ||
      !/^(src|tests)\/[a-zA-Z0-9_./-]+\.([cm]?ts|[cm]?js)$/.test(path) ||
      segments.some(segment => segment === '' || segment === '.' || segment === '..') ||
      path.includes('\\') || path.includes('//')) {
    throw new Error('Ruta fuera del alcance de autorreparación');
  }
  return path;
}
function isWithinRoot(root: string, target: string): boolean {
  const relativeTarget = relativePath(root, target);
  return relativeTarget !== '' && relativeTarget !== '..' &&
    !relativeTarget.startsWith('..' + sep) && !isAbsolute(relativeTarget);
}
function runNpm(args: string[], cwd: string, timeout: number) {
  const windows = process.platform === 'win32';
  const npmCli = process.env.npm_execpath;
  if (windows && !npmCli) return { exitCode: null, timedOut: false, output: 'npm_execpath no disponible; se rechaza ejecutar mediante shell.' };
  const result = spawnSync(windows ? process.execPath : 'npm', windows ? [npmCli!, ...args] : args, {
    cwd, timeout, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024,
    windowsHide: true, shell: false,
    env: {
      PATH: process.env.PATH ?? '',
      SystemRoot: process.env.SystemRoot ?? '',
      WINDIR: process.env.WINDIR ?? '',
      TEMP: process.env.TEMP ?? tmpdir(),
      TMP: process.env.TMP ?? tmpdir(),
      HOME: process.env.HOME ?? tmpdir(),
      CI: '1',
      npm_config_audit: 'false',
      npm_config_fund: 'false',
      npm_config_ignore_scripts: 'true',
      npm_config_offline: 'true',
    },
  });
  const output = [result.stdout ?? '', result.stderr ?? '', result.error?.message ?? ''].join('\n');
  return { exitCode: result.status, timedOut: (result.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT', output: output.slice(-MAX_OUTPUT) };
}
/**
 * Runs only the repository's fixed npm verification in a disposable copy.
 * This is process isolation, not an OS security sandbox. It never changes the
 * original checkout, never runs candidate-supplied commands, and never applies
 * the candidate to the original file.
 */
export function runRepairTrial(input: RepairTrialInput): RepairTrialResult {
  if (input.humanApproval?.approved !== true) throw new Error('Se requiere aprobación humana explícita para ejecutar la prueba');
  const timeout = input.timeoutMs ?? MAX_TIMEOUT;
  if (!Number.isSafeInteger(timeout) || timeout < 1_000 || timeout > MAX_TIMEOUT) throw new Error('Límite de tiempo inválido');
  const relative = safeRelativePath(input.candidate.path);
  const root = realpathSync(resolve(input.repositoryRoot));
  if (!existsSync(join(root, 'package.json')) || !existsSync(join(root, 'package-lock.json'))) {
    throw new Error('El repositorio requiere package.json y package-lock.json');
  }
  const originalPath = resolve(root, ...relative.split('/'));
  const parent = resolve(dirname(originalPath));
  if (!isWithinRoot(root, parent) || !existsSync(originalPath)) throw new Error('El archivo original no existe o está fuera del repositorio');
  const originalReal = realpathSync(originalPath);
  if (!isWithinRoot(root, originalReal)) throw new Error('No se admiten enlaces fuera del repositorio');
  const originalBytes = readFileSync(originalReal);
  const original = originalBytes.toString('utf8');
  const baselineSha256 = sha(originalBytes);
  const plan = evaluateRepair({ candidate: input.candidate, original, language: input.language });
  const candidateSha256 = plan.candidateSha256;
  if (input.humanApproval.candidateSha256 !== candidateSha256) throw new Error('La aprobación no corresponde al hash exacto del candidato');
  if (!plan.improved || plan.status !== 'propuesta') {
    return { schema: 'CHX-011-TRIAL-1', status: 'sin_mejora', plan, installExitCode: null, verifyExitCode: null,
      timedOut: false, output: 'El candidato no supera la evaluación estática; no se ejecutó ninguna prueba.',
      baselineSha256, candidateSha256, originalPreserved: true, temporaryWorkspaceRemoved: true,
      appliedToOriginal: false, requiresHumanReview: true };
  }
  // A disposable directory and a restricted child-process environment are not
  // an OS security boundary. Keep candidate execution disabled until a verified
  // OS sandbox adapter is implemented and independently reviewed.
  if (!hasVerifiedOsSandbox()) {
    return { schema: 'CHX-011-TRIAL-1', status: 'error', plan, installExitCode: null, verifyExitCode: null,
      timedOut: false, output: 'Ejecución bloqueada: no existe un sandbox de sistema operativo verificado.',
      baselineSha256, candidateSha256, originalPreserved: true, temporaryWorkspaceRemoved: true,
      appliedToOriginal: false, requiresHumanReview: true };
  }
  const workspace = mkdtempSync(join(tmpdir(), 'chx011-trial-'));
  let installExitCode: number | null = null, verifyExitCode: number | null = null;
  let timedOut = false, output = '', status: RepairTrialResult['status'] = 'error';
  try {
    cpSync(root, workspace, {
      recursive: true, force: false, errorOnExist: false,
      filter: source => {
        if (lstatSync(source).isSymbolicLink()) return false;
        const rel = source.slice(root.length).replace(/^[/\\]+/, '');
        const parts = rel.split(/[\\/]/);
        if (parts.some(part => EXCLUDED.has(part) || part === '.env' || part.startsWith('.env.') || part === '.npmrc')) return false;
        if (/\.(pem|key|p12|pfx|sqlite|db)$/i.test(basename(source))) return false;
        return true;
      },
    });
    const trialPath = join(workspace, ...relative.split('/'));
    writeFileSync(trialPath, input.candidate.replacement, { encoding: 'utf8', flag: 'w' });
    const install = runNpm(['ci', '--ignore-scripts', '--offline', '--no-audit', '--no-fund'], workspace, timeout);
    installExitCode = install.exitCode;
    output += '--- npm ci (offline, scripts deshabilitados) ---\n' + install.output;
    timedOut = install.timedOut;
    if (install.exitCode === 0 && !timedOut) {
      const verify = runNpm(['run', 'verify'], workspace, timeout);
      verifyExitCode = verify.exitCode;
      output += '\n--- npm run verify ---\n' + verify.output;
      timedOut = verify.timedOut;
      status = verify.exitCode === 0 && !timedOut ? 'aprobado_en_pruebas' : 'rechazado';
    } else {
      status = 'error';
    }
  } catch (error) {
    output += '\n' + (error instanceof Error ? error.message : 'Error desconocido');
    status = 'error';
  } finally {
    rmSync(workspace, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  }
  const originalPreserved = existsSync(originalReal) && sha(readFileSync(originalReal)) === baselineSha256;
  if (!originalPreserved) status = 'error';
  return {
    schema: 'CHX-011-TRIAL-1', status, plan, installExitCode, verifyExitCode, timedOut,
    output: output.slice(-MAX_OUTPUT), baselineSha256, candidateSha256, originalPreserved,
    temporaryWorkspaceRemoved: !existsSync(workspace), appliedToOriginal: false, requiresHumanReview: true,
  };
}
