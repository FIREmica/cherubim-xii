import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpus, freemem, totalmem } from 'node:os';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { canonical, digest } from '../genesis/model.js';

export interface CollectiveMemoryFact {
  id: string;
  scope: 'collective';
  confidence: 'reviewed' | 'verified';
  fact: { subject: string; state: string; impact: string };
  sourceHash: string;
}

export interface ToolContext {
  repository: string;
  missionId: string;
  reportDirectory: string;
  memory: readonly CollectiveMemoryFact[];
}

export interface ToolAudit {
  toolId: string;
  agentId: string;
  permission: string;
  allowed: boolean;
  inputHash: string;
  outputHash: string | null;
  elapsedMs: number;
}

export interface ToolResult {
  output: unknown;
  audit: ToolAudit;
}

export interface ToolDefinition {
  id: string;
  permission: string;
  agents: readonly string[];
  maxInputBytes: number;
  maxOutputBytes: number;
  validate(input: Record<string, unknown>): boolean;
  run(input: Record<string, unknown>, context: ToolContext): unknown | Promise<unknown>;
}

const docs = new Set([
  'README.md',
  'CONSTITUTION.md',
  'docs/ARCHITECTURE.md',
  'docs/SECURITY_MODEL.md',
  'docs/GENESIS_ARCHITECTURE.md',
  'docs/MEMORY_SYSTEM.md',
  'docs/OPERATION_REPORT.md',
  'docs/OPERATION_PLAN.md',
  'docs/TOKEN_ECONOMY.md',
]);
const sourceFiles = new Set([
  'src/console/service.ts',
  'src/operation/tasks.ts',
  'src/operation/runtime.ts',
  'src/operation/queue.ts',
  'src/conscience/engine.ts',
  'src/memory/engine.ts',
]);
const authorizedFiles = new Set([...docs, ...sourceFiles, 'package.json', 'tsconfig.json']);
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const plainObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const string = (value: unknown, max: number) => typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= max;
const validId = (value: unknown) => typeof value === 'string' && /^CHX008-[A-Z0-9-]{1,60}$/.test(value);

function assertSafeFile(root: string, relativePath: unknown, allowed: ReadonlySet<string>): string {
  if (typeof relativePath !== 'string' || !allowed.has(relativePath) || isAbsolute(relativePath) || relativePath.split(/[\\/]/).includes('..')) {
    throw new Error('Ruta fuera del alcance autorizado');
  }
  const file = resolve(root, relativePath);
  const rel = relative(root, file);
  if (!rel || rel.startsWith('..' + sep) || isAbsolute(rel) || !existsSync(file) || lstatSync(file).isSymbolicLink() || !lstatSync(file).isFile()) {
    throw new Error('Archivo ausente o fuera del alcance autorizado');
  }
  const realRoot = realpathSync(root);
  if (realpathSync(file) !== file || !file.startsWith(realRoot + sep) || lstatSync(file).size > 65536) {
    throw new Error('Archivo inseguro o excede el límite');
  }
  return file;
}

function textFile(root: string, path: unknown, allowed = authorizedFiles): { path: string; text: string; bytes: number; sha256: string } {
  const file = assertSafeFile(root, path, allowed);
  const content = readFileSync(file);
  return { path: String(path), text: content.toString('utf8'), bytes: content.byteLength, sha256: hash(content) };
}

function reportPath(context: ToolContext): string {
  const root = realpathSync(context.repository);
  const directory = resolve(root, 'var', 'console', 'reports');
  if (context.reportDirectory !== 'var/console/reports' || !directory.startsWith(root + sep)) throw new Error('Directorio de informes denegado');
  let current = root;
  for (const part of ['var', 'console', 'reports']) {
    current = join(current, part);
    if (existsSync(current)) {
      if (lstatSync(current).isSymbolicLink() || !lstatSync(current).isDirectory() || realpathSync(current) !== current) throw new Error('Directorio de informes inseguro');
    } else {
      mkdirSync(current);
    }
  }
  return directory;
}

function fixedGit(args: string[], root: string): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', timeout: 3000, maxBuffer: 4096, windowsHide: true }).trim();
}

export class ToolDenied extends Error {
  constructor(message: string, readonly audit: ToolAudit) {
    super(message);
    this.name = 'ToolDenied';
  }
}

export class ToolRegistry {
  private readonly definitions = new Map<string, ToolDefinition>();

