# CHX-013 — Programa integrado CHERUBIM-XII / EDEN

**Estado:** plan aprobado e integrado en PR #31; Fase 1 de continuidad documental en revisión.  
**Main al corte:** `70948f9fc6e8cc12236cd145402e2d183d8a44a6`.  
**Plan:** [docs/CHX013_PRODUCT_EXPANSION_PLAN.md](docs/CHX013_PRODUCT_EXPANSION_PLAN.md).  
**Continuidad:** [docs/CHX013_BASELINE_CONTINUITY.md](docs/CHX013_BASELINE_CONTINUITY.md).

Objetivo: EDEN como experiencia de producto sobre CHERUBIM-XII, reutilizando el core, las doce identidades y los mecanismos de autoridad existentes. Prioridad local-first, determinismo, evidencia reproducible y autonomía supervisada.

## Secuencia aprobada

1. **Fase 0 — plan:** PR #31 fusionada.
2. **Fase 1 — continuidad verificable:** rama `docs/chx013-baseline-continuity`; actualización documental y baseline post-PR #30.
3. **Fase 2 — EDEN product contract:** contratos de perfiles, departamentos, roles organizacionales, misiones y entregables.
4. **Fase 3 — mission-to-delivery:** flujo vertical local y determinista.
5. **Fase 4 — product console:** integración del flujo en la consola existente.
6. **Fase 5 — collective intelligence evaluation:** benchmark offline; sin inferencia real.
7. **Fase 6 — provider routing:** abstracción con mocks; sin llamadas externas.
8. **Fase 7 — mission economy:** recibos válidos, conciliación y coste desconocido cuando falte evidencia.
9. **Fase 8 — supervised self-development:** candidato, diff, análisis y pruebas en aislamiento aprobado; revisión y publicación manual.
10. **Fase 9 — hybrid readiness:** threat model, identidad, aislamiento, custodia, backup/restore y respuesta a incidentes; no habilita cloud runtime.

El titular autorizó el desarrollo de las fases siguientes dentro de este plan. Cada fase requiere rama y PR independientes desde el último `main` aprobado, alcance limitado, criterios de salida y reporte honesto de pruebas. La autorización no elimina controles de seguridad ni concede por sí sola gasto de inferencia, acceso a secretos, proveedores reales, despliegues, cambios de claves/mandatos o activación de servicios persistentes.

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
