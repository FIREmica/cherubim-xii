# CHX-010 — MANDATUM: arquitectura implementada y límites

Estado vigente: implementación autorizada y consolidada sobre PR #13, base main `1892670d00f0578bd7d753d5634167b80c658725`. Fusión autorizada expresamente tras aceptación. EDEN operativo NO ejecutado: requiere concesión humana propia. Los apartados de contrato/diseño siguientes conservan objetivos y límites; el mapeo efectivo de esta entrega se especifica a continuación.

## Mapeo efectivo de esta entrega

- engine.ts: catálogo canónico, doce registros versionados, comandos humanos firmados y prueba raíz, vista previa Consejo/referencia. Las versiones y definitionHash de los doce quedan ligadas por mandatesHash en cada concesión EDEN; cambiar cualquiera invalida la concesión. Las responsabilidades no añaden herramientas a los contratos.
- operational.ts: servicio de autoridad de la única misión diagnóstica EDEN, sobre DocumentStore e IntegrityStore existentes. Agregado console-eden-0001 con concesión humana, eventos del ejecutor, candidato privado firmado, inspección humana y decisión humana de publicación. No es otro orquestador o scheduler.
- transactGuarded: una escritura y lecturas guardadas de cola, mandatos, consola-meta, custodia, puntero operativo, rechazos e inspección. SQLite BEGIN IMMEDIATE; PostgreSQL locks advisory ordenados y filas FOR UPDATE. Todas las referencias se comprueban bajo esos locks; no se reescriben guardias. Recuperación preparada/SQL confirmado/referencia confirmada conserva el protocolo existente.
- Queue.claim usa guardias únicamente en la ruta EDEN; una comprobación interna deniega si aparece un trabajo EDEN después del hint. Concesión exacta, identidad CHX-05, worker/fence y un intento máximo. Ninguna ruta antigua complete/executeSpec/Consejo publica EDEN.
- Worker existente: revalida antes de comenzar y entregar; lee solo el archivo permitido, calcula ambos métodos sobre los mismos bytes y oráculo, firma candidato sin texto fuente. No publicación automática. Cierra heartbeat al salir. Error de oráculo termina en fail, sin resultado público ni retry.
- Queue.reconcileEden proyecta una decisión ya comprometida en published/completed o failed/cancelled mediante recibo firmado, sin duplicar informes ni ejecutar. Admite recuperación posterior a ventana/cambio de puntero; no crea autorización nueva. El informe visible sigue siendo el del agregado autorizado, no un result arbitrario de la cola antigua.
- La publicación humana exige inspección firmada del hash exacto del candidato y revalida guardias y vigencia. Puede ocurrir tras expirar el lease corto del trabajador si el grant sigue vigente, el fence no cambió y no hubo revocación. Ese caso no permite comenzar otra ejecución.
- Rechazos firmados: clave de necesidad por ruta/criterio y hash de evidencia. Otro nonce/ciclo/redacción/timestamp no desbloquea la misma evidencia rechazada. Aprendizaje: propuesta humana explícita con lease Memory, propietario CHX-12, lectores CHX-03/07/12, cuarentena y sin admisión automática.
- Una preparación caducada puede renovarse solo por nueva firma humana y antes de cualquier concesión EDEN. Conserva las vistas y comandos firmados previos y preparaciones archivadas. Una concesión existente, incluso expirada/cancelada, impide renovación que reinicie la misión.

La consola conserva ES/EN, autenticación/CSRF y observador sin escritura. Preparar no ejecuta; conceder no publica; inspeccionar no admite aprendizaje. La nueva clave cifrada del worker usa una frase derivada con firma raíz de dominio separado, nunca persistida ni expuesta; se puede recuperar al reiniciar la consola, sin cambiar/exportar claves raíz o humanas. El hijo recibe únicamente su bootstrap por stdin y su clave propia, no claves de supervisor/raíz.

Garantía transaccional: revocación/suspensión SQL confirmada antes de publicación deniega el compromiso. FileStop es señal externa comprobada, **no** una transacción filesystem/SQL; una señal posterior al último chequeo no retrotrae un compromiso ya ordenado. Del mismo modo, las fuentes describen bytes/hash comprobados, no exclusión de escrituras de un dueño hostil del SO. La confidencialidad del candidato es control de API/ACL local: no cifrado adicional contra el operador del almacenamiento. Estos límites y custodia pendiente siguen explícitos; no habilitan operación sensible o inferencia.