  register(definition: ToolDefinition): void {
    if (!/^[a-z][a-z0-9-]{1,48}$/.test(definition.id) || this.definitions.has(definition.id) ||
      !definition.permission || !definition.agents.length || !Number.isSafeInteger(definition.maxInputBytes) ||
      !Number.isSafeInteger(definition.maxOutputBytes) || definition.maxInputBytes < 1 || definition.maxOutputBytes < 1) {
      throw new Error('Contrato de herramienta inválido o duplicado');
    }
    this.definitions.set(definition.id, Object.freeze({ ...definition, agents: Object.freeze([...definition.agents]) }));
  }

  catalog(): readonly { id: string; permission: string; agents: readonly string[]; maxInputBytes: number; maxOutputBytes: number }[] {
    return [...this.definitions.values()].map(({ id, permission, agents, maxInputBytes, maxOutputBytes }) => ({ id, permission, agents, maxInputBytes, maxOutputBytes }));
  }

  async execute(id: string, agentId: string, input: unknown, context: ToolContext): Promise<ToolResult> {
    const definition = this.definitions.get(id);
    const started = performance.now();
    const inputBytes = Buffer.byteLength(JSON.stringify(input) ?? '', 'utf8');
    const base: ToolAudit = {
      toolId: id,
      agentId,
      permission: definition?.permission ?? 'unknown',
      allowed: false,
      inputHash: digest(input),
      outputHash: null,
      elapsedMs: 0,
    };
    const deny = (message: string): never => {
      throw new ToolDenied(message, { ...base, elapsedMs: performance.now() - started });
    };
    if (!definition || !definition.agents.includes(agentId) || inputBytes > definition.maxInputBytes ||
      !plainObject(input) || !definition.validate(input)) return deny('Herramienta, permiso o entrada denegados');
    try {
      const output = await definition.run(input, context);
      const outputText = canonical(output);
      if (Buffer.byteLength(outputText, 'utf8') > definition.maxOutputBytes) return deny('Salida de herramienta excede el límite');
      return {
        output,
        audit: { ...base, allowed: true, outputHash: digest(output), elapsedMs: performance.now() - started },
      };
    } catch (error) {
      if (error instanceof ToolDenied) throw error;
      throw new ToolDenied('Ejecución de herramienta fallida', { ...base, elapsedMs: performance.now() - started });
    }
  }
}

