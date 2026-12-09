import { randomUUID } from 'node:crypto';
import { digest, verifySigned, type Signed, fingerprint } from '../genesis/model.js';
import { IntegrityStore } from '../persistence/integrity.js';
import { MANDATES } from '../mandatum/engine.js';
import { EDEN_AREAS, EDEN_PLANS, edenPlan, type EdenPlanCode } from './catalog.js';

const REGISTRY_ID = 'eden-organizations';
const MAX_ORGANIZATIONS = 100;
const MAX_EVENTS = 4096;
const MAX_MISSIONS_PER_ORGANIZATION = 200;
type Signer = <T>(payload: T) => Signed<T>;
type OrganizationStatus = 'draft' | 'active' | 'paused';
type MissionStatus = 'proposed' | 'approved-for-engine-review';

export interface OrganizationDepartment { id: string; name: string; purpose: string; guardians: string[] }
export interface OrganizationMandate {
  guardianId: string; contractHash: string; mandate: string; responsibilities: string[];
  tools: string[]; objectives: string[]; authority: 'inherited-only'; executionAuthority: false;
}
export interface OrganizationMission {
  id: string; title: string; objective: string; area: string; guardianId: string;
  priority: 'alta' | 'media' | 'baja'; successCriteria: string; budgetTokens: number;
  status: MissionStatus; executionMode: 'manual'; grantStatus: 'not-issued';
  grantId: null; reservedTokens: 0; approvedAt: number | null; engineStatus: 'not-prepared' | 'prepared';
  engineExecutionId: string | null; engineSpecHash: string | null; engineQueueId: string | null; createdAt: number;
}
export interface OrganizationRecord {
  schema: 1; id: string; revision: number; name: string; sector: string; summary: string; brief: string;
  status: OrganizationStatus; plan: EdenPlanCode; planLimits: { organizations: number; missionsPerMonth: number; mandateSlots: number; declaredBudgetUsd: number }; monthlyBudget: number; currency: 'USD';
  departments: OrganizationDepartment[]; mandates: OrganizationMandate[]; tools: string[];
  resources: string[]; commercialGoals: string[]; successMetrics: string[]; risks: string[];
  proposalSource: 'local-deterministic-template'; baseMandatumCatalogHash: string;
  createdAt: number; updatedAt: number; approvedAt: number | null; missions: OrganizationMission[];
}
export type OrganizationEventKind = 'created' | 'approved' | 'paused' | 'resumed' | 'mission-proposed' | 'mission-approved' | 'mission-engine-prepared';
export interface OrganizationEvent {
  kind: OrganizationEventKind; organizationId: string; revision: number; at: number;
  nonce: string; previousHash: string | null; recordHash: string; missionId: string | null;
}
interface Registry { schema: 1; organizations: Signed<OrganizationRecord>[]; events: Signed<OrganizationEvent>[] }

