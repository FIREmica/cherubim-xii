// Verificador independiente: no importa el coordinador, SQL, vault o proveedores.
import { canonical, digest, fingerprint, verifySigned, type Signed } from '../genesis/model.js';
import { executeSynthetic } from '../genesis/synthetic.js';
import type { Certificate, Ledger, SignedCheckpoint } from './types.js';

export function projection(ledger: Ledger): string { const { events: _events, revision: _revision, ...state } = ledger; return digest(state); }
export function validateCertificate(cert: Signed<Certificate>, root: string): void {
  verifySigned(cert, root); const c = cert.payload;
  if (c.kind !== 'human-key' || c.role !== 'human-supervisor' || c.id !== fingerprint(c.publicKey) || !Number.isSafeInteger(c.epoch) || c.epoch < 1 || !Number.isSafeInteger(c.notBefore) || !Number.isSafeInteger(c.notAfter) || c.notAfter <= c.notBefore || !Number.isSafeInteger(c.globalUnits) || c.globalUnits < 1) throw new Error('Certificado humano inválido');
}
export function validateRenewal(previous:Certificate,next:Signed<Certificate>,root:string):void{
 validateCertificate(next,root);const c=next.payload;
 if(c.id!==previous.id||c.publicKey!==previous.publicKey||c.role!==previous.role||c.globalUnits!==previous.globalUnits||c.epoch!==previous.epoch+1||c.notBefore>Date.now()||c.notAfter<=previous.notAfter||c.notAfter>Date.now()+86400000)throw new Error('Renovación amplía alcance o vigencia fuera de límite');
}
export function verifyLedger(ledger: Ledger, trustedRoot: string): boolean {
  try {
    if (ledger.schema !== 2 || ledger.root !== fingerprint(trustedRoot) || ledger.revision !== ledger.events.length || !ledger.certificates.length || new Set(ledger.nonces).size !== ledger.nonces.length) return false;
    ledger.certificates.forEach((cert, i) => { validateCertificate(cert, trustedRoot); if (cert.payload.epoch !== i + 1) throw new Error('Época inválida'); });
    let previous = 'ROOT'; let seq = 0;
    for (const { hash, ...body } of ledger.events) { if (body.seq !== ++seq || body.previous !== previous || hash !== digest(body)) return false; previous = hash; }
    if (ledger.events.at(-1)?.stateHash !== projection(ledger)) return false;
    let total = 0;
    for (const [id, mission] of Object.entries(ledger.missions)) {
      if (id !== mission.plan.id || new Set(mission.outputs.map(o => o.taskId)).size !== mission.outputs.length) return false;
      if (mission.grant) {
        const g = mission.grant.payload; const cert = ledger.certificates.find(c => c.payload.id === g.keyId&&c.payload.epoch===g.epoch)?.payload;
        if (!cert || g.epoch !== cert.epoch || g.kind !== 'mission-grant' || g.missionId !== id || g.planHash !== digest(mission.plan) || g.issuedAt < cert.notBefore || g.expiresAt > cert.notAfter || g.expiresAt <= g.issuedAt) return false;
        verifySigned(mission.grant, cert.publicKey);
      } else if (mission.outputs.length || mission.status !== 'creada') return false;
      for (let i = 0; i < mission.outputs.length; i++) {
        const output = mission.outputs[i]!; const task = mission.plan.tasks[i];
        if (!task || output.taskId !== task.id || output.agentId !== task.agentId || output.digest !== digest(output.result)) return false;
        const dependencies = task.dependencies.map(id => mission.outputs.slice(0, i).find(o => o.taskId === id)!);
        if (dependencies.some(d => !d) || canonical(executeSynthetic(task, dependencies)) !== canonical(output.result)) return false;
        if (ledger.events.filter(e => e.missionId === id && e.kind === 'task.completed' && e.actor === task.agentId && e.detail === output.digest).length !== 1) return false;
      }
      if (mission.status === 'completada' && mission.outputs.length !== mission.plan.tasks.length) return false;
      if (mission.metrics.modelTokens !== 0 || mission.metrics.tokensSaved !== null || mission.metrics.units < 0) return false;
      total += mission.metrics.units;
    }
    return total === ledger.globalUnits;
  } catch { return false; }
}
export function verifyCheckpoint(checkpoint: SignedCheckpoint, trustedRoot: string, minimumRevision = 1): boolean {
  try {
    verifySigned(checkpoint, trustedRoot);
    return checkpoint.payload.schema === 'CHX-CUSTODY-1' && checkpoint.payload.revision === checkpoint.payload.ledger.revision && checkpoint.payload.revision >= minimumRevision && verifyLedger(checkpoint.payload.ledger, trustedRoot);
  } catch { return false; }
}
