# CHX-013 — Programa integrado CHERUBIM-XII / EDEN

**Estado al 19/12/2026:** Fases de producto EDEN y evaluación CHX-014 integradas; CHX-015 en corrección y sincronización; continuidad documental en actualización.
**Main verificada:** `736d7008467ce090105bbb0cf99f157efd4c2ab5`.
**Plan:** [docs/CHX013_PRODUCT_EXPANSION_PLAN.md](docs/CHX013_PRODUCT_EXPANSION_PLAN.md).
**Continuidad:** [docs/CHX013_BASELINE_CONTINUITY.md](docs/CHX013_BASELINE_CONTINUITY.md).

Objetivo: EDEN como experiencia de producto sobre CHERUBIM-XII, reutilizando el core, las doce identidades y los mecanismos de autoridad existentes. Prioridad local-first, determinismo, evidencia reproducible y autonomía supervisada.

## Secuencia aprobada y estado

1. **Fase 0 — plan:** PR #31 fusionada.
2. **Fase 1 — continuidad verificable:** PR #33 fusionada como baseline del 17/12; actualización al estado del 19/12 en revisión documental independiente.
3. **Fase 2 — EDEN product contract:** PR #34 fusionada.
4. **Fase 3 — mission-to-delivery:** PR #35 y PR #36 fusionadas. La revisión posterior detectó un JSDoc público en inglés; su corrección documental se tramita en PR #40.
5. **Fase 4 — product console:** PR #37 fusionada.
6. **Fase 5 — collective intelligence evaluation:** PR #38 fusionada. Benchmark determinista/offline; no demuestra superioridad colectiva general ni autoriza inferencia.
7. **Fase 6 — provider routing:** PR #39 abierta; requiere sincronización con el main actual y corrección del rechazo de todo `127.0.0.0/8` en endpoints remotos.
8. **Fase 7 — mission economy:** pendiente; iniciar en rama independiente solo después de fusionar CHX-015.
9. **Fase 8 — supervised self-development:** pendiente; sin autoaplicación, auto-merge ni ejecución de código no confiable en el host.
10. **Fase 9 — hybrid readiness:** pendiente; diseño y pruebas de aislamiento antes de cualquier cloud runtime.

Cada entrega conserva rama y PR independientes desde el último `main` aprobado. La autorización de desarrollo no elimina los controles de seguridad ni habilita gasto de inferencia, proveedores reales, secretos, servicios persistentes o cambios de producción. No hay auto-merge ni autoaprobación por agentes.

## Baseline actual

CHX-012 permanece en observabilidad parcial y `structural-only`; la muestra de recursos es puntual, de proceso e `unverified`. Cola, contabilidad Conscience y vista de consola continúan excluidas. CHX-011 no proporciona sandbox de sistema operativo. EDEN es single-supervisor local y no tiene tenant isolation ni billing. No duplicar runtime, scheduler, cola ni memoria.

La evidencia de PR #30 informa 318 pruebas (308 aprobadas, 10 omitidas por PostgreSQL aislado, 0 fallidas) y GitHub Actions exitoso sobre el head de esa PR. No afirmar que esas pruebas se ejecutaron sobre cada commit documental posterior.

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