## Principios y separación de conceptos

- **FIDELITAS:** propósito individual versionado y firmado por autoridad humana. El agente no modifica su mandato; cualquier revisión conserva historial, versión anterior, motivo, hash y firma. No modifica contrato canónico ni Constitución.
- **FRUCTUS:** utilidad y cumplimiento verificables. Una abstención justificada es válida. Ninguna cuota de propuestas, llamadas, archivos o misiones justifica trabajo innecesario.
- **CONCORDIA:** conflictos entre jurisdicciones/mandatos se registran y deliberan en Consejo XII. Recusación, desacuerdo, veto y minorías se conservan; conflicto irresoluble se eleva al supervisor. Sin resolución válida no ejecutar.

|Concepto|Función|Lo que concede|
|---|---|---|
|Contrato canónico|Identidad, propósito y permisos máximos existentes|Ninguna autorización de ejecución|
|Mandato permanente|Versión firmada de responsabilidades, jurisdicción y límites dentro del contrato|Elegibilidad, nunca concesión permanente|
|Objetivo temporal|Resultado deseado, evidencia, plazo y presupuesto del ciclo|Ningún permiso|
|Necesidad/propuesta|Hipótesis sustentada y opción revisable|Ningún permiso|
|Misión|Plan concreto con efectos, dependencias, verificadores y mandato de origen|Ningún permiso por sí sola|
|Concesión humana|Firma específica de misión/plan/mandato/identidad/ventana/recursos|Solo el alcance firmado y vigente|

La nomenclatura CUSTODIA/MINISTERIUM/FOEDUS/VIGILANTIA agrupa funciones, no crea agentes ni cambia las doce identidades. `MANDATUM_MANDATES.md` conserva sus propósitos canónicos y límites actuales.

## Contrato propuesto

Registro canónico de mandato: schema, mandateId, agentId, canonicalContractHash, version, previousMandateHash, purpose, responsibilities, jurisdiction (rutas reales exactas, tamaños y tipos de lectura), permittedResources, eligibleTools, objectives, utilityCriteria, budget, dependencies, memoryRules, abstentionCriteria, humanAuthority, suspensionPolicy, revocationEpoch, issuedAt, validity/reviewPolicy, signature. Preservar el documento completo cuyo digest se firma; serialización canónica existente `digest`.

`mandateHash = digest(payload)` y firma humana certificada con herramientas existentes. No crear ni cambiar claves operativas en desarrollo. Pruebas con claves efímeras aisladas. Un mandato permanente puede sobrevivir a un ciclo; sus concesiones siempre caducan. Un certificado caducado o referencia de integridad ausente no se sustituye por la permanencia del propósito.

Cada propuesta/misión incorpora `origin:{mandateId,version,mandateHash,agentId,needHash,evidenceSetHash}`. La concesión firma además el hash del plan, jurisdicción exacta, ejecutor, cola/ventana, límites y nonce. No trasladar una concesión a otro mandato, agente, cola o versión. Revocar o actualizar mandato invalida concesiones ligadas a la versión previa; renovar necesita decisión/firma nuevas.

Los presupuestos de EDEN son deterministas. Presupuesto de inferencia0; el saldo histórico indeterminado sigue bloqueado. Todas las herramientas efectivas son la intersección de contrato, catálogo existente, mandato, misión y concesión. Una entrada de la matriz no añade herramientas o permisos.

## Reutilización y fronteras transaccionales

Extender Consejo XII (`src/council`), DocumentStore/IntegrityStore, Memory, OperationQueue, Custody y la consola. No crear otro coordinador, scheduler, proveedor o worker paralelo. `PURPOSES` ya conserva versión y hash de contrato; **no equivale todavía a un mandato humano firmado con revocación**. Queue ya dispone de concesiones, leases y fences; los nuevos vínculos deben integrarse en esos controles.

Decisión de diseño: un agregado de autoridad MANDATUM en DocumentStore conserva versiones firmadas, epoch vigente, revocaciones, necesidades rechazadas, vínculos de misiones y decisiones de publicación. Es persistencia/control de autoridad, no un ejecutor. El resultado pendiente se conserva privado; su visibilidad depende de una decisión de publicación en ese agregado. Cola y consola nunca publican directamente un resultado pendiente ignorando esta decisión.

