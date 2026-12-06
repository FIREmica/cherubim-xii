import type { DocumentStore } from '../persistence/store.js';
import { identify } from '../core/registry.js';
import { digest, fingerprint, verifySigned, type Signed } from '../genesis/model.js';

export type Scope = 'individual' | 'collective' | 'episode';
export interface Fact { subject: string; state: string; impact: 'blocked' | 'none' }
export interface Lease { kind: 'memory-lease'; storeId: string; agentId: string; publicKey: string; missionId: string; scopes: Scope[]; expiresAt: number; nonce: string }
interface Access { leaseHash: string; nonce: string }
export interface Proposal extends Access { kind: 'propose'; id: string; expectedVersion: number; scope: Scope; readers: string[]; fact: Fact; source: { id: string; digest: string }; expiresAt: number }
export interface Query extends Access { kind: 'query'; terms: string; limit: number }
export interface CacheKey { agentId: string; missionId: string; model: string; prompt: string; schema: string; inputHash: string }
interface CacheQuery extends Access { kind: 'cached'; key: CacheKey }
interface Dependency { id: string; version: number }
type Admin = { kind: 'admit'; id: string; version: number; contentHash: string; confidence: 'verified' | 'reviewed'; nonce: string }
 | { kind: 'invalidate'; id: string; version: number; nonce: string }
 | { kind: 'revoke'; leaseHash: string; nonce: string }
 | { kind: 'compact'; nonce: string }
 | { kind: 'cache'; key: CacheKey; label: 'urgent' | 'routine'; dependencies: Dependency[]; expiresAt: number; nonce: string };
