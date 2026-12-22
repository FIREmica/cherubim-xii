# Programa técnico ejecutable — CHERUBIM-XII / EDEN

**Corte de auditoría:** 19/12/2026 sobre `main` `08ee42079bb543a339138be05994c4a09a91921d`. PR #42–#45 están integradas; CHX-015 (provider routing y endurecimiento loopback/localhost) está completa.
**Decisiones del titular:** objetivo integrado (producto + autodesarrollo + inteligencia colectiva + plataforma), autonomía supervisada, infraestructura híbrida, prioridad producto funcional.
**Siguiente entrega:** CHX-016 Mission Economy, en rama nueva desde el SHA exacto de `main` después de integrar la reconciliación documental posterior a #45.
**Restricciones vigentes:** no editar ni empujar directamente a `main`; integrar únicamente mediante PR revisadas. Fusión solo tras diff completo y actualizado, CI requerido verde en el head exacto y revisiones bloqueantes resueltas. Los despliegues automáticos expresamente autorizados derivados de una fusión aprobada están permitidos; no hacer despliegues manuales. No iniciar inferencia real, proveedores/adaptadores, llamadas HTTP, workers/servicios persistentes, gastos/presupuesto, grants ni manejo de secretos. No tocar `DEVELOPMENT_CHECKPOINT.json`.
**Naturaleza del corte:** snapshot fechado; consultar GitHub para SHA y PR abiertos actuales. Los resultados de workflows se atribuyen únicamente al SHA exacto probado.

## Estado de ejecución al 19 de diciembre de 2026

- PR #34, #35, #36, #37 y #38: fusionadas.
- PR #39: CHX-015 provider routing integrada en `64902ae505991a2ef7b673a91b4b5faab33b2a3f`.
- PR #40: JSDoc público corregido y fusionada en `3c7a4cdb532c5d13e373ef4f98b153d25bf91da8`.
- PR #41: continuidad documental fusionada en `ecadc9534be137f92d8cc7d6bbe036c85b1ff20c`.
- PR #42: protección IPv4 loopback integrada en `158e9f6b689e7d34d8dd22e49a51bf818cf7d4e8`.
- PR #43: actualización normativa y de autoridad integrada en `09054e25125b93f7ab96c2494403cfedf4051b9f`.
- PR #44: normalización de hostname localhost absoluto integrada en `63ff1440a2ab90520891b188125534c1c65d5eef`.
- PR #45: reconciliación de `ROADMAP.md` y `docs/CONTINUITY_CURRENT.json` integrada en `08ee42079bb543a339138be05994c4a09a91921d`.
- CHX-016: siguiente fase; no reutilizar ramas anteriores. Crear rama propia desde el `main` exacto tras fusionar esta reconciliación del snapshot posterior a #45.

## 1. Resultado de producto

Construir EDEN como experiencia de producto sobre CHERUBIM-XII, no como un segundo runtime. Un supervisor podrá definir una organización, revisar su estructura, crear una misión, aprobar explícitamente cada paso sensible y recibir un resultado reproducible con procedencia, costes conocidos y estado de validación.

El producto inicial será **local-first y determinista**. La infraestructura híbrida se diseña mediante contratos/adaptadores, pero ningún proveedor remoto, cuenta multiusuario, worker permanente o despliegue queda activado por este plan.

## 2. Auditoría de baseline y problemas de continuidad

**Antecedente histórico — corte del 17/12/2026, antes de PR #39–#45:** las siguientes observaciones describían el estado de `main` en PR #30 (`085df3bd9139876edfe69f5a175dedecf685128f`). No son diagnósticos del baseline vigente al 19/12/2026 y quedan supersedidas por las entregas #39–#45 y el corte documentado en el encabezado.

- PR #30 añadió captura puntual de CPU acumulada y memoria RSS del proceso; no equivale a consumo por misión ni a telemetría continua. Esta limitación conceptual permanece.
- En aquel corte, `README.md`, `ROADMAP.md` y `docs/PROJECT_ASSESSMENT_2026-12-12.md` citaban el HEAD anterior a PR #30 y cifras antiguas de validación. La continuidad posterior se actualizó mediante las PR #41, #43 y #45; no usar esa observación histórica como estado actual.
- `DEVELOPMENT_CHECKPOINT.json` contiene datos históricos de COLLOQUIUM y límites explícitos. `AGENTS.md` conserva órdenes históricas junto con la orden humana posterior del 19/12/2026, que tiene precedencia para el alcance autorizado de CHX-013 y sus fases posteriores. El checkpoint permanece congelado; no sobrescribir evidencias ni reinterpretar autorizaciones criptográficas.
- EDEN ya implementa organizaciones locales firmadas, catálogo, ciclo de aprobación, misiones deterministas, memoria estructurada aislada por organización y scanner estático acotado. No duplicar esas capacidades.
- La implementación EDEN documenta límites claros: single-supervisor local, sin tenant isolation multiusuario, sin billing, sin planificación general ni ejecución autónoma.
- CHX-012 es observabilidad parcial y específica por fuente. `structural-only` no es una raíz de confianza externa ni una certificación criptográfica independiente.
- CHX-011 no constituye sandbox de sistema operativo. Ningún candidato de código no confiable debe ejecutarse en el host.

