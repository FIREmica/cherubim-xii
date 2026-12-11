# CHX-012 — Informe de Fase 1: prototipo offline de solo lectura

**Estado:** IMPLEMENTACIÓN DE PROTOTIPO AISLADO — no integrado en runtime.  
**Rama:** `feat/chx-012-observability-prototype`.  
**Base:** `research/chx-012-observability-governance` (que parte de main `0b38acea`).  
**Alcance:** tipos, validación estructural, proyección determinista y pruebas con fixtures.

## Implementado

- Módulo puro `src/observability/projection.ts`.
- Snapshot acotado y tipado para fuentes, misiones, eventos, contabilidad y muestras de recursos.
- Referencias de procedencia obligatorias y rechazo de fuentes desconocidas.
- Listas allowlist de estados/categorías; campos extra y texto libre son rechazados.
- Agregados de misiones/eventos y mediciones de recursos observados.
- Separación entre tokens reservados, uso respaldado por recibo marcado como validado e indeterminado.
- Los valores ausentes se proyectan como `null`, no como cero.
- Alertas deterministas informativas; fuente fallida o evento de integridad rechazado bloquea la calidad de la proyección.
- Hash de snapshot y de reporte para comprobar consistencia/reproducibilidad del contenido proyectado.

## Fronteras y limitaciones

- El módulo no abre archivos, SQLite, PostgreSQL, red, procesos, proveedores ni modelos.
- No escribe en ningún almacén y no modifica misiones, mandatos, grants, leases, fences, eventos ni claves.
- No tiene CLI ni conexión a la consola: requiere un snapshot construido por un adaptador futuro y separado.
- `trustBoundary: structural-only` es deliberado. Esta fase valida estructura y deriva una proyección reproducible; **no verifica firmas, certificados, anclas externas ni la veracidad de la aserción `source.integrity`**.
- La etiqueta `usage.state = verified` debe proceder de un adaptador que haya ejecutado el verificador contable existente. El prototipo no la autentica por sí mismo.
- Las cadenas hash producidas aquí no constituyen firma, protección contra reescritura de un dueño del sistema ni anclaje remoto.
- Los fixtures son sintéticos y no representan una telemetría real de los doce agentes.

## Pruebas agregadas

Los tests cubren determinismo, no mutación del snapshot, procedencia, rechazo de campos no allowlisted, tokens desconocidos, contabilidad indeterminada, métricas de recursos parciales, fallos de integridad, conjuntos vacíos, estados contradictorios y desbordamiento aritmético.

**Validación local realizada el 2026-12-11 en Windows:** Node v24.15.0; `npm run build` correcto; suite focalizada 7/7 antes del endurecimiento; después del endurecimiento `npm run verify`: 286 tests, 276 aprobados, 0 fallidos, 10 omitidos (integraciones PostgreSQL aisladas no configuradas), código de salida 0. No se instalaron dependencias. Se utilizó un worktree detached y un junction temporal hacia los `node_modules` existentes; el checkout principal no se modificó.

## Próxima autorización necesaria

La Fase 2 requeriría un adaptador de solo lectura sobre snapshots validados por IntegrityStore/Conscience/Queue/MANDATUM y pruebas que demuestren que las consultas no alteran revisiones ni hashes. No se incluye en este cambio.