export interface RecordEntry { id: string; version: number; scope: Scope; owner: string; missionId: string; readers: string[]; fact: Fact; source: Proposal['source']; expiresAt: number; status: 'quarantine' | 'valid' | 'invalid'; confidence: 'untrusted' | 'reviewed' | 'verified'; semanticHash: string; admission: Signed<Admin> | null }
interface Event { seq: number; kind: string; subjectHash: string; previous: string; hash: string }
interface Cache { command: Signed<Admin>; key: CacheKey; label: 'urgent' | 'routine'; dependencies: Dependency[]; expiresAt: number }
export interface MemoryState { schema: 1; authority: string; leases: Record<string, Signed<Lease>>; revoked: string[]; nonces: string[]; records: RecordEntry[]; versions: Record<string, number>; cache: Record<string, Cache>; events: Event[]; anchor: string; archived: number; stateHash: string }
const SCOPES: Scope[] = ['individual', 'collective', 'episode'];
export function contentHash(record: RecordEntry): string { const { admission: _admission, status: _status, confidence: _confidence, ...content } = record; return digest(content); }
const token = (s: string): boolean => typeof s === 'string' && /^[A-Za-z0-9-]{1,80}$/.test(s);
function normalizeSubject(value: string): string {
 const text = value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
 const aliases: Record<string, string> = { 'servidor de almacenamiento': 'storage server', 'storage server': 'storage server', 'servidor web': 'web server', 'web server': 'web server', 'notice': 'notice', 'aviso': 'notice' };
 if (!Object.hasOwn(aliases, text)) throw new Error('Sujeto fuera del vocabulario sintético');
 return aliases[text]!;
}
export function normalizeFact(input: Fact): Fact {
 if (!input || Object.keys(input).sort().join(',') !== 'impact,state,subject') throw new Error('Hecho no estructurado');
 const states: Record<string, string> = { offline: 'offline', down: 'offline', 'fuera de linea': 'offline', online: 'online', up: 'online', notice: 'notice', aviso: 'notice' };
 const state = states[input.state];
 if (!Object.hasOwn(states, input.state) || !['blocked', 'none'].includes(input.impact)) throw new Error('Hecho fuera de esquema');
 return { subject: normalizeSubject(input.subject), state: state!, impact: input.impact };
}
export function classify(fact: Fact): 'urgent' | 'routine' { const f = normalizeFact(fact); return f.state === 'offline' && f.impact === 'blocked' ? 'urgent' : 'routine'; }
function projection(s: MemoryState) { const { stateHash: _hash, ...body } = s; return body; }
function valid(s: MemoryState, authority: string): boolean {
 try {
  if (s.schema !== 1 || s.authority !== fingerprint(authority) || s.stateHash !== digest(projection(s))) return false;
  let previous = s.anchor;
  for (const { hash, ...event } of s.events) { if (event.previous !== previous || hash !== digest(event)) return false; previous = hash; }
  for (const lease of Object.values(s.leases)) verifySigned(lease, authority);
  for (const record of s.records) if (record.admission) { verifySigned(record.admission, authority); const a = record.admission.payload; if (a.kind !== 'admit' || a.id !== record.id || a.version !== record.version || a.contentHash !== contentHash(record)) return false; }
  for (const cache of Object.values(s.cache)) { verifySigned(cache.command, authority); const c = cache.command.payload; if (c.kind !== 'cache' || digest([c.key,c.label,c.dependencies,c.expiresAt]) !== digest([cache.key,cache.label,cache.dependencies,cache.expiresAt])) return false; }
  return true;
 } catch { return false; }
}
export const verifyMemorySnapshot = valid;
export class Memory {
 constructor(private readonly store: DocumentStore, private readonly id: string, private readonly authority: string) {}
 async initialize(): Promise<void> {
  await this.store.transact<MemoryState, void>(this.id, current => {
   if (current) throw new Error('No sobrescribir memoria');
   const state: MemoryState = { schema: 1, authority: fingerprint(this.authority), leases: {}, revoked: [], nonces: [], records: [], versions: {}, cache: {}, events: [], anchor: 'ROOT', archived: 0, stateHash: '' };
   state.stateHash = digest(projection(state)); return { state, result: undefined };
  });
 }
 private async change<T>(kind: string, subject: unknown, fn: (s: MemoryState) => T): Promise<T> {
  return this.store.transact<MemoryState, T>(this.id, current => {
   if (!current || !valid(current.state, this.authority)) throw new Error('Memoria alterada o ancla incorrecta');
   const s = current.state, result = fn(s);
   const event = { seq: s.archived + s.events.length + 1, kind, subjectHash: digest(subject), previous: s.events.at(-1)?.hash ?? s.anchor };
   s.events.push({ ...event, hash: digest(event) }); s.stateHash = digest(projection(s));
   return { state: s, result };
  });
 }
 private nonce(s: MemoryState, value: string) {
  if (!token(value) || s.nonces.includes(value) || s.nonces.length >= 2048) throw new Error('Replay o límite de operaciones'); s.nonces.push(value);
 }
 private access<T extends Access>(s: MemoryState, input: Signed<T>): Lease {
  const lease = s.leases[input.payload.leaseHash];
  if (!lease || s.revoked.includes(input.payload.leaseHash) || lease.payload.expiresAt <= Date.now()) throw new Error('Acceso a memoria denegado');
  verifySigned(input, lease.payload.publicKey); this.nonce(s, input.payload.nonce); return lease.payload;
 }
 private visible(s: MemoryState, r: RecordEntry, l: Lease): boolean {
  return r.status === 'valid' && r.version === s.versions[r.id] && r.expiresAt > Date.now() && l.scopes.includes(r.scope)
   && (r.scope === 'individual' ? r.owner === l.agentId : r.scope === 'episode' ? r.missionId === l.missionId && r.readers.includes(l.agentId) : r.readers.includes(l.agentId));
 }
 async grant(input: Signed<Lease>): Promise<void> {
  const command = structuredClone(input); verifySigned(command, this.authority);
  await this.change('lease.granted', digest(command), s => {
   const l = command.payload; identify(l.agentId); fingerprint(l.publicKey);
   if (l.kind !== 'memory-lease' || l.storeId !== this.id || !token(l.missionId) || l.expiresAt <= Date.now() || !Number.isSafeInteger(l.expiresAt) || !l.scopes.length || l.scopes.some(x => !SCOPES.includes(x)) || fingerprint(l.publicKey) === fingerprint(this.authority)) throw new Error('Concesión de memoria inválida');
   this.nonce(s, l.nonce); s.leases[digest(command)] = command;
  });
 }
 async propose(input: Signed<Proposal>): Promise<{ id: string; version: number; duplicate: boolean }> {
  const command = structuredClone(input);
  return this.change('knowledge.proposed', digest(command), s => {
   const l = this.access(s, command), p = command.payload, fact = normalizeFact(p.fact);
   if (p.kind !== 'propose' || !token(p.id) || !l.scopes.includes(p.scope) || !SCOPES.includes(p.scope) || !Number.isSafeInteger(p.expectedVersion) || p.expectedVersion < 0 || p.expectedVersion !== (s.versions[p.id] ?? 0) || !p.readers.length || p.readers.length > 12 || new Set(p.readers).size !== p.readers.length || !p.readers.includes(l.agentId) || !Number.isSafeInteger(p.expiresAt) || p.expiresAt <= Date.now() || p.expiresAt > l.expiresAt || !token(p.source.id) || !/^[a-f0-9]{64}$/.test(p.source.digest)) throw new Error('Propuesta fuera de alcance');
   p.readers.forEach(identify);
   const previous = s.records.find(r => r.id === p.id && r.version === p.expectedVersion);
   if (p.expectedVersion > 0 && (!previous || previous.owner !== l.agentId || previous.scope !== p.scope || previous.missionId !== l.missionId || digest(previous.readers) !== digest([...p.readers].sort()))) throw new Error('No reemplazar memoria ajena o cambiar ACL');
   // ACL, propietario y misión forman parte de la deduplicación, nunca se amplían.
   const semanticHash = digest([fact, p.scope, l.agentId, p.scope === 'episode' ? l.missionId : '', [...p.readers].sort(), p.source]);
   const duplicate = s.records.find(r => r.semanticHash === semanticHash && r.expiresAt > Date.now() && r.status !== 'invalid' && r.version === s.versions[r.id]);
   if (duplicate) return { id: duplicate.id, version: duplicate.version, duplicate: true };
   if (s.records.length >= 128) throw new Error('Compactar memoria antes de continuar');
   const version = p.expectedVersion + 1; s.versions[p.id] = version;
   s.records.push({ id: p.id, version, scope: p.scope, owner: l.agentId, missionId: l.missionId, readers: [...p.readers].sort(), fact, source: p.source, expiresAt: p.expiresAt, status: 'quarantine', confidence: 'untrusted', semanticHash, admission: null });
   return { id: p.id, version, duplicate: false };
  });
 }
 async admin(input: Signed<Admin>): Promise<void> {
  const command = structuredClone(input); verifySigned(command, this.authority);
  await this.change('authority.' + command.payload.kind, digest(command), s => {
   const c = command.payload; this.nonce(s, c.nonce);
   if (c.kind === 'revoke') { if (!s.leases[c.leaseHash]) throw new Error('Concesión desconocida'); s.revoked.push(c.leaseHash); }
   else if (c.kind === 'admit' || c.kind === 'invalidate') {
    const r = s.records.find(x => x.id === c.id && x.version === c.version);
    if (!r || r.version !== s.versions[r.id] || r.expiresAt <= Date.now()) throw new Error('Versión desconocida o caducada');
    if (c.kind === 'admit') { if (r.status !== 'quarantine' || c.contentHash !== contentHash(r) || !['reviewed', 'verified'].includes(c.confidence)) throw new Error('Admisión inválida'); r.status = 'valid'; r.confidence = c.confidence; r.admission = command; }
    else r.status = 'invalid';
   } else if (c.kind === 'cache') {
    identify(c.key.agentId);
    const dependencies = c.dependencies.map(d => s.records.find(r => r.id === d.id && r.version === d.version));
    if (!token(c.key.missionId) || !/^[a-f0-9]{64}$/.test(c.key.inputHash) || [c.key.model, c.key.prompt, c.key.schema].some(x => typeof x !== 'string' || !x.length || x.length > 120) || !['urgent', 'routine'].includes(c.label) || !Number.isSafeInteger(c.expiresAt) || c.expiresAt <= Date.now() || !dependencies.length || dependencies.some(r => !r || r.status !== 'valid' || r.confidence !== 'verified' || s.versions[r.id] !== r.version || c.expiresAt > r.expiresAt || classify(r.fact) !== c.label)) throw new Error('Caché no validada');
    s.cache[digest(c.key)] = { command, key: c.key, label: c.label, dependencies: c.dependencies, expiresAt: c.expiresAt };
   } else if (c.kind === 'compact') {
    const old = s.records.filter(r => r.status === 'invalid' || r.expiresAt <= Date.now() || s.versions[r.id] !== r.version);
    s.records = s.records.filter(r => !old.includes(r));
    s.anchor = digest([s.anchor, s.events.at(-1)?.hash ?? 'ROOT', old.map(digest)]); s.archived += s.events.length; s.events = [];
    for (const [key, cache] of Object.entries(s.cache)) if (cache.expiresAt <= Date.now() || cache.dependencies.some(d => !s.records.some(r => r.id === d.id && r.version === d.version && r.status === 'valid'))) delete s.cache[key];
   } else throw new Error('Acción no permitida');
  });
 }
 async query(input: Signed<Query>): Promise<RecordEntry[]> {
  const command = structuredClone(input);
  return this.change('context.selected', digest(command), s => {
   const l = this.access(s, command), q = command.payload;
   if (q.kind !== 'query' || typeof q.terms !== 'string' || q.terms.length > 80 || !Number.isSafeInteger(q.limit) || q.limit < 1 || q.limit > 8) throw new Error('Consulta excede límite');
   const normalized = q.terms.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
   let search = normalized;
   try { search = normalizeSubject(normalized); } catch { /* Conservar búsquedas parciales o desconocidas. */ }
   const terms = search.split(/\s+/).filter(Boolean);
   return s.records.filter(r => this.visible(s, r, l) && terms.every(t => [r.fact.subject, r.fact.state, r.source.id.toLowerCase()].join(' ').includes(t))).sort((a, b) => a.id.localeCompare(b.id)).slice(0, q.limit);
  });
 }
 async cached(input: Signed<CacheQuery>): Promise<'urgent' | 'routine' | null> {
  const command = structuredClone(input);
  return this.change('cache.queried', digest(command), s => {
   const l = this.access(s, command), q = command.payload;
   if (q.kind !== 'cached' || q.key.agentId !== l.agentId || q.key.missionId !== l.missionId) throw new Error('Caché fuera de identidad o misión');
   const c = s.cache[digest(q.key)];
   if (!c || c.expiresAt <= Date.now() || c.dependencies.some(d => !s.records.some(r => r.id === d.id && r.version === d.version && this.visible(s, r, l)))) return null;
   return c.label;
  });
 }
 // Solo para el anfitrión humano de confianza; nunca exponer snapshot como herramienta de agente.
 async snapshot(): Promise<MemoryState> { const row = await this.store.read<MemoryState>(this.id); if (!row || !valid(row.state, this.authority)) throw new Error('Integridad de memoria inválida'); return row.state; }
}
