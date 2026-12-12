import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { canonical, digest, fingerprint, validatePlan, verifySigned, type Grant, type Control, type Signed, type Plan, type Event, type Output, type Report, type MissionState, type InternalMessage } from './model.js';
import { executeSynthetic } from './synthetic.js';
export { canonical, digest, fingerprint, genesisPlan, type Grant, type Control } from './model.js';

export type GenesisAuditReadonlyRead =
  | { status: 'available'; events: readonly Event[]; auditHead: string; chainValid: boolean }
  | { status: 'unknown'; reason: 'unsupported-instance' | 'read-failed' };
const readonlyAuditReaders = new WeakMap<object, () => { events: Event[]; auditHead: string; chainValid: boolean }>();
export function readGenesisAuditReadonly(source: unknown): GenesisAuditReadonlyRead {
  if (typeof source !== 'object' || source === null) return { status: 'unknown', reason: 'unsupported-instance' };
  const read = readonlyAuditReaders.get(source);
  if (!read) return { status: 'unknown', reason: 'unsupported-instance' };
  try {
    const snapshot = read();
    return { status: 'available', events: snapshot.events, auditHead: snapshot.auditHead, chainValid: snapshot.chainValid };
  } catch {
    return { status: 'unknown', reason: 'read-failed' };
  }
}

function verifyGenesisEventChain(events: readonly Event[], auditHead: string | undefined): boolean {
  let previous = 'ROOT';
  let sequence = 0;
  for (const event of events) {
    if (event.seq !== ++sequence || event.previous !== previous) return false;
    const { hash, ...body } = event;
    if (digest(body) !== hash) return false;
    previous = hash;
  }
  return previous === (auditHead ?? 'ROOT');
}

interface MissionRow { id: string; plan: string; plan_hash: string; status: MissionState; grant_id: string | null }
interface TaskRow { id: string; agent: string; status: string; result: string | null; digest: string | null }
interface GrantRow { body: string; signature: string; revoked: number }

