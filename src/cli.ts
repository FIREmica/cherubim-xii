import { resolve } from 'node:path';
import { LocalAudit } from './adapters/audit.js';
import { Kernel } from './core/kernel.js';
import { AGENTS } from './core/registry.js';

try {
  const command = process.argv[2];
  if (command !== 'agentes' && command !== 'diagnostico') throw new Error('Uso: npm run agentes | npm run diagnostico');
  const kernel = new Kernel(new LocalAudit(resolve('var/events.jsonl')));
  if (command === 'diagnostico') console.log(JSON.stringify(kernel.diagnose(), null, 2));
  else console.table(AGENTS.map(a => ({ id: a.id, nombre: a.name, orden: a.order, estado: kernel.state(a.id), implementacion: a.implementation })));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Error inesperado');
  process.exitCode = 1;
}
