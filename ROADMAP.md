# CHX-013 — Programa integrado CHERUBIM-XII / EDEN

**Estado al 19/12/2026:** fases EDEN y CHX-014 integradas; CHX-015 y su endurecimiento de loopback integrados mediante PR #39, #42 y #44. La reconciliación documental posterior a #44 está en PR #45.
**Main verificada:** `63ff1440a2ab90520891b188125534c1c65d5eef` (baseline de esta actualización; confirmar nuevamente antes de integrar PR #45).
**Plan:** [docs/CHX013_PRODUCT_EXPANSION_PLAN.md](docs/CHX013_PRODUCT_EXPANSION_PLAN.md).
**Continuidad:** [docs/CHX013_BASELINE_CONTINUITY.md](docs/CHX013_BASELINE_CONTINUITY.md).

## Secuencia aprobada y estado

1. **Fase 0 — plan:** PR #31 fusionada.
2. **Fase 1 — continuidad verificable:** PR #33 fusionada; reconciliación posterior en PR #41 fusionada, con corrección de autoridad y estado actual en PR #43.
3. **Fase 2 — EDEN product contract:** PR #34 fusionada.
4. **Fase 3 — mission-to-delivery:** PR #35 y #36 fusionadas; PR #40 corrigió el JSDoc público.
5. **Fase 4 — product console:** PR #37 fusionada.
6. **Fase 5 — collective intelligence evaluation:** PR #38 fusionada. Benchmark determinista/offline; no demuestra superioridad colectiva general ni autoriza inferencia.
7. **Fase 6 — provider routing:** PR #39 integró el router; PR #42 añadió la protección IPv4 loopback y PR #44 normalizó hostnames absolutos `localhost` (incluido punto DNS final), con pruebas de rechazo remoto y permiso local. La corrección de código está integrada; la revisión documental posterior se sigue en PR #45.
8. **Fase 7 — mission economy:** pendiente; iniciar en rama independiente desde el `main` exacto después de fusionar una PR #45 completa y coherente.
9. **Fase 8 — supervised self-development:** pendiente; sin autoaplicación, auto-merge ni ejecución de código no confiable en el host.
10. **Fase 9 — hybrid readiness:** pendiente; diseño y pruebas de aislamiento antes de cualquier cloud runtime.

## PRs abiertas y control de integración

- **#42:** integrada; corrección IPv4 loopback y pruebas deterministas.
- **#43:** integrada; actualización de gobernanza y continuidad.
- **#44:** integrada; normalización de `localhost` absoluto y regresiones de seguridad.
- **#45:** única PR abierta en esta revisión; reconciliación de `docs/CONTINUITY_CURRENT.json` y de este roadmap. No fusionar hasta que CI y revisión correspondan al head exacto y los datos coincidan con GitHub.

Cada entrega conserva rama y PR independientes desde el último main aprobado. No escribir directamente en main. La fusión requiere diff completo actualizado, CI requerido verde sobre el head exacto y revisiones bloqueantes resueltas. El despliegue Vercel automático derivado de un merge aprobado está permitido; no hay despliegues manuales. No activar inferencia/proveedores, workers o servicios persistentes, presupuesto/gastos, grants ni secretos. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.

## Baseline actual

CHX-012 permanece en observabilidad parcial y `structural-only`; la muestra de recursos es puntual, de proceso e `unverified`. Cola, contabilidad Conscience y vista de consola continúan excluidas. CHX-011 no proporciona sandbox de sistema operativo. EDEN es single-supervisor local y no tiene tenant isolation ni billing.

Los resultados históricos de pruebas se atribuyen exclusivamente a sus commits y workflows de origen. No inferir que se ejecutaron sobre cada commit documental posterior.

---

# CHX-006 — Consola local

Manifestación implementada en rama. Parche de alias específico autorizado incorporado.
Ver docs/MANIFESTATION_REPORT.md. CHX-007 propuesta: revisión humana de interfaz,
rotación explícita y evaluación más amplia. No autorizada ni iniciada. Historia abajo.

# CHX-005 — ejecución supervisada

Autorizada y ejecutada en feat/chx-005-evolucion, sin incorporar candidatos. Ver
docs/EVOLUTION_REPORT.md. CHX-006 propuesta, no autorizada: revisión humana del parche,
evaluación ampliada y eventual incorporación explícita por hash. Historia abajo.

# Fase vigente

CHX-004 autorizada y ejecutada en rama feat/chx-004-memoria. Ver
docs/MEMORY_EFFICIENCY_REPORT.md. CHX-005 solo propuesta en docs/CHX005_PROPOSAL.md,
no autorizada. Las secciones siguientes conservan la historia de fases anteriores.

# Hoja de ruta

## CHX-000 — Fundación

Registro canónico, contratos, políticas denegadas por defecto, estados, suspensión
local, auditoría JSONL, interfaces y CLI. Sin operación autónoma. Consultar el checkpoint
para resultados y bloqueos reales de entrega.

## CHX-001 — GÉNESIS (autorizada y ejecutada en rama)

La orden posterior autorizó adaptación sintética, persistencia local y entrega draft.
GENESIS-0001 se completó con doce resultados; ver docs/GENESIS_REPORT.md. La lista
siguiente conserva el planteo fundacional: PostgreSQL y proveedores reales siguen
pendientes y no se habilitaron en GÉNESIS.

1. Definir una misión sintética sin efectos externos y criterios de aceptación humanos.
2. Diseñar autorización humana verificable, identificadores de concesión, expiración,
   alcance por recurso y revocación; no confiar en permisos suministrados por modelos.
3. Añadir persistencia PostgreSQL aislada con migraciones revisadas y pruebas de
   recuperación; elegir instalación local solo con autorización.
4. Preparar adaptador IA opcional bajo presupuesto explícito y pruebas con proveedor
   simulado, distinguiendo simulación de integración real.
5. Diseñar cancelación persistente, idempotencia y auditoría durable antes de conectar
   un ejecutor. No activar autonomía permanente en esta propuesta.

Las fases posteriores deberán justificar integración real, observabilidad y seguridad
con evidencias. CHX-002 — CUSTODIA fue autorizada y ejecutada en rama dependiente:
ver docs/CUSTODIA_REPORT.md. CHX-POL-001 rige permanentemente desde esa fase.
CHX-003 — CONSCIENCIA queda propuesta y requiere nueva orden; no fue iniciada.
