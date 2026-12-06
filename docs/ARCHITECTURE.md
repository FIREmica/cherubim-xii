# Arquitectura de fundación

Descripción histórica CHX-000. Para la ampliación local autorizada CHX-001 consultar
GENESIS_ARCHITECTURE.md: SQLite transaccional, concesiones firmadas y recuperación.
CHX-002 separa persistencia mediante DocumentStore y añade custodia y checkpoints;
ver PERSISTENCE_ARCHITECTURE.md, KEY_MANAGEMENT.md y AUDIT_INTEGRITY.md.

El núcleo es infraestructura independiente. No tiene identidad CHX ni se agrega al
registro. Sus módulos no dependen de Codex ni de un SDK de modelos.

Flujo local: CLI → Kernel → registro/contratos/políticas → AuditSink → JSONL.
Comunicación, proveedor IA y persistencia son puertos TypeScript sin adaptadores reales.

`Kernel` valida identidad contra el registro cerrado. Los estados son registrado,
listo, ocupado, suspendido y error. Las transiciones permitidas son:

| Origen | Destinos |
|---|---|
| registrado | listo, suspendido |
| listo | ocupado, suspendido, error |
| ocupado | listo, suspendido, error |
| suspendido | registrado |
| error | registrado, suspendido |

La suspensión global bloquea toda transición, toda autorización y nuevas misiones.
Tiene prioridad sobre las transiciones individuales y se mantiene aunque falle el
disco. El núcleo es efímero: reiniciarlo elimina sus estados. No hay ejecutor ni
efectos que sobrevivan al proceso. Una suspensión durable es trabajo futuro.

Las misiones solo pueden crearse como propuestas; se validan sus campos, identidad y
acciones compatibles. No se guardan ni ejecutan, no conceden permisos y no se garantiza
unicidad de misión entre llamadas. No se implementa todavía un ciclo de ejecución.

## Preparación PostgreSQL

`PersistencePort` describe guardar y consultar propuestas. El diseño futuro considera
tablas agents, missions, events y human_grants, con claves únicas y transacciones.
No se incluyen migraciones ejecutables, cliente PostgreSQL ni conexión. La versión del
servidor se decidirá al autorizar esa fase. `.env.example` contiene solo nombres y
comentarios. No se consulta ninguna base existente.
