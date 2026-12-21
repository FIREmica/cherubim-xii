# CHX-013 — Programa integrado CHERUBIM-XII / EDEN

**Corte de auditoría:** 21/12/2026 sobre `main` `2936ce7cfc90ecc8a86cfa24c408f0416d7a205a`.
**Estado:** PR #42–#47 integradas; PR #47 incorporó únicamente el brief y la reconciliación documental de CHX-016. La implementación funcional continúa en la PR #48, en borrador, pendiente de código, pruebas y revisión exacta.
**Continuidad:** [docs/CHX013_BASELINE_CONTINUITY.md](docs/CHX013_BASELINE_CONTINUITY.md) y [docs/CONTINUITY_CURRENT.json](docs/CONTINUITY_CURRENT.json).
**Naturaleza del registro:** snapshot fechado; GitHub `main` y la colección de PR abiertas son la autoridad para el estado vivo. Revalidar SHA antes de cada integración.

## Secuencia aprobada y estado

1. **Fase 0 — plan:** PR #31 fusionada.
2. **Fase 1 — continuidad verificable:** PR #33, #41, #43 y #45 integradas; esta actualización cierra la reconciliación posterior a #45.
3. **Fase 2 — EDEN product contract:** PR #34 fusionada.
4. **Fase 3 — mission-to-delivery:** PR #35 y #36 fusionadas; PR #40 corrigió el JSDoc público.
5. **Fase 4 — product console:** PR #37 fusionada.
6. **Fase 5 — collective intelligence evaluation:** PR #38 fusionada. Benchmark determinista/offline; no demuestra superioridad colectiva general ni autoriza inferencia.
7. **Fase 6 — provider routing:** PR #39 integró el router; #42 cubrió IPv4 loopback y #44 normalizó hostnames absolutos `localhost` (incluido punto DNS final), con rechazo remoto y permiso local probado. Integrada.
8. **Fase 7 — mission economy:** PR #47 integrada en `2936ce7cfc90ecc8a86cfa24c408f0416d7a205a` con alcance exclusivamente documental (brief y reconciliación). La implementación funcional continúa en la PR #48 (`feat/chx016-mission-economy-implementation`), creada desde ese `main`; código, pruebas deterministas y revisión independiente siguen pendientes. Reutilizar ledger y recibos existentes; distinguir estimación, reserva, consumo medido y desconocido; no crear presupuesto operativo.
9. **Fase 8 — supervised self-development:** pendiente; sin autoaplicación, auto-merge ni ejecución de código no confiable en el host.
10. **Fase 9 — hybrid readiness:** pendiente; diseño y pruebas de aislamiento antes de cualquier cloud runtime.

## Entregas integradas al corte

- **#42:** integrada; protección IPv4 loopback.
- **#43:** integrada; autoridad normativa y continuidad.
- **#44:** integrada; normalización de `localhost` absoluto y regresiones.
- **#45:** integrada; reconciliación de continuidad y roadmap posterior a #44.
- **#46:** integrada; reconciliación del snapshot posterior a #45.
- **#47:** integrada; brief y reconciliación documental de CHX-016, sin cambios de runtime ni implementación funcional.

La lista anterior es histórica al corte de este documento; consultar GitHub para PR abiertas actuales.

Cada entrega conserva rama y PR independientes desde el último main aprobado. No escribir directamente en main. La fusión requiere diff completo actualizado, CI requerido verde sobre el head exacto y revisiones bloqueantes resueltas. Los despliegues automáticos autorizados derivados de fusiones aprobadas pueden ocurrir; no realizar despliegues manuales. No activar inferencia/proveedores, workers o servicios persistentes, presupuesto/gastos, grants ni secretos. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.

## Baseline y garantías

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
