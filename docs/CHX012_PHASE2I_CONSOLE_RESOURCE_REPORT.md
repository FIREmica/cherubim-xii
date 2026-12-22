# CHX-012 Fase 2I — vista independiente de recursos locales

**Estado:** PR #32 en borrador; CI y Preview remotos aprobados para el commit de implementación.
**Base:** `main` en `085df3bd9139876edfe69f5a175dedecf685128f` (merge de PR #30).
**Rama:** `feat/chx-012-phase2i-process-resource-view`.

## Alcance

- Añade la página local `/observability` y un enlace desde la consola.
- La página inicia una sesión con el rol existente de observador y solicita una muestra solo al pulsar “Tomar una muestra”. No llama a `/api/state`.
- `GET /api/observability/resources` exige una sesión válida y llama exclusivamente al adaptador puntual de recursos del proceso actual.
- La respuesta tiene `Cache-Control: no-store`; no incluye PID, entorno, datos de misión, cola, worker ni contabilidad.
- El cierre de sesión utiliza el endpoint y token CSRF existentes. La API de muestra es GET y no modifica estado.

## Límites de confianza

- CPU es tiempo acumulado del proceso desde su inicio; RSS es memoria residente en el momento de la captura. No son métricas de misión ni porcentajes.
- La captura de CPU y RSS no es atómica y se etiqueta `unverified` con `trustBoundary: structural-only`.
- La página puede consultarse sin autenticación, pero no devuelve métricas hasta que el API valida la cookie de sesión.
- No existe refresco automático, timer, persistencia, alerta, exportación ni snapshot multifuente.
- `OperationQueue.snapshot()`, `Conscience.report/evidence` y `ConsoleOperation.view()` permanecen fuera de la proyección.

## Pruebas

- La prueba HTTP verifica que el API niega sesiones ausentes y vencidas, y que la sesión de observador obtiene únicamente una muestra de recursos.
- La prueba de interfaz verifica autenticación de observador, captura explícita, cierre de sesión, adaptación móvil y ausencia de solicitudes a `/api/state`.
- `npm run verify`: 319 pruebas; 309 aprobadas, 10 omitidas por requerir PostgreSQL aislado, 0 fallidas.
- Resultado Playwright focalizado: 1/1 aprobado en `observability.spec.mjs`.
- GitHub Actions: `success` en PR #32, run `49969615600`, HEAD `e9b304b93fe8ae970d0f095e4790870eed3b486d`.
- Vercel Preview: `READY`, creado automáticamente; no hubo despliegue manual.

## Seguridad y operación

No se inicia worker, EDEN-0001, inferencia, servicio persistente ni despliegue manual. El API no usa `ConsoleService.state()` ni construye una vista de la operación. La página queda local a la consola existente; no se añadió una ruta de Vercel ni un servicio web nuevo.
