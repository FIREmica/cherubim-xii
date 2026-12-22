# CHX-017 — Evolución 2027: Ciclo de Inteligencia, Valor y Automejora Supervisada

**Estado:** propuesta técnica / diseño; no implementa comportamiento runtime ni concede permisos.
**Dependencia:** CHX-016 (economía de misiones y medición) integrada mediante PR #48 (`38a672dc6ac41887facc850e97916f03d764753b`) y endurecida mediante PR #52 (`a70d83f6e56ffdcc0107b21085cff68d41b855bc`).
**Base prevista:** CHX-016 ya está integrada. Antes de implementar 017A, completar la revisión de seguridad independiente de #48 y #52, verificar CI sobre el `main` actual y revalidar contratos/invariantes.
**Objetivo:** convertir CHERUBIM-XII en un sistema de operación y mejora continua supervisada que coordine sus doce identidades canónicas, mida resultados verificables, detecte desviaciones y prepare mejoras aisladas sin autoaprobarlas ni aplicarlas por sí mismo.

## 1. Resultado buscado

CHX-017 materializa un ciclo cerrado de mejora con autoridad humana explícita:

1. **Orientar:** recibir un objetivo, su alcance, propietario, plazo y criterios de aceptación.
2. **Descomponer:** convertirlo en misiones pequeñas, dependencias y entregables verificables.
3. **Coordinar:** convocar las identidades canónicas pertinentes mediante los contratos y mecanismos existentes; no crear agentes paralelos.
4. **Ejecutar bajo mandato:** usar exclusivamente la cola, concesiones, fencing, cancelación y controles ya existentes.
5. **Verificar:** contrastar cada resultado con criterios previos y evidencia reproducible.
6. **Medir valor:** registrar resultado, calidad, tiempo y consumo solo cuando exista una fuente de medición válida.
7. **Diagnosticar:** detectar fallos, regresiones, desperdicio, bloqueos y oportunidades.
8. **Proponer evolución:** producir un candidato versionado, con diff, riesgos, pruebas y reversión documentada.
9. **Decidir:** solicitar aprobación humana específica antes de incorporar código, reglas, políticas, permisos o cambios operativos.
10. **Aprender:** conservar únicamente resultados y lecciones admitidos por las reglas de memoria y gobernanza existentes.

El ciclo puede detenerse, abstenerse o escalar. No se considera un fallo que el sistema rechace una acción no autorizada.

## 2. Arquitectura: reutilizar, no duplicar

CHX-017 debe componerse sobre las capacidades ya integradas:

- **Doce identidades canónicas:** conservar registro, contratos, estado y límites actuales. La selección se resuelve desde el registro existente.
- **Consejo XII / deliberación:** reutilizar propuestas, abstenciones, disenso, veto y evaluación existentes. No asumir que el consenso equivale a verdad ni que la coordinación colectiva supera siempre al método individual.
- **EDEN y misiones:** reutilizar organizaciones, mandatos, dependencias, entregables y trazabilidad ya implementados.
- **Cola y ejecución:** reutilizar el único mecanismo de despacho existente, sus leases, fencing, idempotencia, heartbeats y cancelación. No crear scheduler, worker ni ejecutor paralelo.
- **Ledger y recibos:** depender de CHX-016 para atribución y medición por misión/agente. No introducir contadores, ledger, saldo, presupuesto o grants alternativos.
- **Memoria y EVOLUCIÓN:** reutilizar admisión, cuarentena, versionado, ACL y memoria episódica existentes. Una observación o propuesta no se convierte automáticamente en conocimiento validado.
- **Auditoría y continuidad:** reutilizar cadena de evidencia, firmas, checkpoint y manifiestos existentes. No redefinir una fuente de verdad adicional.
- **Consola:** extender la consola existente con vistas de lectura y bandejas de aprobación; no crear una aplicación o backend de control paralelo.

## 3. Ciclo operativo y estados

Cada ciclo tendrá un identificador estable y se vinculará a objetivo, versión de plan y misión. Estados propuestos:

`DRAFT → REVIEW_REQUIRED → AUTHORIZED → RUNNING → VERIFYING → MEASURED`

Estados de salida o interrupción:

- `REJECTED`: alcance o propuesta rechazados.
- `BLOCKED`: falta autorización, evidencia, recurso o dependencia.
- `SUSPENDED`: incidente de integridad, política o seguridad.
- `CANCELLED`: cancelación registrada y efectiva conforme al mecanismo existente.
- `UNKNOWN`: resultado o consumo que no puede establecerse con evidencia suficiente.
- `COMPLETED`: criterios de aceptación satisfechos y evidencia validada.

Las transiciones deben ser explícitas, auditadas, idempotentes y compatibles con el modelo de estados actual. Ningún estado terminal se reabre por inferencia, reintento implícito o repetición de una solicitud.

## 4. Medición de valor

El sistema debe separar cuatro dimensiones y evitar puntuaciones opacas:

| Dimensión | Medición aceptable | Regla |
|---|---|---|
| Resultado | Criterios de aceptación cumplidos, entregables y defectos | Evidencia vinculada a la misión |
| Calidad | Pruebas, revisión, regresiones y defectos posteriores | No sustituir pruebas por una puntuación agregada |
| Eficiencia | Tiempo y recursos con unidad y origen explícitos | No inferir ahorro sin comparación equivalente |
| Economía | Estimación, reserva, consumo medido y desconocido | Reutilizar CHX-016; desconocido nunca es cero |

Cada métrica debe incluir: nombre, unidad, fuente, método, versión, periodo, misión, agente cuando corresponda, hash de evidencia y nivel de confianza. Si no existe fuente fiable, registrar `unknown` o `not_measured`; no completar huecos con estimaciones.

Los resultados comerciales o financieros solo pueden atribuirse cuando una fuente externa autorizada proporcione datos verificables y exista una integración aprobada. No convertir métricas técnicas en dinero ni afirmar ingresos, ahorro o retorno sin evidencia.

## 5. Automejora supervisada

Una oportunidad de mejora produce un **candidato**, nunca un cambio activo. El paquete de candidato debe contener:

- problema observado y evidencia de origen;
- hipótesis y beneficio esperado, distinguiendo predicción de resultado medido;
- alcance exacto y archivos/componentes afectados;
- diff aislado y hash del candidato;
- riesgos de seguridad, privacidad, compatibilidad y operación;
- pruebas focalizadas, pruebas adversariales y regresiones requeridas;
- comparación con baseline bajo condiciones equivalentes;
- plan de reversión y condiciones de suspensión;
- aprobación humana vinculada al hash exacto, alcance y caducidad.

Flujo de aceptación:

`OBSERVED → QUARANTINED → PROPOSED → REVIEWED → HUMAN_APPROVED → INTEGRATED → VERIFIED`

La aprobación no se hereda a otro hash, rama, misión, entorno ni versión. El sistema no puede aprobar su propia propuesta, alterar su política de autoridad ni modificar los controles que lo limitan.

La implementación futura debe utilizar ramas y PR independientes. La PR permanece en borrador hasta disponer de diff completo, pruebas y revisión independiente sobre el SHA exacto. La fusión requiere autorización humana explícita y las condiciones de aceptación del repositorio.

## 6. Coordinación de los doce querubines

La coordinación se basa en contratos y capacidades ya registradas, no en nombres o permisos inventados por el planificador:

- seleccionar solo identidades existentes y habilitadas para la misión;
- asignar responsabilidad y entregable inequívocos;
- limitar contexto a tarea y dependencias necesarias;
- registrar desacuerdos, abstenciones, vetos y conflictos;
- exigir verificación independiente para resultados de riesgo;
- evitar que el mismo agente sea autor y único validador de un cambio sensible;
- impedir que una respuesta de modelo pueda crear identidad, mandato, permiso o concesión;
- conservar la posibilidad de ejecución individual cuando la deliberación colectiva no aporte valor demostrado.

La cantidad de agentes convocados debe justificarse por la misión. No se exige convocar a los doce en cada ciclo.

## 7. Seguridad y límites no negociables

Esta propuesta no autoriza:

- autoaprobación, auto-fusión o autoaplicación de código;
- ejecución de código generado o no confiable en el host principal;
- elevación de privilegios, modificación de políticas, emisión de grants o cambios de raíz;
- nuevos proveedores, inferencia real o llamadas pagas;
- nuevos presupuestos operativos, gastos, credenciales o secretos;
- workers, schedulers o servicios persistentes adicionales;
- cambios de producción, despliegues manuales o nuevas integraciones externas;
- cambios a `DEVELOPMENT_CHECKPOINT.json` durante el diseño;
- dependencias runtime nuevas sin justificación y aprobación separadas;
- reutilizar autorizaciones, recibos o resultados entre misiones sin correspondencia verificada.