const exact = (value: object, keys: string) => Object.keys(value).sort().join(',') === keys;
const idPattern = /^ORG-[A-F0-9-]{36}$/;
const missionIdPattern = /^EDEN-MISSION-[A-F0-9-]{36}$/;
const hashPattern = /^[a-f0-9]{64}$/;
const agentIds = new Set(MANDATES.map(mandate => mandate.agentId));
const areas = new Set<string>([...EDEN_AREAS.map(area => area.slug), 'general']);
const groups = [
  { id: 'custodia', name: 'CUSTODIA', purpose: 'Identidad, seguridad y protección de accesos.', guardians: MANDATES.slice(0, 3).map(m => m.agentId) },
  { id: 'ministerium', name: 'MINISTERIUM', purpose: 'Desarrollo, soluciones y ejecución supervisada.', guardians: MANDATES.slice(3, 6).map(m => m.agentId) },
  { id: 'foedus', name: 'FOEDUS', purpose: 'Memoria, coordinación y organización.', guardians: MANDATES.slice(6, 9).map(m => m.agentId) },
  { id: 'vigilantia', name: 'VIGILANTIA', purpose: 'Observación, investigación y evaluación.', guardians: MANDATES.slice(9, 12).map(m => m.agentId) },
] as const;
const list = (value: unknown, max: number, length: number, field: string): string[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > max || value.some(item => typeof item !== 'string' || item.length > length || item.trim() !== item)) throw new TypeError('Campo ' + field + ' inválido');
  return value.map(item => item as string).filter(item => item.length > 0);
};
const text = (value: unknown, max: number, field: string, required = false): string => {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim()) || value.trim() !== value) throw new TypeError('Campo ' + field + ' inválido');
  return value;
};
function assertRecord(record: OrganizationRecord) {
  if (!record || !exact(record, 'approvedAt,baseMandatumCatalogHash,brief,commercialGoals,createdAt,currency,departments,id,mandates,missions,monthlyBudget,name,plan,planLimits,proposalSource,resources,revision,risks,schema,sector,status,successMetrics,summary,tools,updatedAt') || record.schema !== 1 || !idPattern.test(record.id) || !Number.isSafeInteger(record.revision) || record.revision < 1 || !edenPlan(record.plan) || !['draft', 'active', 'paused'].includes(record.status) || record.currency !== 'USD' || record.proposalSource !== 'local-deterministic-template' || !hashPattern.test(record.baseMandatumCatalogHash) || !Number.isFinite(record.monthlyBudget) || record.monthlyBudget < 0 || record.monthlyBudget > 1_000_000 || !Number.isSafeInteger(record.createdAt) || !Number.isSafeInteger(record.updatedAt) || record.updatedAt < record.createdAt || (record.status === 'draft' ? record.approvedAt !== null : !Number.isSafeInteger(record.approvedAt))) throw new Error('Registro de organización inválido');
  if (!record.planLimits || !exact(record.planLimits, 'declaredBudgetUsd,mandateSlots,missionsPerMonth,organizations') || !Number.isSafeInteger(record.planLimits.organizations) || record.planLimits.organizations < 0 || !Number.isSafeInteger(record.planLimits.missionsPerMonth) || record.planLimits.missionsPerMonth < 0 || !Number.isSafeInteger(record.planLimits.mandateSlots) || record.planLimits.mandateSlots < 1 || record.planLimits.mandateSlots > 12 || !Number.isFinite(record.planLimits.declaredBudgetUsd) || record.planLimits.declaredBudgetUsd < 0) throw new Error('Snapshot de l?mites del plan inv?lido');
  if (record.monthlyBudget > record.planLimits.declaredBudgetUsd) throw new Error('Budget exceeds the signed plan snapshot');
  text(record.name, 120, 'name', true); text(record.sector, 120, 'sector'); text(record.summary, 1200, 'summary'); text(record.brief, 2000, 'brief', true);
  if (!Array.isArray(record.departments) || record.departments.length > 6 || !Array.isArray(record.mandates) || record.mandates.length !== record.planLimits?.mandateSlots || !Array.isArray(record.missions) || record.missions.length > MAX_MISSIONS_PER_ORGANIZATION) throw new Error('Estructura de organización inválida');
  const departmentGuardians = new Set<string>();
  for (const department of record.departments) {
    if (!exact(department, 'guardians,id,name,purpose') || !/^[a-z0-9-]{1,40}$/.test(department.id) || typeof department.name !== 'string' || department.name.length > 120 || typeof department.purpose !== 'string' || department.purpose.length > 500 || !Array.isArray(department.guardians) || department.guardians.length > 12) throw new Error('Departamento inválido');
    for (const guardian of department.guardians) { if (!agentIds.has(guardian) || departmentGuardians.has(guardian)) throw new Error('Asignación de departamento inválida'); departmentGuardians.add(guardian); }
  }
  if (departmentGuardians.size !== record.mandates.length) throw new Error('Department assignment count mismatch');
  const seenMandates = new Set<string>();
  for (const mandate of record.mandates) {
    if (!exact(mandate, 'authority,contractHash,executionAuthority,guardianId,mandate,objectives,responsibilities,tools') || !agentIds.has(mandate.guardianId) || seenMandates.has(mandate.guardianId) || !hashPattern.test(mandate.contractHash) || mandate.authority !== 'inherited-only' || mandate.executionAuthority !== false) throw new Error('Mandato organizacional inválido');
    seenMandates.add(mandate.guardianId); text(mandate.mandate, 500, 'mandate'); list(mandate.responsibilities, 6, 200, 'responsibilities'); list(mandate.tools, 8, 60, 'tools'); list(mandate.objectives, 6, 240, 'objectives');
  }
  if (seenMandates.size !== record.mandates.length || [...departmentGuardians].some(id => !seenMandates.has(id))) throw new Error('Department and mandate assignments differ');
  list(record.tools, 12, 60, 'tools'); list(record.resources, 10, 200, 'resources'); list(record.commercialGoals, 6, 240, 'commercialGoals'); list(record.successMetrics, 6, 240, 'successMetrics'); list(record.risks, 6, 240, 'risks');
  const missionIds = new Set<string>();
  for (const mission of record.missions) {
    if (!exact(mission, 'approvedAt,area,budgetTokens,createdAt,engineExecutionId,engineQueueId,engineSpecHash,engineStatus,executionMode,grantId,grantStatus,guardianId,id,objective,priority,reservedTokens,status,successCriteria,title') || !missionIdPattern.test(mission.id) || missionIds.has(mission.id) || !areas.has(mission.area) || !record.mandates.some(mandate => mandate.guardianId === mission.guardianId) || !['alta', 'media', 'baja'].includes(mission.priority) || !['proposed', 'approved-for-engine-review'].includes(mission.status) || mission.executionMode !== 'manual' || mission.grantStatus !== 'not-issued' || mission.grantId !== null || mission.reservedTokens !== 0 || !['not-prepared', 'prepared'].includes(mission.engineStatus) || (mission.engineStatus === 'not-prepared' ? mission.engineExecutionId !== null || mission.engineSpecHash !== null || mission.engineQueueId !== null : !/^CHX008-EDEN-[A-F0-9]{32}$/.test(mission.engineExecutionId ?? '') || !hashPattern.test(mission.engineSpecHash ?? '') || !/^console-operation-[a-f0-9-]{36}$/.test(mission.engineQueueId ?? '') || mission.status !== 'approved-for-engine-review') || !Number.isSafeInteger(mission.createdAt) || (mission.status === 'proposed' ? mission.approvedAt !== null : !Number.isSafeInteger(mission.approvedAt)) || !Number.isSafeInteger(mission.budgetTokens) || mission.budgetTokens < 0 || mission.budgetTokens > 100_000_000) throw new Error('Misión organizacional inválida');
    missionIds.add(mission.id); text(mission.title, 160, 'mission.title', true); text(mission.objective, 1200, 'mission.objective'); text(mission.successCriteria, 600, 'mission.successCriteria');
  }
}
function assertRegistry(value: Signed<Registry>, root: string, human: string): Registry {
  verifySigned(value, root); const registry = value.payload;
  if (!exact(registry, 'events,organizations,schema') || registry.schema !== 1 || !Array.isArray(registry.organizations) || registry.organizations.length > MAX_ORGANIZATIONS || !Array.isArray(registry.events) || registry.events.length > MAX_EVENTS) throw new Error('Registro EDEN inválido');
  const records = new Map<string, OrganizationRecord>(), executionIds = new Set<string>();
  for (const signed of registry.organizations) { verifySigned(signed, human); assertRecord(signed.payload); if (records.has(signed.payload.id)) throw new Error('Organización duplicada'); for (const mission of signed.payload.missions) if (mission.engineExecutionId) { if (executionIds.has(mission.engineExecutionId)) throw new Error('Ejecución técnica vinculada a más de una misión'); executionIds.add(mission.engineExecutionId); } records.set(signed.payload.id, signed.payload); }
  const state = new Map<string, { revision: number; status: OrganizationStatus; lastHash: string | null; lastAt: number; missions: Map<string, MissionStatus>; engineExecutions: Map<string, { executionId: string; specHash: string; queueId: string }> }>();
  const nonces = new Set<string>();
  for (const signed of registry.events) {
    verifySigned(signed, human); const event = signed.payload;
    if (!exact(event, 'at,kind,missionId,nonce,organizationId,previousHash,recordHash,revision') || !records.has(event.organizationId) || !Number.isSafeInteger(event.at) || event.at < 0 || !Number.isSafeInteger(event.revision) || !hashPattern.test(event.recordHash) || !/^[A-F0-9-]{36}$/.test(event.nonce) || nonces.has(event.nonce) || !['created', 'approved', 'paused', 'resumed', 'mission-proposed', 'mission-approved', 'mission-engine-prepared'].includes(event.kind)) throw new Error('Evento EDEN inválido');
    nonces.add(event.nonce); const prior = state.get(event.organizationId);
    if (event.revision !== (prior?.revision ?? 0) + 1 || event.previousHash !== (prior?.lastHash ?? null) || event.at < (prior?.lastAt ?? 0)) throw new Error('Cadena de auditoría EDEN inválida');
    let status: OrganizationStatus = prior?.status ?? 'draft'; const missions = new Map(prior?.missions ?? []); const engineExecutions = new Map(prior?.engineExecutions ?? []);
    if (event.kind === 'created') { if (prior || event.revision !== 1 || event.missionId !== null) throw new Error('Creación EDEN duplicada'); status = 'draft'; }
    else if (event.kind === 'approved') { if (!prior || status !== 'draft' || event.missionId !== null) throw new Error('Aprobación EDEN inválida'); status = 'active'; }
    else if (event.kind === 'paused') { if (!prior || status !== 'active' || event.missionId !== null) throw new Error('Pausa EDEN inválida'); status = 'paused'; }
    else if (event.kind === 'resumed') { if (!prior || status !== 'paused' || event.missionId !== null) throw new Error('Reactivación EDEN inválida'); status = 'active'; }
    else if (event.kind === 'mission-proposed') { if (!prior || status !== 'active' || !event.missionId || !missionIdPattern.test(event.missionId) || missions.has(event.missionId)) throw new Error('Propuesta de misión inválida'); missions.set(event.missionId, 'proposed'); }
    else if (event.kind === 'mission-approved') { if (!prior || status !== 'active' || !event.missionId || missions.get(event.missionId) !== 'proposed') throw new Error('Aprobación de misión inválida'); missions.set(event.missionId, 'approved-for-engine-review'); }
    else if (event.kind === 'mission-engine-prepared') {
      if (!prior || status !== 'active' || !event.missionId || missions.get(event.missionId) !== 'approved-for-engine-review' || engineExecutions.has(event.missionId)) throw new Error('Preparación técnica de misión inválida');
      const mission = records.get(event.organizationId)!.missions.find(item => item.id === event.missionId);
      if (!mission || mission.engineStatus !== 'prepared' || !mission.engineExecutionId || !mission.engineSpecHash) throw new Error('Vínculo técnico ausente');
      engineExecutions.set(event.missionId, { executionId: mission.engineExecutionId, specHash: mission.engineSpecHash, queueId: mission.engineQueueId! });
    }
    state.set(event.organizationId, { revision: event.revision, status, lastHash: digest(signed), lastAt: event.at, missions, engineExecutions });
  }
  if (state.size !== records.size) throw new Error('Organización sin historial firmado');
  for (const [id, record] of records) {
    const history = state.get(id)!; const signed = registry.organizations.find(item => item.payload.id === id)!;
    if (history.revision !== record.revision || history.status !== record.status || history.lastAt !== record.updatedAt || history.lastHash === null || registry.events.filter(e => e.payload.organizationId === id).at(-1)?.payload.recordHash !== digest(signed) || history.missions.size !== record.missions.length || history.engineExecutions.size !== record.missions.filter(mission => mission.engineStatus === 'prepared').length) throw new Error('Proyección EDEN no coincide con su auditoría');
    for (const mission of record.missions) {
      if (history.missions.get(mission.id) !== mission.status) throw new Error('Estado de misión EDEN no coincide con auditoría');
      const binding = history.engineExecutions.get(mission.id);
      if (mission.engineStatus === 'prepared' ? !binding || binding.executionId !== mission.engineExecutionId || binding.specHash !== mission.engineSpecHash || binding.queueId !== mission.engineQueueId : !!binding) throw new Error('Vínculo técnico de misión no coincide con auditoría');
    }
  }
  return registry;
}
function defaultMandates(planCode: EdenPlanCode): OrganizationMandate[] {
  const count = edenPlan(planCode)!.limits.mandateSlots;
  const freeWorkflow = new Set(['CHX-03', 'CHX-07', 'CHX-11']);
  return (planCode === 'free' ? MANDATES.filter(m => freeWorkflow.has(m.agentId)) : MANDATES).slice(0, count).map(m => ({ guardianId: m.agentId, contractHash: m.contractHash, mandate: m.responsibility, responsibilities: [m.responsibility], tools: [], objectives: [m.metric], authority: 'inherited-only', executionAuthority: false }));
}
function defaultDepartments(planCode: EdenPlanCode): OrganizationDepartment[] {
  const included = new Set(defaultMandates(planCode).map(m => m.guardianId));
  return groups.map(group => ({ ...group, guardians: group.guardians.filter(id => included.has(id)) })).filter(group => group.guardians.length > 0);
}
function monthStart(now: number): number { const date = new Date(now); return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1); }
function makeEventPayload(kind: OrganizationEventKind, record: OrganizationRecord, previousHash: string | null, missionId: string | null, at: number): OrganizationEvent {
  return { kind, organizationId: record.id, revision: record.revision, at, nonce: randomUUID().toUpperCase(), previousHash, recordHash: '', missionId };
}

