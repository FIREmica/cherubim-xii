# CHX-012 — OBSERVABILIDAD Y GOBIERNO OPERATIVO
## Propuesta de investigación y diseño (v0.1)

**Estado:** PROPUESTA DOCUMENTAL — no implementada, no autorizada para operación.  
**Fecha de investigación:** 2026-12-11.  
**Rama:** `research/chx-012-observability-governance`.  
**Base verificada:** `main` en `0b38acea5cfabcf5d0bd3aafe222260a7e1a4122` (fusión de PR #15 / CHX-011).  
**Referencia externa:** [microsoft/AIAgentsforITOps](https://github.com/microsoft/AIAgentsforITOps), MIT.

---

## 1. Propósito

Diseñar una capa local, transversal y de solo lectura para que el supervisor pueda responder, con evidencia:

- Qué misión se propuso, cuál fue autorizada y cuál llegó a ejecutarse.
- Qué agente intervino, bajo qué versión de mandato, concesión y límites.
- Qué decisiones se aceptaron, rechazaron, suspendieron o quedaron en abstención.
- Qué dependencias, tiempos, errores, cancelaciones, leases y fences intervinieron.
- Qué recursos y consumo fueron efectivamente medidos, y qué valores siguen siendo desconocidos.
- Si el estado observado concuerda con los eventos, hashes, firmas y referencias existentes.

CHX-012 **no crea un agente adicional** ni cambia la identidad CHX-12 EVOLUCIÓN. Es un hito del proyecto para diseñar visibilidad y controles de gobierno comunes a las doce identidades canónicas.

La finalidad es observar y explicar, no aumentar el volumen de actividad. Una abstención justificada sigue siendo un resultado válido.

## 2. Hallazgos del estudio de Microsoft

El repositorio [AI Agents for IT/Ops](https://github.com/microsoft/AIAgentsforITOps) es un workshop de Microsoft para administrar agentes sobre Azure; no es un framework autónomo de doce agentes.

El README describe dos caminos:

1. **Custom Agent en AKS:** una aplicación .NET implementa recuperación/RAG con Azure AI Search y llama al modelo de Microsoft Foundry mediante Responses API.
2. **Foundry-hosted agent:** el agente y su Knowledge Base se alojan en Foundry; AKS aloja la interfaz web.

Los dos caminos enseñan identidad administrada y RBAC, red privada, custodia de secretos, monitorización/tracing y gestión de costes. La licencia del repositorio es MIT.

### Ideas aprovechables

| Patrón de Microsoft | Aplicación posible en CHERUBIM |
|---|---|
| Identidad administrada y RBAC | Representar permisos efectivos como intersección verificable de contrato, mandato, misión y concesión humana. |
| Monitoring y tracing | Proyectar los eventos existentes en una vista correlacionada por misión, tarea y agente. |
| Métricas de aplicación/modelo | Distinguir tiempo, CPU, memoria, reservas, tokens realmente recibidos y valores desconocidos. |
| Key Vault / montaje de secretos de solo lectura | Reforzar la separación conceptual entre referencias de configuración y material secreto; mantener el vault y sus claves fuera del alcance de los agentes. |
| Cost Management / budgets | Mostrar límites, reservas, consumo medido y alertas sin convertir presupuesto reservado en gasto real. |
| Infraestructura modular y validación | Usar contratos, configuración tipada y validación previa; no adoptar los scripts de despliegue de Azure. |

### Qué no se debe trasladar

- AKS, Azure AI Search, Foundry, Key Vault, ACR, VNets o Application Insights como dependencias obligatorias.
- Un segundo coordinador, scheduler, ledger, almacén de memoria o sistema de autorización.
- Inferencia remota o consumo de tokens para que exista observabilidad.
- Un despliegue cloud o un coste mensual recurrente.
- Automatismos de reparación, escalado o contención disparados únicamente por una alerta.

El README del workshop presenta estimaciones de coste de Azure para sus ejercicios. No son una cotización vigente ni una justificación para contratar servicios en este proyecto.

### Precauciones al leer el código de muestra

El código de ejemplo no debe copiarse sin revisión de seguridad. Por ejemplo, el módulo de Key Vault contempla purgar un vault previamente eliminado y asignar un rol de administrador; esos actos destructivos o de privilegio amplio no se trasladan a CHERUBIM. El ejemplo de servicio también registra el mensaje recibido en logs y contempla un fallback textual. CHERUBIM debe evitar registrar contenido sensible y no debe disfrazar un fallo de inferencia o de verificación como una respuesta correcta.

Referencias inspeccionadas:
- [README y arquitectura de los dos paths](https://github.com/microsoft/AIAgentsforITOps/blob/main/README.md)
- [Path 1 — arquitectura custom y labs](https://github.com/microsoft/AIAgentsforITOps/blob/main/workshop/path1/README.md)
- [Path 2 — Foundry-hosted agent](https://github.com/microsoft/AIAgentsforITOps/blob/main/workshop/path2/README.md)
- [Módulo de RBAC](https://github.com/microsoft/AIAgentsforITOps/blob/main/infrastructure/path1/modules/rbac.ps1)
- [Módulo de Key Vault](https://github.com/microsoft/AIAgentsforITOps/blob/main/infrastructure/path1/modules/keyvault.ps1)
- [Módulo de monitoring](https://github.com/microsoft/AIAgentsforITOps/blob/main/infrastructure/path1/modules/monitoring.ps1)
- [Servicio RAG custom](https://github.com/microsoft/AIAgentsforITOps/blob/main/src/path1/agent-webapp/Services/AgentService.cs)
- [Servicio Foundry-hosted](https://github.com/microsoft/AIAgentsforITOps/blob/main/src/path2/agent-webapp/Services/FoundryAgentService.cs)
- [Licencia MIT](https://github.com/microsoft/AIAgentsforITOps/blob/main/LICENSE)

---

## 3. Auditoría de capacidades CHERUBIM ya existentes

La propuesta se apoya en el estado de `main` inspeccionado al commit indicado arriba. No confundir capacidad documentada o fixture con operación permanente.

| Área existente | Evidencia del repositorio | Consecuencia para CHX-012 |
|---|---|---|
| Constitución | `CONSTITUTION.md` 1.0.0: autoridad humana, protección de información, no falsificar evidencia, registrar decisiones y suspensión humana efectiva. | La observabilidad debe reforzar esas leyes, no reinterpretarlas ni modificarlas. |
| Identidades y contratos | `src/core/registry.ts`, `docs/AGENT_CONTRACTS.md`: doce identidades canónicas y permisos declarados. | Ninguna métrica o vista puede convertir una capacidad declarada en permiso de ejecución. |
| Mandatos | `src/mandatum`, `docs/MANDATUM_ARCHITECTURE.md`, `docs/MANDATUM_MANDATES.md`: catálogo versionado, hash, estados, comandos firmados y concesión separada. | Reutilizar versiones/hash/decisiones de MANDATUM; no crear un directorio paralelo de permisos. |
| Persistencia | `DocumentStore`, SQLite/PostgreSQL y `IntegrityStore`. | Las proyecciones deben leer desde los almacenes existentes y usar sus límites transaccionales. |
| Integridad | `src/persistence/integrity.ts`, `docs/AUDIT_INTEGRITY.md`: referencias independientes por documento, preparación/confirmación y detección de revisión no anclada. | No duplicar la lógica de integridad. Distinguir checksum local, hash encadenado y firma externa. |
| Auditoría/ledger | Los eventos de ledger documentados llevan secuencia, hash previo y hash de estado/proyección; denegaciones evitan datos secretos. | La nueva capa debe presentar eventos existentes con procedencia, no reemplazarlos. |
| Operación | `src/operation/queue.ts`: políticas, grants, workers, nonces, jobs, estado hash y eventos; leases/fencing y validación. | Medir estados de cola y carreras ya registradas; no introducir otro scheduler. |
| Runtime | `src/operation/runtime.ts`: trabajador hijo con eventos de proceso acotados en memoria; stderr marca fallo. | Hay que distinguir evento efímero del proceso de evidencia persistida. No asumir que cada línea del runtime ya es un evento durable. |
| Consciencia / contabilidad | `src/conscience/accounting.ts`: reservas, intentos, recibos, errores, timeouts, interrupciones y conciliación firmada; máximo 256 entradas. | Consumo real requiere recibo válido. Reserva no equivale a token utilizado. |
| Medición determinista | `src/mandatum/diagnostic.ts` calcula tiempo, CPU y RSS para métodos concretos y reporta cero llamadas/modelo/tokens en esa prueba. | Reutilizar el formato y etiquetar la medición por método; no generalizarlo a todo el sistema. |
| CHX-011 | `docs/CHX011_SELF_REPAIR.md`: diagnóstico, evaluación de candidatos y trial en copia temporal. No es sandbox de SO ni aplica cambios al original. | Mostrar el estado de CHX-011 y sus límites sin elevarlo a reparación autónoma. |
| Checkpoint/backup | `src/custody/verify.ts` y `docs/AUDIT_INTEGRITY.md`: verificador offline, firma raíz y mínimo de revisión confiable externo. | Exportar evidencia verificable; no afirmar anclaje remoto activo. |

### Límites que deben quedar visibles

1. Un hash encadenado detecta alteraciones parciales, pero un propietario con control total del almacenamiento puede reescribir la cadena completa si no existe un ancla independiente.
2. Las referencias de integridad locales no equivalen a un servicio de sellado externo.
3. La custodia del entorno operativo y las ACL reales de Windows siguen siendo relevantes; el modo POSIX no las sustituye.
4. Los timestamps de pared no son un reloj confiable. No inferir causalidad solo por hora; usar secuencia, dependencias, nonce, fence y hashes.
5. Un evento recogido solo en memoria del proceso puede perderse por terminación abrupta. La UI no debe presentarlo como evidencia durable.
6. Las métricas incompletas deben permanecer desconocidas, nunca convertirse en cero o éxito.
7. El estado de CHX-011 no demuestra aislamiento de sistema operativo ni autoriza ejecutar candidatos no confiables.

---

## 4. Arquitectura propuesta

### 4.1 Principio: proyección de solo lectura

Crear una **proyección de observabilidad** sobre los documentos y evidencias ya existentes. No crear otro source of truth.

Flujo conceptual:

`Identidades + MANDATUM + Queue + Conscience + IntegrityStore`
→ `lector/proyector de solo lectura`
→ `vistas de misión, eventos, alertas y recursos`
→ `consola existente / exportación verificable`

La proyección no autoriza, ejecuta, reintenta, publica, cancela, repara ni reanuda. Sus errores no deben mutar el estado de misión. Los controles humanos siguen pasando por los componentes actuales.

### 4.2 Fuentes canónicas y propiedad

| Dato | Fuente de verdad a reutilizar | La proyección puede |
|---|---|---|
| Identidad y permisos máximos | Registro/contrato canónico | Mostrar identidad, versión y permiso declarado. |
| Mandato/estado/epoch | MANDATUM | Mostrar estado y hashes, no firmar ni cambiar mandatos. |
| Grant, cola, lease, fence, job | Operation Queue / autoridad MANDATUM | Mostrar transiciones verificadas y detectar inconsistencias. |
| Reserva y tokens medidos | Conscience Accounting / recibo firmado | Agregar solo recibos validados y exponer incertidumbre. |
| Persistencia e integridad | DocumentStore / IntegrityStore | Verificar referencias y estado; nunca reparar una discrepancia automáticamente. |
| Evidencia de checkpoint | Exportación firmada / verificador offline | Presentar resultado, huella raíz confiable y mínimo usado. |
| CPU/RSS/tiempo de un experimento | Medición del propio experimento | Exponer unidad, método, intervalo y origen exactos. |

### 4.3 Envolvente de correlación propuesta

Diseñar un sobre normalizado para unir eventos existentes. Es una propuesta de lectura y esquema; no requiere modificar los eventos actuales ni añadirlos automáticamente.

Campos candidatos:

- `schemaVersion`: versión explícita del sobre.
- `eventId`: identificador único no secreto.
- `traceId`: correlación de la misión/ciclo.
- `causationId`: evento anterior que explica esta transición, cuando exista.
- `source`: módulo y referencia al evento/documento original.
- `sequence`: secuencia local de la fuente; no sustituir por timestamp.
- `occurredAt`: UTC y declarado como reloj de pared no confiable.
- `missionId`, `taskId`, `agentId`.
- `mandateVersion`, `mandateHash`, `grantHash`, cuando apliquen.
- `queueId`, `workerId`, `fence`, cuando apliquen.
- `kind`: categoría cerrada, no texto libre.
- `decision`: propuesta, autorizada, denegada, abstención, suspendida, cancelada, completada o error, según fuente.
- `subjectHash`, `resultHash`, `evidenceHash`: huellas verificables, no contenido.
- `measurements`: magnitudes tipadas y opcionales.
- `reasonCode`: categoría de motivo allowlisted, no prompt ni excepción arbitraria.

Todo campo opcional ausente debe continuar ausente/null. No fabricar una identidad, concesión, causa o medición para completar filas.

### 4.4 Categorías de evento

- `mission.proposed`, `mission.authorized`, `mission.denied`, `mission.abstained`.
- `task.claimed`, `task.started`, `task.completed`, `task.failed`.
- `worker.heartbeat`, `worker.lease_expired`, `worker.fence_rejected`.
- `control.suspended`, `control.cancelled`, `control.revoked`, `control.resumed`.
- `integrity.verified`, `integrity.rejected`, `evidence.exported`.
- `accounting.reserved`, `accounting.attempted`, `accounting.receipted`, `accounting.indeterminate`, `accounting.reconciled`.
- `resource.sampled`, solo si existe un muestreo real y acotado.
- `projection.incomplete`, para reconocer datos ausentes o no durables.

La lista es un vocabulario propuesto, no una afirmación de que todos esos eventos existen actualmente.

---

## 5. Métricas: definiciones y reglas de veracidad

### 5.1 Operación y gobierno

- Misiones por estado: propuesta, autorizada, denegada, abstención, ejecución, completada, cancelada, expirada y error.
- Tareas por agente e identidad canónica.
- Grants vigentes, expirados, revocados o rechazados.
- Leases activos/vencidos y rechazos por fence obsoleto.
- Cancelaciones, suspensiones, reanudaciones y ventanas operativas.
- Dependencias pendientes y tareas bloqueadas.
- Errores de integridad, firma, referencia o reconciliación.

Toda métrica debe indicar periodo, filtros, fuente y número de registros evaluados. Un total de misiones no representa productividad ni calidad por sí solo.

### 5.2 Duración y recursos

- Duración: calcular solo cuando existen hitos de inicio/fin compatibles. Si hay reinicio o reloj no confiable, marcar duración como incompleta/no comparable.
- CPU/RSS: usar muestras ya medidas y rotuladas por método/experimento. No atribuir una muestra a una misión distinta.
- Almacenamiento: bytes medidos en el momento del muestreo y ruta lógica permitida; nunca contenido de archivos secretos.
- Ausencia de muestra: `unknown`, no `0`.

### 5.3 Economía e inferencia

Mostrar por separado:

1. **Presupuesto autorizado:** límite máximo.
2. **Reserva:** cantidad apartada antes de una llamada.
3. **Intento:** llamada cuyo inicio fue registrado.
4. **Uso medido:** tokens de recibo válido del proveedor.
5. **Conciliación:** corrección respaldada por evidencia firmada.
6. **Indeterminado:** llamada cuyo consumo no puede probarse.

No sumar reservas como tokens consumidos. No inferir tokens desde bytes, caracteres o milisegundos. No convertir tokens a dinero sin un precio versionado, fecha, moneda, modelo/despliegue y tarifa aplicable. En operación sin inferencia, registrar cero llamadas solo cuando la evidencia del flujo lo sustente. Si no hay instrumento, mostrar `unknown`.

### 5.4 Utilidad y abstención

No optimizar número de misiones, llamadas, mensajes o tokens. La utilidad se evalúa contra criterios definidos antes de la misión, evidencia verificable y revisión humana. Una misión innecesaria, rechazada o abstención correctamente justificada no es un fallo de productividad.

---

## 6. Alertas deterministas y respuesta humana

Alertas candidatas:

| Severidad | Condición | Respuesta del sistema |
|---|---|---|
| Crítica | Firma, hash, referencia de integridad o replay inválido | Mostrar bloqueo y evidencia; no intentar reparar ni reanudar. |
| Crítica | Ejecución/publicación sin concesión vigente o fence actual | Mostrar denegación; la guardia existente sigue siendo autoridad. |
| Alta | Ledger incompleto, evento de runtime perdido o conciliación indeterminada | Marcar vista incompleta y solicitar revisión humana. |
| Alta | Repetición de expiraciones, errores o worker obsoleto | Agrupar y explicar causa; no reiniciar workers. |
| Media | Consumo o tamaño próximo a límite preconfigurado | Mostrar umbral y valor medido; no ampliar presupuesto. |
| Informativa | Misión completada, abstención o verificación correcta | Registrar resumen sin emitir recomendaciones de actividad. |

Las alertas no son órdenes. Ninguna alerta puede abrir ventanas, crear grants, asignar permisos, activar modelos, detener un sistema externo, ejecutar una reparación ni modificar un mandato.

Los umbrales se definirán por política y aprobación humana; no se inventan valores universales.

---

## 7. Privacidad, seguridad y conservación

- Solo campos allowlisted y códigos de razón finitos.
- Prohibido registrar prompts, texto fuente, mensajes privados, passphrases, tokens bearer, claves privadas, valores de secretos, contenido de `.env`, URLs con credenciales o cuerpos de excepción no saneados.
- La correlación usa hashes e identificadores opacos.
- Acceso de observador estrictamente de lectura; el backend verifica la sesión y permisos, no solo la interfaz.
- Reutilizar autenticación, CSRF, roles y suspensión de la consola existente.
- No usar identidad gestionada cloud como sustituto de la custodia local.
- Exportar evidencia mediante los formatos/firmas ya existentes; el verificador debe usar una clave pública confiable y un mínimo externo al propio artefacto.
- No purgar eventos de auditoría para hacer sitio. Cualquier política de retención/rotación requiere diseño explícito, exportación verificable y aprobación humana.
- Respetar límites de tamaño del DocumentStore y evitar una colección infinita de telemetría de alta frecuencia.
- No prometer resistencia al propietario con control total del equipo ni anclaje remoto activo.

---

## 8. Integración conceptual con las doce identidades

Las responsabilidades siguientes no conceden permisos nuevos:

| Agente | Uso de observabilidad previsto |
|---|---|
| CHX-01 CUSTODIO | Revisar identidad, accesos y correspondencia de permisos declarados/concedidos. |
| CHX-02 ESCUDO | Señalar patrones de amenaza con evidencia, sin contención automática. |
| CHX-03 JUSTICIA | Verificar reglas, decisiones, firmas y trazabilidad. |
| CHX-04 FORJADOR | Consultar requisitos de validación y calidad de entregas. |
| CHX-05 EJECUTOR | Exponer estado de tarea, lease, fence y resultado ya registrado. |
| CHX-06 SANADOR | Diagnosticar fallos; solo proponer recuperación revisable. |
| CHX-07 SABIO | Consultar procedencia, ACL y vigencia del conocimiento. |
| CHX-08 ARQUITECTO | Analizar dependencias y cuellos de botella sustentados. |
| CHX-09 MENSAJERO | Preparar reportes internos con referencias verificables. |
| CHX-10 VIGÍA | Mantener la vista de anomalías y alertas deterministas. |
| CHX-11 EXPLORADOR | Investigar fuentes permitidas y documentar hallazgos trazables. |
| CHX-12 EVOLUCIÓN | Comparar resultados contra criterios previos y proponer mejoras. |

Ninguno puede consultar secretos, firmar autoridad humana, modificar su mandato, alterar el ledger ni admitirse a sí mismo una propuesta.

---

## 9. Interfaz propuesta

Añadir, en una fase futura y solo tras autorización de implementación, una vista de solo lectura dentro de la consola actual:

1. **Resumen:** estado de salud verificable, periodo, integridad y datos incompletos.
2. **Misiones:** filtros por ID, agente, estado, mandato, fecha y concesión.
3. **Línea temporal:** eventos correlacionados con secuencia y referencias de origen.
4. **Gobierno:** mandato/versión/hash, decisión humana y concesión asociada.
5. **Recursos:** mediciones observadas y su procedencia.
6. **Economía:** presupuesto, reserva, uso recibido, conciliación e indeterminado.
7. **Alertas:** regla determinista, severidad, evidencia y estado de revisión humana.
8. **Exportar:** checkpoint/informe con metadatos de verificación.

No añadir polling continuo ni un scheduler para esta propuesta. Preferir carga explícita y refresh manual; un futuro diseño en vivo debe justificar su coste y retención.

---

## 10. Riesgos y controles de aceptación

| ID | Riesgo | Control/criterio |
|---|---|---|
| O01 | La proyección inventa eventos o completa vacíos | Cada fila apunta a fuente; ausencias se muestran como unknown/incomplete. |
| O02 | La proyección modifica estado canónico | Tests prueban lectura sin mutación de hash/revisión antes/después. |
| O03 | La pantalla elude permisos | API aplica roles y CSRF; observador no puede escribir. |
| O04 | Exposición de secretos | Fixtures canario para secretos; escaneo de logs, errores y exportaciones. |
| O05 | Confundir hash con firma/ancla externa | Mostrar tipo de control y límite por separado; verificador independiente. |
| O06 | Métricas inducen trabajo innecesario | No cuotas de actividad; abstención válida y criterios previos. |
| O07 | Uso de tokens ficticio | Solo recibos válidos; reservas e indeterminados separados. |
| O08 | Pérdida de eventos en crashes | Diferenciar eventos durables de buffers efímeros; informe incompleto. |
| O09 | Sobrecarga de almacenamiento | Límites, agregación y retención explícita; nunca borrar evidencia automáticamente. |
| O10 | Alertas generan efectos laterales | Alertas solo informan; acciones humanas usan las guardias existentes. |
| O11 | Corrupción total de almacenamiento local | Declarar el residual; mantener verificación con ancla confiable separada. |
| O12 | Cambio de mandato durante consulta | Lectura de snapshot/revisión identificada y reporte de posible obsolescencia. |

### Pruebas RED/GREEN requeridas para la implementación futura

- Alterar, quitar, duplicar, reordenar o truncar eventos.
- Reproducir un hash/firma/nonce obsoleto.
- Cambiar mandato/epoch entre consulta y presentación.
- Inyectar cadenas similares a secretos en mensaje, razón, stack y nombre de archivo.
- Simular evento efímero perdido y caída del worker.
- Comparar reserva, intento, recibo y uso indeterminado.
- Intentar escribir con sesión observador o CSRF inválido.
- Verificar que consultas/exports no cambian estado, revisión, ledger, grants, colas ni archivos originales.
- Exigir que el verificador offline rechace evidencia incompleta o ancla equivocada.
- Confirmar que una alerta no ejecuta comandos ni llama a servicios.

Una compilación o un test unitario aislado no certifica estas propiedades.

---

## 11. Plan de fases propuesto

**Fase 0 — Investigación y diseño (este documento).**
- Comparar fuentes y contratos existentes.
- Definir esquema de proyección, vocabulario, métricas, privacidad y pruebas.
- Entrega: este documento y una revisión humana.
- Sin código de runtime, migraciones o servicios.

**Fase 1 — Prototipo offline de solo lectura (requiere autorización separada).**
- Construir lector/proyector sobre snapshots/fixtures existentes.
- Sin modificar documentos canónicos.
- Verificar redacción, procedencia, métricas y reporte de incompletitud.
- Sin UI, red, scheduler o proveedor.

**Fase 2 — Integración de consola (requiere autorización separada).**
- Vista de observabilidad de solo lectura.
- Autenticación, CSRF y RBAC existentes.
- Tests de no mutación y de acceso observador.

**Fase 3 — Evidencia y alertas (requiere autorización separada).**
- Exportación verificable y reglas deterministas informativas.
- Sin contención, remediación, inferencia ni acciones automáticas.

Cada fase necesita revisión y decisión humana. Este documento no autoriza las fases posteriores.

---

## 12. No objetivos y límites absolutos

CHX-012 no implementa ni autoriza:

- Nuevos agentes o nuevas identidades.
- Alteración de la Constitución o contratos canónicos.
- Activación de EDEN-0001.
- Inferencia remota/local ni gasto de tokens.
- Azure, AKS, Foundry, AI Search, Key Vault, Application Insights o servicios pagos.
- Segundo ledger, scheduler, orquestador, worker, motor de memoria o sistema de permisos.
- Ejecución 24/7, despliegues o conectividad externa.
- Reparación autónoma, aplicación automática de candidatos o rollback operativo.
- Rotación de claves, concesiones, cambios de roles o apertura de ventanas.
- Cambios en `main` o fusión automática.

## 13. Criterios de aceptación documental

La investigación se considera revisable cuando:

- Distingue capacidades implementadas, propuestas y ausentes.
- Cada recomendación se vincula a un componente existente o a un patrón del repositorio Microsoft.
- Las métricas tienen definiciones, unidades y fuente.
- Los datos desconocidos no se representan como cero.
- El esquema no duplica el estado canónico.
- Seguridad, privacidad, integridad y límites de autoridad están escritos.
- Existe una matriz de riesgos y un plan de pruebas adversariales.
- Las fases de implementación requieren autorización separada.

## 14. Decisión solicitada

Solicitar al supervisor únicamente una de estas decisiones en la revisión de CHX-012:

- **Aceptar el diseño** como base para planificar un prototipo offline de solo lectura.
- **Solicitar cambios** en el alcance, esquema, métricas o riesgos.
- **Rechazar/posponer** el hito sin introducir cambios en el sistema.

La aceptación documental no concede permiso para implementar Fase 1.

---

## Registro de investigación

- Repositorio CHERUBIM XII: estado remoto `main` consultado en `0b38acea5cfabcf5d0bd3aafe222260a7e1a4122`.
- PR #15: fusionada en el commit anterior; CHX-011 se trata como parte del baseline.
- Repositorio Microsoft: `microsoft/AIAgentsforITOps`, licencia MIT, paths custom AKS/Foundry-hosted.
- Archivos CHERUBIM inspeccionados: Constitución, contratos, arquitectura, modelo de seguridad, MANDATUM, economía de tokens, operaciones, integridad, persistencia, consciencia, contabilidad y autorreparación.
- Alcance realizado en esta entrega: investigación y propuesta documental. No se ejecutaron pruebas, migraciones, instalaciones ni procesos de agentes.
