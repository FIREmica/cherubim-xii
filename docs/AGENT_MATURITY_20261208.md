# Madurez observada de los doce agentes — 08/12/2026

Base revisada: `29edc21b47a598dbd86da693f6c19e58c999716c`, PR #12 borrador.
Identidades/contratos: `src/core/registry.ts`, `docs/AGENT_CONTRACTS.md`.
Todos conservan implementation=contrato en el registro canónico. Los módulos del
host implementan funciones asociadas; no son doce inteligencias independientes.
No se modifican identidades, permisos ni Constitución para cambiar esa etiqueta.

La verificación previa180/180 motor y9/9 navegador cubre controles/escenarios, no
garantiza razonamiento general, comprensión semántica o todas las capacidades
declaradas. Solo MENSAJERO originó las cinco generaciones locales supervisadas;
las seis funciones coordinadas no implican seis modelos ni seis procesos de IA.

## Función implementada, verificada y herramientas disponibles

Catálogo real: diez herramientas locales en `src/collective/tools.ts`. Son puertos
cerrados por identidad, ruta, tamaño y plan firmado, no permisos universales.
«Sin herramienta directa» no significa que el host no tenga una función asociada.

| Identidad / propósito declarado | Implementación concreta | Verificación y alcance | Herramientas del catálogo |
| --- | --- | --- | --- |
| CHX-01 CUSTODIO / identidad y acceso | Rama sintética; identidad, grants y revocación en núcleo/Custody | Registro12, firmas, replay/rotación/revocación; control del host, no juicio autónomo de CUSTODIO | Sin herramienta directa |
| CHX-02 ESCUDO / amenazas | Rama sintética y diagnóstico acotado de recursos | Contratos y denegaciones; no detector general de amenazas | diagnose-resources |
| CHX-03 JUSTICIA / gobernanza | Veto, validación estructural/citas, diagnóstico y límites de propuestas | Rechazo JSON/campos/citas/replay, permisos y cancelación; no veracidad semántica | analyze-documents, generate-report, validate-results |
| CHX-04 FORJADOR / ingeniería | Adaptador sintético, inspección de fuente y propuesta fija de mejora aislada | Compilación de parche acotado y pruebas; no ingeniero general para cualquier repositorio | read-authorized-file, analyze-source, process-data, propose-improvement |
| CHX-05 EJECUTOR / operaciones | Cola, workers, leases/fences y tareas deterministas autorizadas | Claim único, caducidad, resultado idempotente y recuperación; no shell libre | Sin herramienta directa; orquesta tareas del plan |
| CHX-06 SANADOR / recuperación | Clasifica fallos y propone remedios tipados; aborto y recuperación conservadores | Diagnóstico real0005 y pruebas de corrupción/cancelación; no aplica reparación | diagnose-resources |
| CHX-07 SABIO / memoria | Selección de fuentes congeladas, normalización/ACL y consulta | Firmas/hash/versiones/cuarentena; no valida automáticamente la verdad del texto | read-authorized-file, search-local-information, analyze-documents, generate-report, query-memory |
| CHX-08 ARQUITECTO / estrategia | Cuatro campos, planificación y objetivos reconocidos por reglas cerradas | Derivación determinista y rechazo de objetivos fuera de alcance; no planificación general demostrada | Sin herramienta directa |
| CHX-09 MENSAJERO / coordinación | Prompt congelado, adaptador Qwen local y mensajes internos tipados | Cinco recibos reales; respuestas0001–0003 insuficientes,0004–0005 rechazadas | Sin herramienta directa del catálogo; proveedor bajo concesión específica |
| CHX-10 VIGÍA / observabilidad | Recursos, métricas acotadas y señales de workers | Heartbeats/fences y auditoría; no monitor continuo ni detección universal | diagnose-resources, process-data |
| CHX-11 EXPLORADOR / investigación | Búsqueda/lectura local en listas cerradas y descubrimiento sintético | Procedencia y denegación de rutas; no investigación web o análisis libre de terceros | read-authorized-file, search-local-information, analyze-documents, analyze-source, query-memory |
| CHX-12 EVOLUCIÓN / mejora | Comparaciones, candidato/evaluación y registro episódico propuesto | Antes/después determinista, rechazo de regresiones y firmas; episodio operativo0005 aún pendiente | analyze-source, process-data, generate-report, validate-results, propose-improvement |

Pruebas/evidencias: `tests/genesis*.test.ts`, `tests/custody*.test.ts`,
`tests/collective.test.ts`, `tests/operation.test.ts`, `tests/memory.test.ts`,
`tests/council*.test.ts`, `tests/evolution.test.ts`, `tests/colloquium*.test.ts` y
las observaciones firmadas/ancladas. Son rutas de evidencia existentes, no suites
repetidas en esta revisión documental. `analyze-source` cuenta elementos y detecta
una deficiencia concreta de stderr: no constituye comprensión general de arquitectura.

## Memoria, coordinación, diagnóstico, aprendizaje y actuación

Memory ofrece concesiones por identidad/episodio, lectores explícitos y admisión
humana. La disponibilidad de ese mecanismo no prueba que cada agente tenga
conocimiento real almacenado. No hay entrenamiento de pesos ni autoaprendizaje.

