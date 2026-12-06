import type { DocumentStore } from '../persistence/store.js';
import { AGENTS, identify } from '../core/registry.js';
import { canonical, digest, fingerprint, genesisPlan, verifySigned, type Signed, type Output } from '../genesis/model.js';
import { executeSynthetic } from '../genesis/synthetic.js';
import { projection, validateCertificate, validateRenewal, verifyCheckpoint, verifyLedger } from './verify.js';
import type { Certificate, Checkpoint, CustodyPlan, Invalidation, KeyRevocation, Ledger, Metrics, MissionControl, MissionGrant, MissionRecord, Rotation, Renewal, SignedCheckpoint } from './types.js';
export type { Certificate, MissionGrant, SignedCheckpoint } from './types.js';

const metrics = (): Metrics => ({ units: 0, perAgent: {}, contextBytes: 0, referenceBytes: 0, cacheHits: 0, modelTokens: 0, tokensSaved: null });
export function custodyPlan(id: string, route: 'all' | 'identity' = 'all', contextMode: 'minimal' | 'reference' = 'minimal'): CustodyPlan {
  return { id, scope: 'synthetic-v1', tasks: genesisPlan().tasks.slice(0, route === 'identity' ? 1 : 12), budget: 12, agentBudget: 1, contextMode };
}
function validatePlan(plan: CustodyPlan): void {
  if (!/^CUSTODIA-[A-Z0-9-]{1,64}$/.test(plan.id) || plan.scope !== 'synthetic-v1' || ![1, 12].includes(plan.tasks.length) || !Number.isSafeInteger(plan.budget) || plan.budget < 1 || plan.budget > 12 || plan.agentBudget !== 1 || !['minimal', 'reference'].includes(plan.contextMode)) throw new Error('Plan fuera del alcance sintético');
  const template = custodyPlan(plan.id, plan.tasks.length === 1 ? 'identity' : 'all', plan.contextMode);
  if (canonical(plan.tasks) !== canonical(template.tasks)) throw new Error('Identidad, competencia o dependencia inválida');
  plan.tasks.forEach(t => { if (!identify(t.agentId).permissions.some(p => p === t.action)) throw new Error('Competencia inválida'); });
}
function event(state: Ledger, kind: string, missionId: string, actor: string, detail: string): void {
  state.revision++;
  const body = { seq: state.revision, kind, missionId, actor, detail, stateHash: projection(state), previous: state.events.at(-1)?.hash ?? 'ROOT' };
  state.events.push({ ...body, hash: digest(body) });
}
function nonce(state: Ledger, value: string): void {
  if (typeof value !== 'string' || !/^[A-Za-z0-9-]{1,100}$/.test(value) || state.nonces.includes(value)) throw new Error('Replay o nonce inválido');
  state.nonces.push(value);
}
function active(state: Ledger, keyId: string): Certificate {
  const cert = state.certificates.at(-1)!.payload;
  if (cert.id !== keyId || state.revokedKeys.includes(keyId) || cert.notBefore > Date.now() || cert.notAfter <= Date.now()) throw new Error('Clave humana revocada, caducada o sustituida');
  return cert;
}
function mission(state: Ledger, id: string): MissionRecord { const m = state.missions[id]; if (!m) throw new Error('Misión desconocida'); return m; }
export class Custody {
  constructor(private readonly store: DocumentStore, private readonly documentId: string, private readonly trustedRoot: string) { fingerprint(trustedRoot); }
  async initialize(certificate: Signed<Certificate>): Promise<void> {
    validateCertificate(certificate, this.trustedRoot);
    if (certificate.payload.epoch !== 1 || certificate.payload.notBefore > Date.now() || certificate.payload.notAfter <= Date.now()) throw new Error('Certificado inicial inválido');
    await this.store.transact<Ledger, void>(this.documentId, current => {
      if (current) throw new Error('No sobrescribir custodia existente');
      const state: Ledger = { schema: 2, revision: 0, root: fingerprint(this.trustedRoot), certificates: [certificate], revokedKeys: [], nonces: [], missions: {}, events: [], globalUnits: 0, cache: {}, cacheVersion: 'synthetic-v1.0.0' };
      event(state, 'custody.initialized', '', 'root', digest(certificate)); return { state, result: undefined };
    });
  }
  private async change<R>(kind: string, id: string, actor: string, fn: (state: Ledger) => R): Promise<R> {
    const outcome = await this.store.transact<Ledger, { ok: boolean; value?: R; error?: string }>(this.documentId, current => {
      if (!current || !verifyLedger(current.state, this.trustedRoot)) throw new Error('Estado de custodia no verificable');
      const original = current.state; const state = structuredClone(original);
      try {
        const value = fn(state); event(state, kind, id, actor, 'decisión confirmada');
        if (!verifyLedger(state, this.trustedRoot)) throw new Error('Invariante de custodia incumplida');
        return { state, result: { ok: true, value } };
      } catch (error) {
        event(original, 'decision.denied', /^CUSTODIA-[A-Z0-9-]{1,64}$/.test(id) ? id : '', 'nucleo', 'operación rechazada');
        return { state: original, result: { ok: false, error: error instanceof Error ? error.message : 'Operación rechazada' } };
      }
    });
    if (!outcome.ok) throw new Error(outcome.error); return outcome.value as R;
  }
  async create(plan: CustodyPlan): Promise<void> {
    await this.change('mission.created', plan.id, 'supervisor', state => {
      validatePlan(plan); if (state.missions[plan.id]) throw new Error('Solicitud duplicada');
      state.missions[plan.id] = { plan: structuredClone(plan), status: 'creada', grant: null, revoked: false, outputs: [], metrics: metrics() };
    });
  }
  async authorize(envelope: Signed<MissionGrant>): Promise<void> {
    await this.change('mission.authorized', envelope.payload.missionId, 'human', state => {
      const g = envelope.payload; const m = mission(state, g.missionId); const c = active(state, g.keyId);
      verifySigned(envelope, c.publicKey);
      if (m.status !== 'creada' || g.kind !== 'mission-grant' || g.epoch !== c.epoch || g.planHash !== digest(m.plan) || !Number.isSafeInteger(g.issuedAt) || g.issuedAt > Date.now() || g.issuedAt < c.notBefore || g.expiresAt <= Date.now() || g.expiresAt > c.notAfter || !Number.isSafeInteger(g.maxUnits) || g.maxUnits < 1 || g.maxUnits > m.plan.budget || g.agentUnits !== m.plan.agentBudget) throw new Error('Autorización fuera de alcance');
      if (Object.values(state.missions).some(other => other.grant?.payload.id === g.id)) throw new Error('Concesión duplicada');
      nonce(state, g.nonce); m.grant = structuredClone(envelope); m.status = 'autorizada';
    });
  }
  async control(envelope: Signed<MissionControl>): Promise<void> {
    await this.change(envelope.payload.kind, envelope.payload.missionId, 'human', state => {
      const c = envelope.payload; const key = active(state, c.keyId); verifySigned(envelope, key.publicKey);
      const m = mission(state, c.missionId);
      if (!['cancel-mission', 'revoke-mission'].includes(c.kind) || m.grant?.payload.keyId !== c.keyId || !['autorizada', 'ejecutando'].includes(m.status)) throw new Error('Control fuera de alcance');
      nonce(state, c.nonce); if (c.kind === 'cancel-mission') m.status = 'cancelada'; else m.revoked = true;
    });
  }
  async rotate(envelope: Signed<Rotation>): Promise<void> {
    await this.change('key.rotated', '', 'root', state => {
      verifySigned(envelope, this.trustedRoot); const r = envelope.payload;
      validateCertificate(r.certificate, this.trustedRoot); const c = r.certificate.payload;
      if (r.kind !== 'rotate' || c.epoch !== state.certificates.length + 1 || c.notBefore > Date.now() || c.notAfter <= Date.now() || c.globalUnits !== state.certificates[0]!.payload.globalUnits || state.certificates.some(cert => cert.payload.id === c.id)) throw new Error('Rotación inválida');
      nonce(state, r.nonce); const previous = state.certificates.at(-1)!.payload.id;
      state.revokedKeys.push(previous); state.certificates.push(structuredClone(r.certificate));
      for (const m of Object.values(state.missions)) {
        if (m.grant?.payload.keyId === previous && ['autorizada', 'ejecutando'].includes(m.status)) { m.status = 'cancelada'; m.revoked = true; }
      }
    });
  }
  async revokeKey(envelope: Signed<KeyRevocation>): Promise<void> {
    await this.change('key.revoked', '', 'root', state => {
      verifySigned(envelope, this.trustedRoot); const r = envelope.payload;
      if (r.kind !== 'revoke-key' || !state.certificates.some(c => c.payload.id === r.keyId) || state.revokedKeys.includes(r.keyId)) throw new Error('Revocación inválida');
      nonce(state, r.nonce); state.revokedKeys.push(r.keyId);
      for (const m of Object.values(state.missions)) {
        if (m.grant?.payload.keyId === r.keyId && ['autorizada', 'ejecutando'].includes(m.status)) { m.status = 'cancelada'; m.revoked = true; }
      }
    });
  }
  async renew(input:Signed<Renewal>):Promise<void>{
    const envelope=structuredClone(input);verifySigned(envelope,this.trustedRoot);
    await this.change('certificate.renewed','','root',state=>{
      const previous=state.certificates.at(-1)!.payload;
      if(envelope.payload.kind!=='renew-certificate'||state.revokedKeys.includes(previous.id))throw new Error('Renovación denegada');
      validateRenewal(previous,envelope.payload.certificate,this.trustedRoot);nonce(state,envelope.payload.nonce);state.certificates.push(envelope.payload.certificate);
    });
  }
  async invalidateCache(envelope: Signed<Invalidation>): Promise<void> {
    await this.change('cache.invalidated', '', 'root', state => { verifySigned(envelope, this.trustedRoot); if (envelope.payload.kind !== 'invalidate-cache') throw new Error('Control inválido'); nonce(state, envelope.payload.nonce); state.cache = {}; });
  }
  async step(id: string): Promise<{ status: string; completed: number }> {
    return this.change('step.checked', id, 'nucleo', state => {
      const m = mission(state, id);
      if (['completada', 'cancelada'].includes(m.status)) return { status: m.status, completed: m.outputs.length };
      if (!m.grant || m.revoked) throw new Error('Misión sin autorización o revocada');
      const g = m.grant.payload; const c = active(state, g.keyId); verifySigned(m.grant, c.publicKey);
      if (g.expiresAt <= Date.now()) { m.status = 'cancelada'; return { status: m.status, completed: m.outputs.length }; }
      const task = m.plan.tasks[m.outputs.length]!;
      const dependencies = task.dependencies.map(d => m.outputs.find(o => o.taskId === d)!);
      if (dependencies.some(d => !d)) throw new Error('Dependencia pendiente');
      const cacheKey = digest([state.cacheVersion, task, dependencies.map(o => o.digest)]);
      const cached = state.cache[cacheKey]; const cost = cached ? 0 : 1;
      if (m.metrics.units + cost > g.maxUnits || (m.metrics.perAgent[task.agentId] ?? 0) + cost > g.agentUnits || state.globalUnits + cost > state.certificates[0]!.payload.globalUnits) { m.status = 'cancelada'; return { status: m.status, completed: m.outputs.length }; }
      const minimal = { task, outputs: dependencies };
      const reference = { task, outputs: m.outputs, plan: m.plan, registry: AGENTS };
      const context = m.plan.contextMode === 'minimal' ? minimal : reference;
      const received = JSON.parse(canonical(context)) as { task: typeof task; outputs: Output[] };
      const inputs = received.task.dependencies.map(d => received.outputs.find(o => o.taskId === d)!);
      const result = cached?.result ?? executeSynthetic(received.task, inputs);
      const output: Output = { taskId: task.id, agentId: task.agentId, result: structuredClone(result), digest: digest(result) };
      if (cached && (cached.digest !== output.digest || canonical(executeSynthetic(task, dependencies)) !== canonical(cached.result))) throw new Error('Caché inválida');
      m.metrics.contextBytes += Buffer.byteLength(canonical(context)); m.metrics.referenceBytes += Buffer.byteLength(canonical(reference));
      m.metrics.cacheHits += cached ? 1 : 0; m.metrics.units += cost; m.metrics.perAgent[task.agentId] = (m.metrics.perAgent[task.agentId] ?? 0) + cost; state.globalUnits += cost;
      state.cache[cacheKey] = structuredClone(output); m.outputs.push(output);
      m.status = m.outputs.length === m.plan.tasks.length ? 'completada' : 'ejecutando';
      event(state, 'task.completed', id, task.agentId, output.digest);
      return { status: m.status, completed: m.outputs.length };
    });
  }
  private async ledger(): Promise<Ledger> {
    const row = await this.store.read<Ledger>(this.documentId);
    if (!row || !verifyLedger(row.state, this.trustedRoot)) throw new Error('Integridad de custodia inválida');
    return row.state;
  }
  async report(id: string) { const state = await this.ledger(); const m = mission(state, id); return { ...structuredClone(m), resultDigest: digest(m.outputs), auditRoot: state.events.at(-1)!.hash }; }
  async checkpoint(signer: (payload: Checkpoint) => Signed<Checkpoint>): Promise<SignedCheckpoint> {
    const ledger = await this.ledger(); const signed = signer({ schema: 'CHX-CUSTODY-1', revision: ledger.revision, ledger });
    if (!verifyCheckpoint(signed, this.trustedRoot)) throw new Error('Firmante de checkpoint inválido'); return signed;
  }
  async restore(checkpoint: SignedCheckpoint, minimumRevision: number): Promise<void> {
    if (!Number.isSafeInteger(minimumRevision) || minimumRevision < 1 || !verifyCheckpoint(checkpoint, this.trustedRoot, minimumRevision)) throw new Error('Restauración o revisión no autorizada');
    await this.store.transact<Ledger, void>(this.documentId, current => {
      if (current) throw new Error('Restaurar solo a almacenamiento vacío');
      const state = structuredClone(checkpoint.payload.ledger);
      event(state, 'checkpoint.restored', '', 'root', digest(checkpoint)); return { state, result: undefined };
    });
  }
}