**Requisito de atomicidad pendiente de implementación:** la comprobación del epoch y la transición de autoridad de reclamar/publicar se serializan con revocaciones dentro de la misma transacción del agregado. Después, la cola puede reflejar ese estado con el fence/nonce correspondiente. Si falla la actualización de la proyección, recuperar idempotentemente sin ejecutar ni publicar de nuevo. No considerar suficiente un `read(mandato)` separado seguido de `complete(cola)`: deja una carrera de revocación. Las adaptaciones a Queue/Console deben impedir que sus rutas antiguas eludan el control para misiones MANDATUM. Las misiones históricas conservan sus contratos y evidencias.

Puntos de revalidación obligatorios: antes de reclamar, inmediatamente antes del primer efecto de ejecución y al confirmar/publicar. En cada punto comprobar firma/certificado, contrato, versión/hash/epoch vigentes, jurisdicción real sin enlaces que escapen, identidad, concesión, caducidad, suspensión, veto, conflicto y fence. Cancelación humana efectiva antes de auditoría, como en el motor existente.

La publicación autorizada tiene un punto de compromiso persistente ordenado respecto de la revocación. Si la revocación precede ese punto, no publicar. Una revocación no puede retirar bytes ya entregados antes de ella; documentar este límite sin prometer garantías retroactivas. No continuar con operaciones sensibles si recuperación, referencia externa o orden de compromisos son indeterminados.

## Ciclo y ausencia de actividad artificial

OBSERVAR → IDENTIFICAR NECESIDAD → PROPONER → DELIBERAR → VALIDAR → AUTORIZACIÓN HUMANA → EJECUTAR → VERIFICAR → PROPONER APRENDIZAJE.

Doce informes de rol: necesidad sustentada o abstención razonada. La recolección no concede herramientas adicionales. Deduplicación determinista por necesidad, ámbito, efectos, evidencia y decisión anterior. Persistir los rechazos con motivo, versión y hashes de evidencia; un cambio de cycleId, redacción o timestamp no basta para volver a proponer. Reabrir solo por evidencia material nueva relevante o revisión humana explícita, conservando el rechazo.

Mantener criterios existentes del Consejo: actualmente hasta4 observaciones y3 propuestas por ciclo. Los doce informes se agrupan con trazabilidad completa antes de enviar observaciones elegibles; no aumentar límites silenciosamente ni descartar desacuerdos. Seleccionar como máximo una misión útil; empate/conflicto irresoluble se eleva. Si ninguna supera utilidad/riesgo acordados, finalizar sin misión. Un veto constitucional válido bloquea aunque exista mayoría; la autoridad humana no convierte un veto pendiente en permiso implícito.

Memory recibe hechos/propuestas de aprendizaje con propietario, misión, ACL, TTL y fuente verificable. Rechazos y abstenciones no se transforman en conocimiento universal; jamás admitir automáticamente texto de cuarentena. La caché o una memoria antigua no reactiva mandatos revocados.

## Consola y validación propuestas

Un módulo MANDATUM ES/EN reutiliza sesión, CSRF y roles existentes: doce guardianes, versión/hash/firma de mandato, cumplimiento justificado, necesidades, rechazos, propuestas, abstenciones, misiones/concesiones, evidencias y recursos. Acciones humanas explícitas de revisión, firma, suspensión y revocación; observador solo lectura. No activar ventana ni ejecutar desde un badge o un objetivo temporal.

Pruebas RED/GREEN previstas en `MANDATUM_RISK_MATRIX.md`. Antes de operación real: preservar193 motor/10 navegador, añadir regresiones de autoridad/atomicidad y validar suite completa con PostgreSQL aislado. Las pruebas de MANDATUM se registran en MANDATUM_REPORT.md y evidencia final. No existen resultados EDEN operativos; las ejecuciones de pruebas usan claves/colas/directorios aislados.

Numeración propuesta, solo documental: CHX-010 MANDATUM; CHX-011 SAPIENTIA; CHX-012 OPUS; CHX-013 VITA; CHX-014 EDÉN; CHX-015 SABBATUM. No cambiar archivos históricos que denominaron SAPIENTIA a CHX-010, ni implementar fases futuras.
