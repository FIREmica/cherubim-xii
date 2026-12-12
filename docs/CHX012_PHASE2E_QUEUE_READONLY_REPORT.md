# CHX-012 Fase 2E — exclusión segura de OperationQueue

## Continuidad y alcance

- Base verificada: `main` en `dbc071e32fc3fbec0820ed6c4dbf3c5af5d47638`, que incluye
  la PR #26 de continuidad.
- Rama aislada: `feat/chx-012-phase2e-queue-audit-readonly`.
- Esta entrega no integra la cola en observabilidad. Hace explícito y prueba el
  rechazo de objetos `OperationQueue` como capacidades de lectura.

## Riesgo y decisión

`OperationQueue.snapshot()` llama a `this.store.read(id)`. Cuando el store es un
`IntegrityStore`, `read()` usa `base.inspect()` y ejecuta `recover()`. Con una
referencia en estado `prepared`, esa recuperación puede escribir la referencia y
reconciliar el documento. Por eso el nombre `snapshot()` no demuestra que sea una
lectura no mutante y no debe usarse para observabilidad.

El adaptador acepta solo las capacidades `SQLiteStore` e `IntegrityStore` registradas
en mapas débiles privados. Un objeto con forma de cola no está registrado y produce
`unknown/unsupported-store`; la función no consulta propiedades `snapshot` ni `read`.
La prueba nueva usa getters adversariales para comprobar cero accesos y cero llamadas.

La cola permanece sin interpretación semántica y fuera del snapshot CHX-012. Para
integrarla haría falta una capacidad dedicada que devuelva estado validado sin pasar
por `read()`, con evidencia transaccional suficiente para la referencia de integridad.
Si no puede construirse y probarse esa capacidad, la cola debe seguir como `unknown`.

## Pruebas y límites

- La nueva prueba usa un objeto falso con getters y función `snapshot()` hostiles; no
  crea una cola operativa ni inicializa una base de datos.
- La prueba verifica resultado `unknown/unsupported-store`, cero accesos a getters,
  cero llamadas a `snapshot()` y cero invocaciones de lectura.
- Las demás pruebas de CHX-012 usan únicamente SQLite temporal y los fixtures
  existentes. No se conectó PostgreSQL ni producción.
- No se inició ningún worker persistente, EDEN-0001 o inferencia.
- Este cambio protege la frontera de la observabilidad; no altera el comportamiento
  operativo existente de `OperationQueue.snapshot()`.

## Validación

- `npm run build`: correcto.
- Prueba focalizada `observability-operation-adapter.test.js`: 5 totales, 5
  aprobadas, 0 omitidas, 0 fallidas.
- `npm run verify`: correcto; 314 totales, 304 aprobadas, 10 omitidas, 0 fallidas.
  Las diez omisiones requieren PostgreSQL aislado, que no se inició.
- `git diff --check`: correcto; JSON de continuidad parseado correctamente.
- No cambiaron dependencias; no se instalaron paquetes.
- Las pruebas con procesos/colas usan fixtures deterministas temporales; no se dejó
  ningún worker o servicio persistente iniciado.

El resultado demuestra que el adaptador rechaza objetos con forma de cola sin
sondear getters ni ejecutar `snapshot()`. No demuestra una capacidad observacional
segura para la cola ni una snapshot multifuente.
