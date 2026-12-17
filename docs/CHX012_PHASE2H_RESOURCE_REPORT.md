# CHX-012 Fase 2H — captura puntual de recursos del proceso local

**Estado:** adaptador integrado en `main` por PR #30 (`085df3bd9139876edfe69f5a175dedecf685128f`). Esta fase no incorporó una vista de consola; esa interfaz se registra separadamente en el informe 2I.
**Base de desarrollo:** `main` en `3a88d4f9ca3b33bd82e87628540a8677de03d07b`.
**Rama de desarrollo:** `feat/chx-012-phase2h-process-resources`.

## Alcance

`observeLocalProcessResources()` toma una única muestra del proceso Node que ya ejecuta el llamador: CPU acumulada de usuario/sistema y memoria RSS. La función no consulta PID, entorno, consola, workers, cola, archivos, bases de datos, red ni proveedores. No inicia proceso ni servicio. Su ejecución es explícita y bajo demanda.

La observación produce una proyección limitada a una fuente y una muestra de alcance `process`. La integridad se marca `unverified`; el límite de confianza sigue siendo `structural-only`. No se presenta como muestra de misión, tarea o del sistema anfitrión completo.

## Protección y pruebas

- ID de snapshot validado con lista permitida; valores de métricas se validan mediante el proyector existente.
- Fallos de captura o proyección devuelven `unknown/sample-failed`.
- La prueba verifica un solo recurso, ausencia de campos de misión/evento/contabilidad y que no se expone PID.
- No se conecta a `ConsoleOperation.view()`, no crea timer, endpoint ni persistencia.

## Límites

- CPU son contadores acumulados del proceso desde su inicio; no son porcentaje ni consumo de una misión.
- La captura cercana en el tiempo de CPU y RSS no es una medición atómica.
- El hash de la fuente y el proyector no autentican el origen ni protegen contra un administrador local.
- El adaptador no justifica integrar las rutas actuales de consola, cola o contabilidad. Permanecen excluidas y `unknown`.
- La fuente de recursos no implica snapshot multifuente, alertas, exportación verificable o integración con UI.

## Verificación

- `npm run verify`: 318 pruebas; 308 aprobadas, 10 omitidas por requerir PostgreSQL aislado, 0 fallidas.
- Las pruebas incluyen dos casos focalizados del adaptador de recursos.
- No se iniciaron workers, EDEN-0001, inferencia, servicios ni despliegues.