## 3. Arquitectura objetivo

1. **CHERUBIM Core:** doce identidades canónicas, Constitución, MANDATUM, Custodia, Memory, IntegrityStore, auditoría, economía y cola existentes. Sin identidades adicionales ni autoridad implícita.
2. **EDEN Product:** organizaciones, áreas/departamentos, perfiles, misiones, entregables, panel de supervisión y catálogo. Reutiliza contratos y persistencia existentes.
3. **Capability adapters:** interfaces para proveedor local/remoto, herramientas y almacenamiento. La selección de proveedor es una decisión declarativa; los secretos y credenciales nunca se exponen a agentes.
4. **Governed execution:** propuesta → evaluación determinista → aprobación humana → concesión criptográfica existente → ejecución acotada → verificación → recibo → conciliación. La aprobación de UI no sustituye la concesión técnica.
5. **Evidence plane:** procedencia por campo, hashes, versiones, estado unknown/incomplete cuando falte evidencia, y exportación verificable. No declarar anclaje externo hasta implementarlo y probarlo con una raíz independiente.
6. **Hybrid deployment:** modo local primero; cloud como adaptador futuro, con límites de tenant, identidad, red, secretos, backup/restore y threat model antes de habilitarlo.

## 4. Secuencia de entrega y PR independientes

Cada fila es una entrega separada, con rama propia y PR propia. Las PR serán draft hasta superar sus criterios. No encadenar ramas dependientes de PR no fusionadas: cada fase se rebase/crea desde el último `main` aprobado.

| Orden | Entrega | Rama sugerida | Alcance | Criterio de salida |
|---|---|---|---|---|
| 0 | Plan y baseline | `docs/chx013-product-expansion-plan` | Este documento; mapa de riesgos, secuencia y límites. | Revisión humana del plan. |
| 1 | Continuidad verificable | `docs/chx013-baseline-continuity` | Actualizar README/ROADMAP/assessment; documento de continuidad único posterior a PR #30; tabla de fuentes y autorizaciones; dejar checkpoint histórico intacto. | HEAD y evidencia exactos; cifras de pruebas con fecha, entorno y omisiones; contradicciones listadas, no borradas. |
| 2 | EDEN product contract | `feat/eden-product-contract` | Contratos de perfiles, departamentos, roles organizacionales, misión, entregable, aceptación y ciclo de vida usando tipos existentes. Solo diseño/validación determinista. | Compatibilidad con doce identidades y MANDATUM; no autoridad nueva; tests unitarios offline. |
| 3 | Mission-to-delivery vertical slice | `feat/eden-mission-delivery` | Un caso de uso local sintético: brief → propuesta → plan → aprobación → ejecución determinista existente → entregable → recibo verificable. | Reproducible, idempotente, cancelable; sin proveedor ni worker residente. |
| 4 | Product console | `feat/eden-supervisor-console` | Integrar el flujo en la consola existente; vistas de organización, misión, aprobaciones, evidencias y estado. | RBAC/CSRF backend; observer read-only; pruebas UI sin servicio externo. |
| 5 | Collective intelligence evaluation | `feat/chx014-collective-evaluation` | Benchmark offline de deliberación contra baseline determinista; conjuntos congelados, scoring ciego y coste cero de inferencia. | Métricas de calidad, cobertura, abstención, latencia local y reproducibilidad; no proclamar superioridad sin evidencia. |
| 6 | Provider abstraction | `feat/chx015-provider-routing` | Contrato provider-neutral y políticas de selección por capacidad/coste/privacidad/disponibilidad. Mocks solamente. | Tests de timeout, rechazo, redacción, límites y no-retry; no llamadas reales. |
| 7 | Economy & metering | `feat/chx016-mission-economy` | Contabilidad por misión/agente usando recibos válidos; separar estimación, reserva, consumo y desconocido. | No inventar uso; ledger existente como autoridad; no presupuesto operativo nuevo. |
| 8 | Supervised self-development | `feat/chx017-self-development` | Pipeline de candidato: propuesta, hash, diff, análisis, pruebas en entorno aislado aprobado, revisión y publicación manual. | No auto-merge, no auto-apply, no acceso a secretos; aislamiento OS real antes de ejecutar código no confiable. |
| 9 | Hybrid readiness | `docs/eden-hybrid-readiness` | Threat model, tenant isolation, identity, key custody, deployment topology, backup/restore, observability and incident response. | Revisión de seguridad y pruebas de aislamiento antes de cualquier cloud runtime. |

## 5. Definición de terminado común

- Rama creada desde SHA conocido y comparación contra `main` antes de editar.
- Alcance limitado a una sola entrega; ninguna PR mezcla cambios funcionales no relacionados.
- Tests deterministas focalizados durante desarrollo; suite completa solo cuando exista autorización y runner adecuado.
- No iniciar PostgreSQL, workers, consola residente, inferencia ni servicios de terceros bajo esta orden.
- No ejecutar ni promover artefactos/código de usuario; pruebas con fixtures sintéticos.
- Rechazo por defecto; grants con scope, expiración, nonce, revocación y binding de recurso según contratos existentes.
- Toda acción con side effect exige aprobación y concesión técnica independientes.
- Auditoría no contiene secretos ni texto privado innecesario.
- Fallos de auditoría, cancelación, timeout y fencing deben fallar de forma segura.
- Reportar pruebas ejecutadas realmente, omitidas y no ejecutadas por separado.
- PR draft; no merge, release ni promoción sin orden humana separada.

