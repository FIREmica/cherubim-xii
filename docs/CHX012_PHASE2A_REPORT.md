# CHX-012 Fase 2A — informe de observabilidad de solo lectura

## Base y alcance

- Repositorio: `FIREmica/cherubim-xii`.
- Base `origin/main`: `b6c3888544e1fba718d9380a3c240f6ce368de29`.
- La base contiene el merge de PR #17 (`21dbc30`) y PR #18 (`b6c3888`).
- Rama: `feat/chx-012-phase2a-readonly-adapters`.
- Adaptador deliberadamente limitado a un `SQLiteStore` ya abierto. No abre
  archivos, inicializa bases, inicia servicios o agentes, consulta proveedores ni
  escribe datos. Los resultados siempre tienen `status: unknown` hasta contar con
  una ruta que autentique e interprete la fuente.

## Mapa de dependencias y efectos observados

| Fuente/ruta | Dependencias | Efectos de lectura | Decisión |
|---|---|---|---|
| `projectSnapshot()` | Hechos acotados en memoria; `digest()` | Copias, ordena y proyecta en memoria | Reutilizado; conserva `trustBoundary: structural-only`. |
| `SQLiteStore.read()` | Instancia SQLite ya inicializada; `SELECT revision,body` | Lectura SQL y cola serial interna en memoria | Única ruta integrada. Solo la instancia exacta de la clase inspeccionada; se calcula hash estructural y se marca integridad `unknown`. |
| Constructor de `SQLiteStore` | Ruta de base SQLite | Crea directorio, abre base y aplica `journal_mode=WAL`, crea tabla y fija `user_version` | No se llama desde el adaptador. |
| `IntegrityStore.read/inspect/reference/reconcile()` | Store base, referencias JSON y `recover()` | Recuperación puede escribir referencias mediante archivo temporal y rename | Prohibido; el adaptador rechaza el wrapper antes de leer. `checkSnapshotRows()` también reconcilia. |
| `OperationQueue.snapshot()` | `DocumentStore.read()`, `verifyQueue()` | La verificación es lectura, pero el store operativo de consola es `IntegrityStore` | Excluido; no se invoca desde el adaptador. |
| `Mandatum.view()/authorityView()` | `IntegrityStore.read()` y replay | La ruta de almacenamiento puede recuperar; replay de autoridad usa reloj | Excluido. |
| MANDATUM operativo `view()` | `IntegrityStore.read()` para EDEN, inspección, cola y guards | Lecturas pasan por recuperación; valida estado y guardas | Excluido. No se llama `reconcileEden`, `refreshEden` ni `prepareEden`. |
| Auditoría `LocalAudit.record()` | Filesystem | Crea directorio y agrega evento JSONL | Solo escritura; no se integra ni se emite auditoría durante observación. |

La observación integrada solo entrega metadatos de una fila SQLite ya abierta:
revisión y hash canónico del estado. No interpreta eventos, mandatos, colas,
leases o contabilidad. Para una fila ausente, un store no admitido o un error de
lectura devuelve `unknown` sin proyección. Así no presenta una colección ausente
como un sistema sano vacío.

## Evidencia y límites

Pruebas reproducibles ejecutadas:

```text
npm run build
node --test dist/tests/observability-projection.test.js dist/tests/observability-operation-adapter.test.js
npm run verify
git diff --check
```

- Compilación TypeScript: correcta.
- Pruebas focalizadas: 13/13 pasan (3 nuevas y 10 del proyector).
- Suite completa: 289 pruebas; 279 pasan, 0 fallan, 10 omitidas.
- Las 10 omitidas corresponden a pruebas PostgreSQL aisladas; no se inició ni
  conectó un servicio PostgreSQL.
- No se instalaron dependencias ni se modificaron manifiestos; `npm audit` no se
  ejecutó porque no hubo cambios de dependencias.
- La prueba adversarial guarda una fila con marcador de transacción pendiente y
  eventos contradictorios: la proyección permanece `unknown`/incomplete, sin
  interpretación semántica. Otra prueba pasa un `IntegrityStore` cuya lectura
  espía lanza si se invoca: el adaptador lo rechaza antes de esa llamada, evitando
  su posible recuperación automática.
- Para una consulta al store SQLite directo, las pruebas comparan SHA-256 de los
  bytes de la base, revisión y hash del estado antes y después, y verifican que el
  espía de `transact()` permanece en cero. La fila, el hash de archivo y la revisión
  se mantienen idénticos.
- La observación del archivo SQLite de prueba demuestra el camino de lectura
  elegido; no demuestra integridad criptográfica, seguridad contra escritores
  externos ni concurrencia con procesos ajenos. Por eso la integridad sigue
  `unknown` y el límite de confianza `structural-only`.
- No hay integración del almacén de consola envuelto, archivos de referencias,
  PostgreSQL, MANDATUM, auditoría, workers, modelos o servicios reales.

## Archivos

- `src/observability/operation-adapter.ts`: adaptador fail-closed de lectura acotada.
- `tests/observability-operation-adapter.test.ts`: pruebas de no mutación y rechazos.
- `docs/CHX012_PHASE2A_REPORT.md`: este informe.

No se modificaron mandatos, identidades, claves, permisos, grants, leases, fencing,
EDEN-0001, configuraciones de despliegue o dependencias.