Los controles actuales de CHERUBIM prevalecen sobre cualquier objetivo de autonomía o eficiencia. Ante evidencia incompleta, discrepancia de integridad o conflicto de autoridad, el comportamiento seguro es bloquear y solicitar revisión.

## 8. Entregas propuestas

### CHX-017A — Contrato del ciclo
Estados, invariantes, transiciones, trazabilidad y pruebas de propiedades. Sin ejecución nueva.

### CHX-017B — Proyección de objetivos y resultados
Vistas de solo lectura sobre misiones, entregables, evidencia y métricas existentes. Sin nuevas fuentes de verdad.

### CHX-017C — Diagnóstico de desviaciones
Reglas deterministas para detectar incumplimientos, regresiones, duplicados, bloqueos y métricas desconocidas. Cada hallazgo enlaza evidencia.

### CHX-017D — Candidatos de automejora
Paquetes de propuesta en cuarentena, comparación con baseline y generación de diffs aislados. Sin aplicación automática.

### CHX-017E — Aprobación y verificación
Aprobación humana vinculada a hash/alcance, revisión independiente, verificación posterior y registro de resultado.

### CHX-017F — Evaluación de operación híbrida
Diseño y pruebas de límites local/cloud, identidad, aislamiento, datos, recuperación y observabilidad. No activar cloud runtime en esta fase.

Las entregas deben ser PR independientes, pequeñas y secuenciales. No iniciar 017B ni fases dependientes hasta aceptar los contratos e invariantes de 017A.

## 9. Criterios de aceptación

CHX-017 no se declara completa hasta demostrar, como mínimo:

1. Reproducción determinista del ciclo y de sus transiciones.
2. Rechazo de transiciones inválidas, repetidas o fuera de orden.
3. Aislamiento entre objetivos, misiones, agentes y ciclos.
4. Imposibilidad de autoaprobar o autoaplicar un candidato.
5. Aprobación inválida si cambia el hash, el alcance o caduca.
6. Cancelación, fencing y suspensión preservados ante fallos y concurrencia.
7. Evidencia ausente o inconsistente representada como desconocida, nunca como éxito o cero.
8. Proyecciones de lectura sin efectos secundarios sobre ledger, grants, memoria o estado.
9. Pruebas adversariales de replay, duplicación, rollback, sustitución de identidad y fallo de auditoría.
10. Revisión independiente y CI verde sobre el SHA exacto de cada PR.
11. Evidencia de que no se añadieron workers, schedulers, proveedores, secretos, permisos o dependencias fuera de alcance.
12. Comparación de valor antes/después con condiciones equivalentes; no declarar mejoras no demostradas.

## 10. Orden de ejecución

1. CHX-016 está integrada por PR #48 y endurecida por PR #52. El workflow #53 pasó sobre el head `14c920452ce74c602511803e4601813c5c4dbdf0`; no se declara CI post-merge sobre `main`.
2. Completar y registrar las revisiones de seguridad independientes de #48 y #52; el estado previo no las mostraba completadas.
3. Revalidar `main`, PR abiertas, CI y checkpoint; mantener `DEVELOPMENT_CHECKPOINT.json` intacto.
4. Auditar contratos, tipos y transiciones existentes y definir CHX-017A sin duplicar autoridad, ledger ni ejecución.
5. Implementar únicamente CHX-017A en una rama y PR independiente, con pruebas deterministas y adversariales.
6. No iniciar 017B–017F hasta que 017A pase revisión independiente, CI exacto y aceptación humana.
7. Mantener fuera de alcance inferencia, proveedores, workers, schedulers, servicios persistentes, producción, grants, secretos y cambios de presupuesto.

## 11. Definición de éxito para 2027

CHERUBIM-XII habrá avanzado cuando pueda demostrar, con evidencia verificable, que convierte objetivos en misiones trazables, coordina a los agentes adecuados, detecta desviaciones, mide resultados y prepara mejoras seguras que una persona puede revisar y aprobar.

El éxito no se mide por el número de agentes activos, la cantidad de llamadas a modelos ni el grado de autonomía declarado. Se mide por resultados correctos, reproducibles, seguros y útiles, con costes y límites conocidos.

**Principio rector:** autonomía para analizar y preparar; autoridad humana para conceder, cambiar y comprometer.