## 6. Modelo de autonomía supervisada

Autonomía permitida dentro de un mandato: análisis local, clasificación determinista, planificación, preparación de cambios y ejecución de tareas sintéticas expresamente autorizadas.

Siempre requiere autorización humana/guardia existente: acceso a recursos externos, escritura en repositorios, publicación, despliegue, modificación de permisos/mandatos, gasto de inferencia, acceso a secretos, migraciones, cambios de claves y operaciones irreversibles.

Prohibido: auto-firmar grants, elevar privilegios, modificar Constitución/mandato propio, desbloquear presupuesto histórico, ejecutar código no confiable en el host, auto-merge o ocultar abstenciones/fallos.

## 7. Métricas de producto

- Mission completion: entregables aceptados / misiones cerradas.
- First-pass acceptance: entregables aceptados sin retrabajo / entregables revisados.
- Correct denial: acciones fuera de alcance bloqueadas correctamente.
- Traceability: acciones con actor, mandato, grant, recurso y recibo trazables.
- Recovery: misiones recuperadas sin duplicar side effects.
- Cost per accepted delivery: coste conciliado / entregables aceptados; desconocido si falta recibo.
- Human review time: tiempo de revisión medido, no estimado.
- Model quality: evaluación ciega por tarea, solo cuando exista autorización separada para inferencia real.

No usar número de agentes, tokens generados ni actividad como métrica de éxito por sí solos.

## 8. Riesgos que bloquean expansión

| Riesgo | Bloqueo requerido |
|---|---|
| Continuidad contradictoria | Resolver precedencia documental antes de cambiar permisos o estados. |
| Raíz de confianza local | No prometer resistencia al administrador del host; diseñar ancla independiente antes de claims fuertes. |
| Observabilidad parcial | Cada fuente tiene contrato explícito; desconocido no equivale a cero. |
| Sandbox insuficiente | No ejecutar candidatos no confiables hasta tener aislamiento OS demostrado. |
| EDEN single-user | No vender ni habilitar multi-tenant antes de aislamiento y pruebas adversariales. |
| Proveedor híbrido | Sin credenciales, red o llamadas reales hasta autorización específica. |
| Costes no conciliados | No declarar saldo disponible si el historial es indeterminado. |
| Despliegue automático desde main | Evitar cambios de aplicación/web en PR de documentación; revisar política Vercel antes de PR con runtime. |

## 9. Autorizaciones y límites

La orden humana posterior al plan autorizó continuar el desarrollo de las fases CHX-013 en entregas independientes, con revisión y aceptación verificables. Se permite corregir código y documentación en ramas/PR, y fusionar por PR cuando el diff esté completo, actualizado, con CI satisfactorio, sin hallazgos bloqueantes y con garantías preservadas. Está prohibido editar o empujar directamente a `main`.

La orden humana también permite los despliegues automáticos de Vercel que se produzcan como consecuencia de una fusión aprobada. No autoriza despliegues manuales adicionales. Siguen requiriendo autorización específica o permanecen bloqueados: inferencia real, proveedores reales, gasto, credenciales/secretos, workers o servicios persistentes, emisión de grants nuevos, cambios de Constitución/mandatos, operaciones de producción y ejecución de código no confiable fuera de aislamiento OS demostrado.

**Nota histórica — supersedida por el corte del 19/12/2026:** En aquel momento PR #34–#38 estaban integradas; CHX-015 continuaba en PR #39; JSDoc estaba en PR #40 y la continuidad en PR #41. La antigua condición de inicio de CHX-016 (integrar CHX-015) ya no es vigente. **Gate vigente:** CHX-016 solo puede comenzar desde el SHA exacto de `main` después de integrar PR #46, validar la continuidad posterior a #45 y comprobar de nuevo que no haya PR bloqueantes. Cada fase mantiene rama, PR, criterios de salida y evidencia propios.

## 10. Referencias de baseline

- PR #30: https://github.com/FIREmica/cherubim-xii/pull/30
- HEAD histórico del baseline inicial (17/12): https://github.com/FIREmica/cherubim-xii/commit/085df3bd9139876edfe69f5a175dedecf685128f; estado actual: `736d7008467ce090105bbb0cf99f157efd4c2ab5`.
- EDEN native integration: `docs/EDEN_NATIVE_INTEGRATION.md`
- Project assessment (histórico, 2026-12-12): `docs/PROJECT_ASSESSMENT_2026-12-12.md`
- Constitución: `CONSTITUTION.md`
- Arquitectura: `docs/ARCHITECTURE.md`
- Instrucciones de repositorio: `AGENTS.md`
- Checkpoint histórico congelado: `DEVELOPMENT_CHECKPOINT.json`