export class EdenOrganizations {
  constructor(private readonly store: IntegrityStore, private readonly root: string, private readonly human: string, private readonly clock = Date.now) {
    if (!(store instanceof IntegrityStore) || store.context !== fingerprint(root) || fingerprint(root) === fingerprint(human)) throw new Error('Ancla EDEN o autoridad humana inválida');
  }
  private load(value: Signed<Registry>): Registry { return assertRegistry(value, this.root, this.human); }
  async view() {
    const row = await this.store.read<Signed<Registry>>(REGISTRY_ID);
    if (!row) return { organizations: [] as OrganizationRecord[], events: [] as OrganizationEvent[], catalogHash: digest(MANDATES), plans: EDEN_PLANS };
    const registry = this.load(row.state);
    return { organizations: registry.organizations.map(item => structuredClone(item.payload)).sort((a, b) => b.createdAt - a.createdAt), events: registry.events.map(item => structuredClone(item.payload)), catalogHash: digest(MANDATES), plans: EDEN_PLANS };
  }
  private async append(kind: OrganizationEventKind, organizationId: string, expectedRevision: number, humanSign: Signer, rootSign: Signer, change: (record: OrganizationRecord, now: number) => OrganizationRecord, missionId: string | null = null) {
    if (!idPattern.test(organizationId) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1) throw new TypeError('Identificador o revisión inválidos');
    return this.store.transact<Signed<Registry>, OrganizationRecord>(REGISTRY_ID, row => {
      if (!row) throw new Error('Organización no encontrada'); const registry = this.load(row.state); if (registry.events.length >= MAX_EVENTS) throw new Error('Límite de auditoría EDEN alcanzado');
      const index = registry.organizations.findIndex(item => item.payload.id === organizationId); if (index < 0) throw new Error('Organización no encontrada');
      const current = registry.organizations[index]!.payload; if (current.revision !== expectedRevision) throw new Error('Conflicto de revisión: actualizar antes de continuar');
      const now = this.clock(); const next = change(structuredClone(current), now); next.revision = current.revision + 1; next.updatedAt = now; assertRecord(next);
      const previous = [...registry.events].reverse().find(item => item.payload.organizationId === organizationId); const signedRecord = humanSign(next);
      const eventPayload = makeEventPayload(kind, next, previous ? digest(previous) : null, missionId, now); eventPayload.recordHash = digest(signedRecord); const signedEvent = humanSign(eventPayload);
      const organizations = [...registry.organizations]; organizations[index] = signedRecord;
      const signedRegistry = rootSign({ schema: 1 as const, organizations, events: [...registry.events, signedEvent] });
      this.load(signedRegistry); return { state: signedRegistry, result: structuredClone(next) };
    });
  }
  async create(input: Record<string, unknown>, humanSign: Signer, rootSign: Signer): Promise<OrganizationRecord> {
    const name = text(input['name'], 120, 'name', true); const sector = text(input['sector'] ?? '', 120, 'sector'); const brief = text(input['brief'], 2000, 'brief', true);
    if (brief.trim().length < 20) throw new TypeError('La descripción debe contener al menos 20 caracteres');
    const plan = edenPlan(String(input['plan'] ?? 'professional')); if (!plan) throw new TypeError('Plan EDEN desconocido');
    const monthlyBudget = input['monthlyBudget'] ?? 0; if (typeof monthlyBudget !== 'number' || !Number.isFinite(monthlyBudget) || monthlyBudget < 0 || monthlyBudget > plan.limits.declaredBudgetUsd) throw new TypeError('Presupuesto superior al límite declarado del plan');
    const summary = text(input['summary'] ?? brief.slice(0, 1200), 1200, 'summary');
    const tools = list(input['tools'], 12, 60, 'tools'), resources = list(input['resources'], 10, 200, 'resources'), commercialGoals = list(input['commercialGoals'], 6, 240, 'commercialGoals'), successMetrics = list(input['successMetrics'], 6, 240, 'successMetrics'), risks = list(input['risks'], 6, 240, 'risks');
    return this.store.transact<Signed<Registry>, OrganizationRecord>(REGISTRY_ID, row => {
      const registry = row ? this.load(row.state) : { schema: 1 as const, organizations: [], events: [] };
      if (registry.organizations.length >= MAX_ORGANIZATIONS || registry.events.length >= MAX_EVENTS) throw new Error('Límite de organizaciones o auditoría EDEN alcanzado');
      if (registry.organizations.length >= plan.limits.organizations) throw new Error('El plan ' + plan.name + ' permite ' + plan.limits.organizations + ' organizaciones en este espacio local');
      if (registry.organizations.some(item => item.payload.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))) throw new Error('Ya existe una organización con ese nombre');
      const now = this.clock(); const record: OrganizationRecord = { schema: 1, id: 'ORG-' + randomUUID().toUpperCase(), revision: 1, name, sector, summary, brief, status: 'draft', plan: plan.code, planLimits: { ...plan.limits }, monthlyBudget, currency: 'USD', departments: defaultDepartments(plan.code), mandates: defaultMandates(plan.code), tools, resources, commercialGoals, successMetrics, risks, proposalSource: 'local-deterministic-template', baseMandatumCatalogHash: digest(MANDATES), createdAt: now, updatedAt: now, approvedAt: null, missions: [] };
      assertRecord(record); const signedRecord = humanSign(record); const eventPayload = makeEventPayload('created', record, null, null, now); eventPayload.recordHash = digest(signedRecord); const signedEvent = humanSign(eventPayload);
      const signedRegistry = rootSign({ schema: 1 as const, organizations: [...registry.organizations, signedRecord], events: [...registry.events, signedEvent] }); this.load(signedRegistry);
      return { state: signedRegistry, result: structuredClone(record) };
    });
  }
  approve(id: string, revision: number, humanSign: Signer, rootSign: Signer) { return this.append('approved', id, revision, humanSign, rootSign, (record, now) => { if (record.status !== 'draft') throw new Error('Solo se aprueban borradores'); record.status = 'active'; record.approvedAt = now; return record; }); }
  pause(id: string, revision: number, humanSign: Signer, rootSign: Signer) { return this.append('paused', id, revision, humanSign, rootSign, record => { if (record.status !== 'active') throw new Error('Solo se pausan organizaciones activas'); record.status = 'paused'; return record; }); }
  resume(id: string, revision: number, humanSign: Signer, rootSign: Signer) { return this.append('resumed', id, revision, humanSign, rootSign, record => { if (record.status !== 'paused') throw new Error('Solo se reactivan organizaciones pausadas'); record.status = 'active'; return record; }); }
  proposeMission(id: string, revision: number, input: Record<string, unknown>, humanSign: Signer, rootSign: Signer) {
    const title = text(input['title'], 160, 'title', true); const objective = text(input['objective'] ?? '', 1200, 'objective'); const area = text(input['area'] ?? 'general', 32, 'area'); if (!areas.has(area)) throw new TypeError('Área comercial desconocida');
    const guardianId = text(input['guardianId'], 12, 'guardianId', true); if (!agentIds.has(guardianId)) throw new TypeError('Guardián no canónico');
    const priority = input['priority'] ?? 'media'; if (!['alta', 'media', 'baja'].includes(String(priority))) throw new TypeError('Prioridad inválida');
    const successCriteria = text(input['successCriteria'] ?? '', 600, 'successCriteria'); const budgetTokens = input['budgetTokens'] ?? 0; if (typeof budgetTokens !== 'number' || !Number.isSafeInteger(budgetTokens) || budgetTokens < 0 || budgetTokens > 100_000_000) throw new TypeError('Presupuesto de misión inválido');
    const missionId = 'EDEN-MISSION-' + randomUUID().toUpperCase();
    return this.append('mission-proposed', id, revision, humanSign, rootSign, (record, now) => {
      if (record.status !== 'active') throw new Error('Organization must be active'); if (!record.mandates.some(m => m.guardianId === guardianId)) throw new Error('Guardian is not included in this plan'); if (record.missions.length >= MAX_MISSIONS_PER_ORGANIZATION) throw new Error('Límite de misiones de organización alcanzado');
      const used = record.missions.filter(m => m.createdAt >= monthStart(now)).length; if (used >= record.planLimits.missionsPerMonth) throw new Error('El plan ' + record.plan + ' permite ' + record.planLimits.missionsPerMonth + ' propuestas por mes');
      record.missions.push({ id: missionId, title, objective, area, guardianId, priority: priority as 'alta' | 'media' | 'baja', successCriteria, budgetTokens, status: 'proposed', executionMode: 'manual', grantStatus: 'not-issued', grantId: null, reservedTokens: 0, approvedAt: null, engineStatus: 'not-prepared', engineExecutionId: null, engineSpecHash: null, engineQueueId: null, createdAt: now }); return record;
    }, missionId);
  }
  approveMission(id: string, revision: number, missionId: string, humanSign: Signer, rootSign: Signer) {
    if (!missionIdPattern.test(missionId)) throw new TypeError('Identificador de misión inválido');
    return this.append('mission-approved', id, revision, humanSign, rootSign, (record, now) => {
      if (record.status !== 'active') throw new Error('La organización debe estar activa'); const mission = record.missions.find(item => item.id === missionId); if (!mission || mission.status !== 'proposed') throw new Error('Solo se aprueban propuestas pendientes');
      mission.status = 'approved-for-engine-review'; mission.approvedAt = now; return record;
    }, missionId);
  }
  bindEngineExecution(id: string, revision: number, missionId: string, executionId: string, specHash: string, queueId: string, humanSign: Signer, rootSign: Signer) {
    if (!missionIdPattern.test(missionId) || !/^CHX008-EDEN-[A-F0-9]{32}$/.test(executionId) || !hashPattern.test(specHash) || !/^console-operation-[a-f0-9-]{36}$/.test(queueId)) throw new TypeError('Vínculo de ejecución EDEN inválido');
    return this.append('mission-engine-prepared', id, revision, humanSign, rootSign, record => {
      if (record.status !== 'active') throw new Error('La organización debe estar activa');
      const mission = record.missions.find(item => item.id === missionId);
      if (!mission || mission.status !== 'approved-for-engine-review' || mission.engineStatus !== 'not-prepared' || mission.engineExecutionId !== null || mission.engineSpecHash !== null || mission.engineQueueId !== null) throw new Error('La misión no está disponible para revisión técnica');
      mission.engineStatus = 'prepared'; mission.engineExecutionId = executionId; mission.engineSpecHash = specHash; mission.engineQueueId = queueId; return record;
    }, missionId);
  }
}