export class Engine {
  private readonly db: DatabaseSync;
  private readonly authority: string;
  constructor(path: string, private readonly publicKey: string) {
    this.authority = fingerprint(publicKey);
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path, { enableForeignKeyConstraints: true, allowExtension: false });
    try {
      this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF;
        CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS missions (id TEXT PRIMARY KEY, plan TEXT NOT NULL, plan_hash TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('creada','autorizada','ejecutando','completada','cancelada','limitada')), grant_id TEXT);
        CREATE TABLE IF NOT EXISTS tasks (mission TEXT NOT NULL REFERENCES missions(id), id TEXT NOT NULL, agent TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','done')), result TEXT, digest TEXT, PRIMARY KEY(mission,id), UNIQUE(mission,agent));
        CREATE TABLE IF NOT EXISTS grants (id TEXT PRIMARY KEY, mission TEXT NOT NULL REFERENCES missions(id), body TEXT NOT NULL, signature TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0,1)));
        CREATE TABLE IF NOT EXISTS controls (nonce TEXT PRIMARY KEY, body TEXT NOT NULL, signature TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS events (seq INTEGER PRIMARY KEY, missionId TEXT NOT NULL, kind TEXT NOT NULL, actor TEXT NOT NULL, detail TEXT NOT NULL, previous TEXT NOT NULL, hash TEXT NOT NULL UNIQUE);
        CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, missionId TEXT NOT NULL REFERENCES missions(id), sender TEXT NOT NULL, recipient TEXT NOT NULL, dependency TEXT NOT NULL, resultDigest TEXT NOT NULL);
      `);
      this.transaction(() => {
        const existing = this.db.prepare('SELECT value FROM metadata WHERE key=?').get('authority') as { value: string } | undefined;
        if (existing && existing.value !== this.authority) throw new Error('Autoridad distinta de la fijada');
        this.db.prepare('INSERT OR IGNORE INTO metadata(key,value) VALUES (?,?)').run('authority', this.authority);
      });
      if (!this.verifyAudit()) throw new Error('Integridad de auditoría inválida');
      const db = this.db;
      readonlyAuditReaders.set(this, () => {
        if (!db.isOpen) throw new Error('Engine is closed');
        let transactionStarted = false;
        try {
          // Deferred transaction pins one committed SQLite read snapshot. Keep this
          // route to SELECTs only; do not dispatch through operational Engine methods.
          db.exec('BEGIN DEFERRED');
          transactionStarted = true;
          const events = db.prepare('SELECT seq,missionId,kind,actor,detail,previous,hash FROM events ORDER BY seq').all() as unknown as Event[];
          const headRow = db.prepare('SELECT value FROM metadata WHERE key=?').get('auditHead') as { value: string } | undefined;
          db.exec('COMMIT');
          transactionStarted = false;
          const auditHead = headRow?.value ?? 'ROOT';
          return { events: structuredClone(events), auditHead, chainValid: verifyGenesisEventChain(events, headRow?.value) };
        } catch (error) {
          // If BEGIN itself failed (for example, another transaction is pending),
          // leave the caller's transaction untouched.
          if (transactionStarted && db.isOpen) {
            try { db.exec('ROLLBACK'); } catch { /* preserve the original read error */ }
          }
          throw error;
        }
      });
    } catch (error) { this.db.close(); throw error; }
  }
  close(): void { if (this.db.isOpen) this.db.close(); }
  signedGrant(id: string): Signed<Grant> | null {
    return this.transaction(() => {
      if (!this.verifyAudit()) throw new Error('Auditoría inválida');
      const mission = this.mission(id);
      if (!mission.grant_id) return null;
      const row = this.db.prepare('SELECT body,signature FROM grants WHERE id=?').get(mission.grant_id) as { body: string; signature: string };
      const grant = { payload: JSON.parse(row.body) as Grant, signature: row.signature };
      this.checkGrant(grant, mission, false);
      if (!this.events().some(e => e.missionId === id && e.kind === 'mission.authorized' && e.detail === digest(grant.payload))) throw new Error('Concesión no coincide con auditoría');
      return grant;
    });
  }
  signedControls(id: string): Signed<Control>[] {
    return (this.db.prepare('SELECT body,signature FROM controls').all() as { body: string; signature: string }[])
      .map(row => ({ payload: JSON.parse(row.body) as Control, signature: row.signature })).filter(c => c.payload.missionId === id);
  }

  private transaction<T>(operation: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = operation(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  private events(): Event[] { return this.db.prepare('SELECT * FROM events ORDER BY seq').all() as unknown as Event[]; }
  private event(missionId: string, kind: string, actor: string, detail: string): void {
    const last = this.db.prepare('SELECT seq, hash FROM events ORDER BY seq DESC LIMIT 1').get() as { seq: number; hash: string } | undefined;
    const body = { seq: (last?.seq ?? 0) + 1, missionId, kind, actor, detail, previous: last?.hash ?? 'ROOT' };
    const hash = digest(body);
    this.db.prepare('INSERT INTO events VALUES (?,?,?,?,?,?,?)').run(body.seq, missionId, kind, actor, detail, body.previous, hash);
    this.db.prepare('INSERT OR REPLACE INTO metadata(key,value) VALUES (?,?)').run('auditHead', hash);
  }
  verifyAudit(): boolean {
    const head = this.db.prepare('SELECT value FROM metadata WHERE key=?').get('auditHead') as { value: string } | undefined;
    return verifyGenesisEventChain(this.events(), head?.value);
  }
  private guarded<T>(missionId: string, action: () => T): T {
    try {
      return this.transaction(() => {
        if (!this.verifyAudit()) throw new Error('Integridad de auditoría inválida');
        return action();
      });
    } catch (error) {
      // Nunca incluir entradas, credenciales ni excepciones arbitrarias en el log.
      if (this.verifyAudit()) this.transaction(() => this.event(/^GENESIS-\d{4}$/.test(missionId) ? missionId : 'desconocida', 'decision.denied', 'supervisor', 'Operación rechazada'));
      throw error;
    }
  }
  private mission(id: string): MissionRow {
    const row = this.db.prepare('SELECT * FROM missions WHERE id=?').get(id) as unknown as MissionRow | undefined;
    if (!row) throw new Error('Misión desconocida');
    const plan = JSON.parse(row.plan) as Plan;
    validatePlan(plan);
    if (digest(plan) !== row.plan_hash) throw new Error('Plan alterado');
    const events = this.events().filter(e => e.missionId === id);
    if (events.filter(e => e.kind === 'mission.created' && e.detail === row.plan_hash).length !== 1) throw new Error('Creación de misión alterada');
    const expected = events.some(e => e.kind === 'mission.cancelled') ? 'cancelada'
      : events.some(e => e.kind === 'mission.completada') ? 'completada'
      : events.some(e => ['mission.limited', 'mission.limitada'].includes(e.kind)) ? 'limitada'
      : events.some(e => e.kind === 'task.completed') ? 'ejecutando'
      : events.some(e => e.kind === 'mission.authorized') ? 'autorizada' : 'creada';
    if (row.status !== expected) throw new Error('Estado de misión alterado');
    return row;
  }
  private taskRows(id: string): TaskRow[] { return this.db.prepare('SELECT id,agent,status,result,digest FROM tasks WHERE mission=? ORDER BY rowid').all(id) as unknown as TaskRow[]; }
  private outputs(id: string): Output[] {
    const rows = this.taskRows(id);
    const completed = this.events().filter(e => e.missionId === id && e.kind === 'task.completed');
    if (completed.length !== rows.filter(t => t.status === 'done').length || rows.some(t => t.status === 'pending' && (t.result !== null || t.digest !== null))) throw new Error('Estado de tarea alterado');
    return rows.filter(t => t.status === 'done').map(t => {
      if (!t.result || !t.digest) throw new Error('Resultado ausente');
      const result = JSON.parse(t.result) as Record<string, unknown>;
      if (digest(result) !== t.digest || completed.filter(e => e.actor === t.agent && e.detail === t.digest).length !== 1) throw new Error('Resultado alterado');
      return { taskId: t.id, agentId: t.agent, result, digest: t.digest };
    });
  }
  private messages(id: string): InternalMessage[] {
    const messages = this.db.prepare('SELECT * FROM messages WHERE missionId=? ORDER BY rowid').all(id) as unknown as InternalMessage[];
    const events = this.events().filter(e => e.missionId === id && e.kind === 'message.delivered');
    if (events.length !== messages.length || messages.some(m => events.filter(e => e.detail === digest(m)).length !== 1)) throw new Error('Mensaje alterado o ausente');
    return messages;
  }
  create(plan: Plan): void {
    this.guarded(plan?.id ?? 'desconocida', () => {
      validatePlan(plan);
      this.db.prepare('INSERT INTO missions VALUES (?,?,?,?,NULL)').run(plan.id, canonical(plan), digest(plan), 'creada');
      for (const t of plan.tasks) this.db.prepare('INSERT INTO tasks VALUES (?,?,?,\'pending\',NULL,NULL)').run(plan.id, t.id, t.agentId);
      this.event(plan.id, 'mission.created', 'supervisor', digest(plan));
    });
  }
  private checkGrant(envelope: Signed<Grant>, mission: MissionRow, requireCurrent = true): Grant {
    verifySigned(envelope, this.publicKey);
    const g = envelope.payload;
    if (g.kind !== 'grant' || typeof g.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(g.id) || g.authority !== this.authority || g.missionId !== mission.id || g.planHash !== mission.plan_hash || !Number.isSafeInteger(g.expiresAt) || (requireCurrent && g.expiresAt <= Date.now()) || !Number.isSafeInteger(g.maxSteps) || g.maxSteps < 1 || g.maxSteps > 12) throw new Error('Autorización fuera de alcance o caducada');
    return g;
  }
  authorize(envelope: Signed<Grant>): void {
    this.guarded(envelope.payload.missionId, () => {
      const mission = this.mission(envelope.payload.missionId);
      if (mission.status !== 'creada') throw new Error('Estado no permite autorización');
      const g = this.checkGrant(envelope, mission);
      this.db.prepare('INSERT INTO grants(id,mission,body,signature) VALUES (?,?,?,?)').run(g.id, mission.id, canonical(g), envelope.signature);
      this.db.prepare('UPDATE missions SET status=?,grant_id=? WHERE id=?').run('autorizada', g.id, mission.id);
      this.event(mission.id, 'mission.authorized', 'humano-local', digest(g));
    });
  }
  control(envelope: Signed<Control>): void {
    this.guarded(envelope.payload.missionId, () => {
      verifySigned(envelope, this.publicKey);
      const c = envelope.payload;
      const mission = this.mission(c.missionId);
      if (!['cancel', 'revoke'].includes(c.kind) || !/^[a-zA-Z0-9-]{1,80}$/.test(c.nonce) || c.grantId !== mission.grant_id || !['autorizada', 'ejecutando'].includes(mission.status)) throw new Error('Control fuera de alcance');
      this.db.prepare('INSERT INTO controls VALUES (?,?,?)').run(c.nonce, canonical(c), envelope.signature);
      if (c.kind === 'cancel') this.db.prepare('UPDATE missions SET status=? WHERE id=?').run('cancelada', c.missionId);
      else this.db.prepare('UPDATE grants SET revoked=1 WHERE id=?').run(c.grantId);
      this.event(c.missionId, c.kind === 'cancel' ? 'mission.cancelled' : 'grant.revoked', 'humano-local', digest(c));
    });
  }
  step(id: string): { status: MissionState; completed: number } {
    return this.guarded(id, () => {
      const mission = this.mission(id);
      const plan = JSON.parse(mission.plan) as Plan;
      const rows = this.taskRows(id);
      if (rows.length !== 12 || rows.some((r, i) => r.id !== plan.tasks[i]?.id || r.agent !== plan.tasks[i]?.agentId)) throw new Error('Tareas alteradas');
      const outputs = this.outputs(id);
      this.messages(id);
      if (['cancelada', 'completada', 'limitada'].includes(mission.status)) return { status: mission.status, completed: outputs.length };
      if (!mission.grant_id || mission.status === 'creada') throw new Error('Misión sin autorización');
      const stored = this.db.prepare('SELECT body,signature,revoked FROM grants WHERE id=?').get(mission.grant_id) as unknown as GrantRow | undefined;
      if (!stored || stored.revoked || this.events().some(e => e.missionId === id && e.kind === 'grant.revoked')) throw new Error('Autorización revocada o ausente');
      const grant = this.checkGrant({ payload: JSON.parse(stored.body) as Grant, signature: stored.signature }, mission, false);
      if (outputs.length >= grant.maxSteps || grant.expiresAt <= Date.now()) {
        this.db.prepare('UPDATE missions SET status=? WHERE id=?').run('limitada', id);
        this.event(id, 'mission.limited', 'nucleo', 'Límite firmado alcanzado');
        return { status: 'limitada', completed: outputs.length };
      }
      const task = plan.tasks.find(t => !outputs.some(o => o.taskId === t.id) && t.dependencies.every(d => outputs.some(o => o.taskId === d)));
      if (!task) throw new Error('Dependencias sin resolver');
      const dependencies = task.dependencies.map(d => outputs.find(o => o.taskId === d)!);
      const result = executeSynthetic(task, structuredClone(dependencies));
      const hash = digest(result);
      this.db.prepare('UPDATE tasks SET status=\'done\',result=?,digest=? WHERE mission=? AND id=? AND status=\'pending\'').run(canonical(result), hash, id, task.id);
      for (const dep of dependencies) {
        const message: InternalMessage = { id: digest([id, dep.taskId, task.id]), missionId: id, sender: dep.agentId, recipient: task.agentId, dependency: dep.taskId, resultDigest: dep.digest };
        this.db.prepare('INSERT INTO messages VALUES (?,?,?,?,?,?)').run(message.id, id, message.sender, message.recipient, message.dependency, message.resultDigest);
        this.event(id, 'message.delivered', 'nucleo', digest(message));
      }
      this.event(id, 'task.completed', task.agentId, hash);
      const completed = outputs.length + 1;
      const status = completed === 12 ? 'completada' : completed >= grant.maxSteps ? 'limitada' : 'ejecutando';
      this.db.prepare('UPDATE missions SET status=? WHERE id=?').run(status, id);
      if (status !== 'ejecutando') this.event(id, 'mission.' + status, 'nucleo', 'Objetivo o límite alcanzado');
      return { status, completed };
    });
  }
  report(id: string): Report {
    return this.transaction(() => {
      if (!this.verifyAudit()) throw new Error('Integridad de auditoría inválida');
      const mission = this.mission(id);
      const outputs = this.outputs(id);
      const messages = this.messages(id);
      const events = this.events();
      return { missionId: id, status: mission.status, outputs, messages, events, auditRoot: events.at(-1)?.hash ?? 'ROOT', resultDigest: digest(outputs) };
    });
  }
}