export function createToolRegistry(): ToolRegistry {
  const registry = new ToolRegistry();
  const add = (definition: ToolDefinition) => registry.register(definition);
  const commonDocs = ['CHX-04', 'CHX-07', 'CHX-11'];
  const hasKeys = (input: Record<string, unknown>, keys: string[]) => Object.keys(input).sort().join(',') === [...keys].sort().join(',');

  add({
    id: 'read-authorized-file', permission: 'file.read.authorized', agents: commonDocs,
    maxInputBytes: 512, maxOutputBytes: 16384,
    validate: input => hasKeys(input, ['path']) && string(input['path'], 180),
    run: (input, context) => textFile(context.repository, input['path']),
  });
  add({
    id: 'search-local-information', permission: 'local.search.readonly', agents: ['CHX-07', 'CHX-11'],
    maxInputBytes: 1024, maxOutputBytes: 12288,
    validate: input => hasKeys(input, ['query', 'paths']) && string(input['query'], 80) && Array.isArray(input['paths']) && input['paths'].length > 0 && input['paths'].length <= 4 && input['paths'].every(path => typeof path === 'string' && docs.has(path)),
    run: (input, context) => {
      const terms = String(input['query']).normalize('NFKC').toLocaleLowerCase('es').split(/\s+/).filter(Boolean).slice(0, 8);
      if (!terms.length) throw new Error('Consulta vacía');
      const matches: { path: string; line: number; snippet: string }[] = [];
      for (const path of input['paths'] as string[]) {
        const content = textFile(context.repository, path, docs).text;
        content.split(/\r?\n/).forEach((line, index) => {
          if (terms.some(term => line.toLocaleLowerCase('es').includes(term)) && matches.length < 20) {
            matches.push({ path, line: index + 1, snippet: line.slice(0, 240) });
          }
        });
      }
      return { queryHash: hash(String(input['query'])), matches };
    },
  });
  add({
    id: 'analyze-documents', permission: 'document.analyze.readonly', agents: ['CHX-03', 'CHX-07', 'CHX-11'],
    maxInputBytes: 512, maxOutputBytes: 8192,
    validate: input => hasKeys(input, ['paths']) && Array.isArray(input['paths']) && input['paths'].length > 0 && input['paths'].length <= 4 && input['paths'].every(path => typeof path === 'string' && docs.has(path)),
    run: (input, context) => (input['paths'] as string[]).map(path => {
      const file = textFile(context.repository, path, docs);
      return { path, sha256: file.sha256, bytes: file.bytes, headings: (file.text.match(/^#{1,6}\s/gm) ?? []).length, paragraphs: file.text.split(/\n\s*\n/).filter(Boolean).length };
    }),
  });
  add({
    id: 'analyze-source', permission: 'source.analyze.readonly', agents: ['CHX-04', 'CHX-11', 'CHX-12'],
    maxInputBytes: 512, maxOutputBytes: 8192,
    validate: input => hasKeys(input, ['path']) && string(input['path'], 180) && sourceFiles.has(String(input['path'])),
    run: (input, context) => {
      const file = textFile(context.repository, input['path'], sourceFiles);
      const findings = file.path === 'src/operation/runtime.ts' && /child\.stderr\.on\('data',\(\)=>\{failed=true;\}\)/.test(file.text)
        ? [{ id: 'worker-error-visibility', detail: 'stderr is reduced to a boolean failure state; diagnostic category is not shown.' }]
        : [];
      return { path: file.path, sha256: file.sha256, bytes: file.bytes, lines: file.text.split(/\r?\n/).length, exportedDeclarations: (file.text.match(/^export\s+(?:async\s+)?(?:function|class|interface|type|const)\s/gm) ?? []).length, TODOs: (file.text.match(/\bTODO\b/g) ?? []).length, findings };
    },
  });
  add({
    id: 'diagnose-resources', permission: 'system.diagnose.readonly', agents: ['CHX-02', 'CHX-06', 'CHX-10'],
    maxInputBytes: 128, maxOutputBytes: 2048,
    validate: input => hasKeys(input, []),
    run: (_input, context) => ({
      platform: process.platform,
      cpuCount: cpus().length,
      totalMemoryBytes: totalmem(),
      freeMemoryBytes: freemem(),
      processRssBytes: process.memoryUsage().rss,
      repository: relative(context.repository, process.cwd()) || '.',
      branch: fixedGit(['branch', '--show-current'], context.repository),
      commit: fixedGit(['rev-parse', '--short', 'HEAD'], context.repository),
      worktree: fixedGit(['status', '--short', '--branch'], context.repository).slice(0, 2048),
    }),
  });
  add({
    id: 'process-data', permission: 'data.process.bounded', agents: ['CHX-04', 'CHX-10', 'CHX-12'],
    maxInputBytes: 4096, maxOutputBytes: 512,
    validate: input => hasKeys(input, ['operation', 'values']) && ['sum', 'mean', 'min', 'max'].includes(String(input['operation'])) && Array.isArray(input['values']) && input['values'].length > 0 && input['values'].length <= 100 && input['values'].every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e12),
    run: input => {
      const values = input['values'] as number[];
      const operation = input['operation'];
      const value = operation === 'sum' ? values.reduce((a, b) => a + b, 0)
        : operation === 'mean' ? values.reduce((a, b) => a + b, 0) / values.length
          : operation === 'min' ? Math.min(...values) : Math.max(...values);
      return { value, count: values.length };
    },
  });
  add({
    id: 'generate-report', permission: 'report.write.authorized', agents: ['CHX-03', 'CHX-07', 'CHX-12'],
    maxInputBytes: 12288, maxOutputBytes: 1024,
    validate: input => hasKeys(input, ['title', 'body']) && string(input['title'], 120) && string(input['body'], 8192),
    run: (input, context) => {
      if (!validId(context.missionId)) throw new Error('Misión inválida');
      const directory = reportPath(context);
      const content = `# ${String(input['title']).replace(/[\r\n#]/g, ' ')}\n\n${String(input['body']).replace(/\0/g, '')}\n`;
      const path = join(directory, context.missionId + '.md');
      try {
        writeFileSync(path, content, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      } catch (error) {
        if (!(error && typeof error === 'object' && 'code' in error && error.code === 'EEXIST') ||
          lstatSync(path).isSymbolicLink() || readFileSync(path, 'utf8') !== content) throw new Error('Informe existente o no verificable');
      }
      return { path: relative(context.repository, path).split(sep).join('/'), sha256: hash(content), bytes: Buffer.byteLength(content) };
    },
  });
  add({
    id: 'query-memory', permission: 'memory.query.collective', agents: ['CHX-07', 'CHX-11'],
    maxInputBytes: 512, maxOutputBytes: 4096,
    validate: input => hasKeys(input, ['query']) && string(input['query'], 80),
    run: (input, context) => {
      const query = String(input['query']).normalize('NFKC').toLocaleLowerCase('es').trim();
      const facts = context.memory.filter(item => item.scope === 'collective' && ['reviewed', 'verified'].includes(item.confidence) && JSON.stringify(item.fact).toLocaleLowerCase('es').includes(query)).slice(0, 8);
      return { queryHash: hash(query), facts: facts.map(({ id, fact, confidence, sourceHash }) => ({ id, fact, confidence, sourceHash })) };
    },
  });
  add({
    id: 'validate-results', permission: 'result.validate.deterministic', agents: ['CHX-03', 'CHX-12'],
    maxInputBytes: 4096, maxOutputBytes: 2048,
    validate: input => hasKeys(input, ['evidence', 'suite']) && (input['suite'] === null || input['suite'] === 'operation') && Array.isArray(input['evidence']) && input['evidence'].length <= 16 && input['evidence'].every(item => plainObject(item) && typeof item['id'] === 'string' && /^[a-z0-9-]{1,80}$/i.test(item['id']) && typeof item['sha256'] === 'string' && /^[a-f0-9]{64}$/.test(item['sha256'])),
    run: (input, context) => {
      const evidence = input['evidence'] as { id: string; sha256: string }[];
      const valid = evidence.length > 0 && new Set(evidence.map(item => item.id)).size === evidence.length;
      if (input['suite'] === 'operation') {
        const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'dist/tests/operation.test.js'], {
          cwd: context.repository,
          timeout: 30000,
          maxBuffer: 16384,
          windowsHide: true,
          env: { PATH: process.env['PATH'] ?? '', ...(process.platform === 'win32' && process.env['SYSTEMROOT'] ? { SYSTEMROOT: process.env['SYSTEMROOT'] } : {}) },
        });
        const output = String(run.stdout ?? '') + String(run.stderr ?? '');
        const summary = /^# tests (\d+)$/m.exec(output);
        const passed = /^# pass (\d+)$/m.exec(output);
        const failed = /^# fail (\d+)$/m.exec(output);
        if (run.error || run.status !== 0 || !summary || !passed || !failed || Number(failed[1]) !== 0) throw new Error('Las pruebas de operación no validaron la propuesta');
        return { valid, checked: evidence.length, digest: digest(evidence), tests: { suite: 'operation', total: Number(summary[1]), passed: Number(passed[1]), failed: Number(failed[1]), outputHash: hash(output) } };
      }
      return { valid, checked: evidence.length, digest: digest(evidence), tests: null };
    },
  });
  add({
    id: 'propose-improvement', permission: 'software.improvement.propose', agents: ['CHX-04', 'CHX-12'],
    maxInputBytes: 4096, maxOutputBytes: 2048,
    validate: input => hasKeys(input, ['findingId', 'evidenceHash', 'proposal']) && string(input['findingId'], 80) && /^[a-f0-9]{64}$/.test(String(input['evidenceHash'])) && string(input['proposal'], 1500),
    run: (input, context) => {
      const proposal = String(input['proposal']);
      const findingId = String(input['findingId']);
      const originalPath = assertSafeFile(context.repository, 'src/operation/runtime.ts', sourceFiles);
      const original = readFileSync(originalPath, 'utf8');
      const replacements: readonly [string, string][] = [
        ["let buffer='',failed=false;", "let buffer='',failed=false,errorCategory:string|null=null;"],
        ["catch{failed=true;}", "catch{failed=true;errorCategory??='worker-output-invalid';}"],
        ["child.stderr.on('data',()=>{failed=true;});", "child.stderr.on('data',()=>{failed=true;errorCategory??='worker-stderr';});"],
        ["child.on('error',()=>{failed=true;resolve({code:1,signal:null});});child.on('exit',(code,signal)=>resolve({code,signal}));",
          "child.on('error',()=>{failed=true;errorCategory??='worker-spawn-error';resolve({code:1,signal:null});});child.on('exit',(code,signal)=>{if(code!==0||signal!==null){failed=true;errorCategory??=signal?'worker-signal':'worker-exit';}resolve({code,signal});});"],
        ["child.stdin.on('error',()=>{failed=true;});", "child.stdin.on('error',()=>{failed=true;errorCategory??='worker-stdin-error';});"],
        ["get failed(){return failed;},stop()", "get failed(){return failed;},get errorCategory(){return errorCategory;},get exitCode(){return child.exitCode;},get signalCode(){return child.signalCode;},stop()"],
      ];
      let patched = original;
      for (const [before, after] of replacements) {
        if (patched.split(before).length !== 2) throw new Error('Deficiencia no coincide exactamente; propuesta denegada');
        patched = patched.replace(before, after);
      }
      const isolated = mkdtempSync(join(tmpdir(), 'chx008-isolated-'));
      let path = '';
      let patch = '';
      try {
        writeFileSync(join(isolated, 'runtime.ts'), patched, { mode: 0o600 });
        // Reutilizar el contrato compilado: no mantener un stub que omita límites nuevos.
        writeFileSync(join(isolated, 'worker.d.ts'), readFileSync(resolve(context.repository, 'dist/src/operation/worker.d.ts'), 'utf8'), { mode: 0o600 });
        const tsc = spawnSync(process.execPath, [
          resolve(context.repository, 'node_modules', 'typescript', 'bin', 'tsc'),
          '--noEmit',
          '--ignoreConfig',
          '--strict',
          '--target', 'ES2023',
          '--module', 'ESNext',
          '--moduleResolution', 'bundler',
          '--skipLibCheck',
          '--types', 'node',
          join(isolated, 'runtime.ts'),
          join(isolated, 'worker.d.ts'),
        ], { cwd: context.repository, timeout: 30000, maxBuffer: 16384, windowsHide: true });
        if (tsc.status !== 0 || tsc.error) throw new Error('Propuesta aislada no supera validación sintáctica');

        const beforeDirectory = join(isolated, 'before', 'src', 'operation');
        const afterDirectory = join(isolated, 'after', 'src', 'operation');
        mkdirSync(beforeDirectory, { recursive: true });
        mkdirSync(afterDirectory, { recursive: true });
        writeFileSync(join(beforeDirectory, 'runtime.ts'), original, { mode: 0o600 });
        writeFileSync(join(afterDirectory, 'runtime.ts'), patched, { mode: 0o600 });
        const diff = spawnSync('git', ['diff', '--no-index', '--no-prefix', '--', 'before/src/operation/runtime.ts', 'after/src/operation/runtime.ts'], {
          cwd: isolated, encoding: 'utf8', timeout: 10000, maxBuffer: 65536, windowsHide: true,
        });
        if (diff.status !== 1 || diff.error) throw new Error('No se pudo generar el diff unificado');
        const diffLines = String(diff.stdout).split(/\r?\n/);
        const hunkIndex = diffLines.findIndex(line => line.startsWith('@@'));
        if (hunkIndex < 0) throw new Error('Diff sin hunk aplicable');
        patch = [
          'diff --git a/src/operation/runtime.ts b/src/operation/runtime.ts',
          '--- a/src/operation/runtime.ts',
          '+++ b/src/operation/runtime.ts',
          ...diffLines.slice(hunkIndex),
        ].join('\n').replace(/\n+$/, '\n');
        const directory = resolve(realpathSync(context.repository), 'var', 'console', 'proposals');
        mkdirSync(directory, { recursive: true });
        if (lstatSync(directory).isSymbolicLink()) throw new Error('Directorio de propuestas inseguro');
        path = join(directory, context.missionId + '-' + findingId + '.patch');
        writeFileSync(path, patch, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
        const applyCheck = spawnSync('git', ['apply', '--check', '--', path], {
          cwd: context.repository, encoding: 'utf8', timeout: 10000, maxBuffer: 16384, windowsHide: true,
        });
        if (applyCheck.status !== 0 || applyCheck.error) {
          rmSync(path, { force: true });
          path = '';
          throw new Error('Diff generado no supera git apply --check');
        }
      } finally {
        rmSync(isolated, { recursive: true, force: true });
      }
      if (!path) throw new Error('No se generó un candidato verificable');
      return {
        status: 'review-required',
        findingId,
        evidenceHash: input['evidenceHash'],
        proposal,
        patch: { path: relative(context.repository, path).split(sep).join('/'), sha256: hash(patch), bytes: Buffer.byteLength(patch) },
        applied: false,
        validation: { isolated: true, syntax: 'passed', testSuite: 'not-applied', workingTreeChanged: false },
      };
    },
  });
  return registry;
}
