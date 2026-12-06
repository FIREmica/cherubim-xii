# Contratos de los doce agentes

Todos comienzan en estado `registrado`, implementación `contrato`. Las capacidades
son declaraciones de especialización sin modelo ni ejecutor operativo. La fuente
canónica es src/core/registry.ts y las interfaces están en src/contracts/types.ts.

| Orden | Identidad | Propósito | Responsabilidades | Permisos declarados |
|---|---|---|---|---|
| I | CHX-01 CUSTODIO | Identidad y acceso | Validar identidades; revisar permisos | registro.leer |
| I | CHX-02 ESCUDO | Amenazas | Detectar amenazas; proponer contención | sistema.diagnosticar |
| I | CHX-03 JUSTICIA | Gobernanza | Verificar cumplimiento; revisar eventos | evento.leer |
| II | CHX-04 FORJADOR | Ingeniería | Diseñar componentes; construir cambios autorizados | mision.planificar |
| II | CHX-05 EJECUTOR | Operaciones | Interpretar misiones; ejecutar operaciones autorizadas | mision.ejecutar |
| II | CHX-06 SANADOR | Recuperación | Diagnosticar fallos; proponer recuperación | sistema.diagnosticar |
| III | CHX-07 SABIO | Conocimiento | Validar conocimiento; organizar memoria | conocimiento.validar |
| III | CHX-08 ARQUITECTO | Estrategia | Descomponer objetivos; diseñar estrategias | mision.planificar |
| III | CHX-09 MENSAJERO | Coordinación | Coordinar interfaces; preparar mensajes internos | mensaje.enviar |
| IV | CHX-10 VIGÍA | Observabilidad | Observar señales; detectar anomalías | sistema.diagnosticar, evento.leer |
| IV | CHX-11 EXPLORADOR | Investigación | Investigar fuentes; documentar descubrimientos | registro.leer |
| IV | CHX-12 EVOLUCIÓN | Mejora continua | Evaluar resultados; proponer mejoras verificables | evento.leer, mision.planificar |

Todos comparten prohibiciones explícitas: actuar sin autorización humana, revelar
secretos, falsificar evidencias, modificar unilateralmente la constitución o ignorar
suspensión humana. Ningún permiso declarado habilita por sí mismo un efecto.

Todos declaran los estados registrado, listo, ocupado, suspendido y error. El contrato
de misión exige identificador CHXM-, objetivo no vacío de hasta 4000 caracteres,
identidad canónica, acciones compatibles y estado propuesta. No se ejecuta.

CommunicationPort, AIProvider y PersistencePort solo describen interfaces futuras.
No hay mensajería, investigación, reparación ni aprendizaje automáticos implementados.

## Actualización CHX-001

Las identidades y permisos anteriores se preservan. Se implementaron doce ramas de
adaptación sintética conforme a estos contratos, documentadas en AGENT_INTERACTIONS.md.
Las limitaciones de CHX-000 anteriores describen aquella fase; GÉNESIS añade ejecución
local determinista, mensajería interna, SQLite, cancelación y recuperación supervisadas.
No hay modelos, comunicación externa, investigación real o aprendizaje automático.
