import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

export type AuditKind = 'politica' | 'transicion' | 'mision' | 'suspension' | 'diagnostico';
export interface AuditEvent {
  readonly id: string;
  readonly timestamp: string;
  readonly kind: AuditKind;
  readonly actor: string;
  readonly outcome: 'permitido' | 'denegado' | 'registrado';
  readonly reason: string;
}
export interface AuditSink { record(event: Omit<AuditEvent, 'id' | 'timestamp'>): void; }
export class LocalAudit implements AuditSink {
  constructor(private readonly path: string) {}
  record(event: Omit<AuditEvent, 'id' | 'timestamp'>): void {
    mkdirSync(dirname(this.path), { recursive: true });
    const entry: AuditEvent = { ...event, id: randomUUID(), timestamp: new Date().toISOString() };
    appendFileSync(this.path, JSON.stringify(entry) + '\n', { encoding: 'utf8', mode: 0o600 });
  }
}