| Identidad | Memoria aplicable | Coordinación actual | Diagnóstico | Aprendizaje | Actuación supervisada y límite |
| --- | --- | --- | --- | --- | --- |
| 01 CUSTODIO | ACL posible; no memoria autónoma demostrada | Sintética/Consejo12 | Verificaciones de identidad en host | No aprendizaje propio demostrado | Control de concesiones del host; no acciones propias generales |
| 02 ESCUDO | ACL posible | Sintética/Consejo12, fuera de seis funciones conversacionales | Recursos y denegaciones | No demostrado | Lecturas acotadas si el plan las concede; sin contención automática |
| 03 JUSTICIA | Lector permitido del episodio0005, aún inexistente | Una de las seis funciones; veto/validación | Estructural y gobernanza, no semántica | Solo evidencia/revisión humana | Rechaza; nunca concede autoridad en lugar del supervisor |
| 04 FORJADOR | ACL/experimentos acotados | Sintética/Consejo12; fuera del prompt experimental de seis | Una regla de fuente y validación de candidato | Histórico de alias/candidatos | Propuesta aislada; sin aplicar código o abrir PR por sí mismo |
| 05 EJECUTOR | Contexto autorizado del plan | Workers/tareas y dependencias | Lease/fence/resultado | Sin aprendizaje automático | Ejecuta tareas tipadas; suspensión y presupuesto vigentes |
| 06 SANADOR | Lector permitido del episodio pendiente | Una de las seis funciones | Códigos y remedios; no causa semántica garantizada | Propuestas revisables | Solo propone, sin reintentar ni autorreparar |
| 07 SABIO | Fuente/ACL/caché y cuarentena implementadas | Una de las seis funciones | Procedencia y consistencia | Admisión exclusivamente humana | Selecciona datos; no convierte salida de modelo en hecho |
| 08 ARQUITECTO | Usa fuentes/contexto permitido | Una de las seis funciones | Requisitos y límites de plan | No optimización estratégica aprendida demostrada | Plan fijo de cuatro secciones, no ejecución |
| 09 MENSAJERO | Contexto congelado; no memoria de pesos nueva | Una generación coordinada; mensajes internos | Recibos y formato mediante host | Sus respuestas no se auto-admiten | Una llamada por concesión; calidad real todavía insuficiente |
| 10 VIGÍA | Registros tipados, no memoria autónoma | Sintética/Consejo12, fuera de seis | Señales de recursos/worker | No detección adaptativa demostrada | Observación bajo plan, sin watcher/scheduler |
| 11 EXPLORADOR | Consulta colectiva autorizada | Sintética/Consejo12, fuera de seis | Fuentes/hash/rutas | Sin investigación autónoma validada | Lectura/búsqueda local cerrada, no red o terceros |
| 12 EVOLUCIÓN | Episodio CHX-12 con lectores06/03, pendiente de firma operativa | Una de las seis funciones | Evalúa resultados y regresiones | Mecanismo implementado; registro real pendiente, ninguna verdad nueva admitida | Propone evaluación futura; no cambia políticas o pesos |

Todos pueden originar una iniciativa tipada en el Consejo bajo reglas canónicas;
eso no les concede herramientas adicionales ni inteligencia general. No se ha
demostrado superioridad colectiva: las respuestas de cinco pilotos no bastan para
atribuir mejora estadística, generalización o autonomía.

## Incorporación progresiva de los seis restantes al flujo conversacional

Son propuestas, no cambios al experimento0006 ni órdenes de implementación.
No hacer participar a todos si no añaden utilidad; empezar con reglas deterministas,
manteniendo el número de generaciones en una y comparando con referencia.

| Orden propuesto | Función adicional útil | Métrica de aceptación propuesta | Frontera |
| --- | --- | --- | --- |
| 1 CUSTODIO | Resumir estado de concesión/fuente/ACL antes de firmar | Replay/identidad incorrecta rechazados; cero falsos permisos | Reutilizar controles; no crear autoridad nueva |
| 2 VIGÍA | Recibo de tiempo, memoria y progreso por fase | Ninguna pérdida de reserva; latencia/RSS medidos sin texto sensible | No servicios permanentes ni alterar inferencia0006 |
| 3 ESCUDO | Revisar datos no confiables y riesgo de exfiltración | Cero ejecuciones/envíos en adversarios; falsos positivos medidos | Alertar/denegar según política humana, no autoampliar |
| 4 EXPLORADOR | Comprobar referencias locales y suficiencia de fuentes | Citas sustentadas por contenido revisado, no solo ID válido | Ampliar fuentes solo con otro plan/orden |
| 5 FORJADOR | Convertir diagnóstico reproducido en candidato aislado | Oracle/pruebas antes-después y rollback, sin regresiones | Nueva autorización de archivos/parche, no autoaplicar |
| 6 EJECUTOR | Ejecutar únicamente el candidato/plan aprobado en aislamiento | Una ejecución por concesión, fence y recibo verificables | Sin shell o PR remotos por inferencia de esta propuesta |

Prioridades sujetas a resultados del piloto y coste medido; no se inventan porcentajes
de madurez, ahorro o mejora ni se añaden llamadas para simular cooperación.
