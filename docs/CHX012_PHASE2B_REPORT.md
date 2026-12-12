# CHX-012 Fase 2B — inspección local no mutante

## Base, ramas y dependencia

- `origin/main` usado tras actualizar la rama: `ca207ff50b21c742b279bbe5c2b2ed7587aeaca1`.
  Incluye los merges de PR #19 y #20.
- PR #20 (`fix/chx-012-sqlite-close-failure`) fue verificada como fusionada antes
  de rebasar. Esta fase conserva la ruta separada de inspección y no altera `close()`.
- La rama de trabajo deriva ahora de la `main` actualizada; el commit de Fase 2B fue
  rebasado localmente. No se modificó `main` ni se reescribió historial remoto.
- Se comprobó espacio antes de crear el worktree: C: 3,54 GB libres, E: 408,33 GB.
  Las dependencias ya existían; no se instaló ni copió el repositorio. El worktree usa
  los objetos Git compartidos y un junction a `node_modules` existente.

## Contrato de `IntegrityStore.inspectReadonly(id)`

- Solo considera bases `SQLiteStore` que pertenezcan a la implementación registrada
  de lectura directa `SELECT`. Otros stores devuelven `unknown/unsupported-base`.
- Lee dos veces los bytes de la referencia (antes y después de una lectura SQLite)
  y rechaza con `indeterminate` si la referencia cambió durante la operación.
- Rechaza enlaces simbólicos/directorios de referencia no regulares, valida esquema
  exacto, checksum local, contexto, `documentId`, puntos de revisión y formato SHA-256.
- Una referencia `prepared` se devuelve como `indeterminate/prepared-transaction`.
  Ausencia, cuarentena, JSON/esquema/checksum inválidos, revisión/hash discrepantes,
  error de SQLite o instancia cerrada producen `unknown` con motivo específico.
- Un par documento/referencia que coincide devuelve `consistent`, pero conserva
  `integrity: unverified` y `trustBoundary: structural-only`: el checksum es local y
  no sustituye firma o ancla criptográfica independiente.
- La observación no llama a `recover`, `writeReference`, `transact`, `reconcile` ni
  métodos de cola/MANDATUM. Los métodos existentes conservan su comportamiento.
- `observeOperationDocument()` usa esta ruta para `IntegrityStore`; no llama a su
  `read()` de recuperación. Con datos concordantes produce reporte incompleto y
  fuente `unverified`; casos desconocidos/indeterminados no producen estado sano.

## Rutas excluidas detectadas

- `IntegrityStore.read()`, `inspect()`, `reference()` y `checkSnapshotRows()` llegan a
  `recover()`; este puede escribir referencias y conciliar la fase preparada.
- `OperationQueue.snapshot()` delega en `store.read()`. `claim()` también lee antes
  de escribir. No se llaman desde el inspector.
- `Mandatum.view()` y `authorityView()` usan `IntegrityStore.read()`; las rutas de
  vista de EDEN también consultan ese store y algunas pueden comprobar paradas. No se
  usan para observabilidad.
- `SQLiteStore.inspect()` inicia `BEGIN IMMEDIATE` y entrega un callback arbitrario;
  no se usa. `SQLiteStore.readSQLiteDocument` es la ruta específica de `SELECT`.
- Ninguna lectura aquí evalúa o activa EDEN-0001, workers, proveedores o inferencia.

## Evidencia y resultados

Todas las bases son temporales. La prueba concordante compara SHA-256 del archivo
SQLite, hashes de referencia, revisión y hash del estado antes/después; espías de
`recover`, `writeReference` y `transact` permanecen en cero. Casos `prepared`, falta,
alteración, esquema/contexto/id inválidos, revisión/hash discrepantes, symlink,
concurrencia local con un segundo store, cierre SQLite, proxy y objeto falso se
rechazan como `unknown` o `indeterminate`.

Validación ejecutada en este worktree:

- `npm run build`: correcto.
- Pruebas focalizadas (`integrity-store-readonly`, `integrity-store`, adaptador,
  proyector y ciclo de vida/concurrencia): 32 totales, 31 aprobadas, 1 omitida,
  0 fallidas. La única omisión es la prueba existente que requiere PostgreSQL
  aislado; el symlink temporal sí se probó y pasó.
- `npm run verify` sobre la base actualizada: 302 totales, 292 aprobadas, 10 omitidas, 0 fallidas. Las 10
  omisiones requieren PostgreSQL local aislado; no se inició ni conectó.
- `git diff --check`: correcto.
- No se ejecutó `npm ci` ni `npm audit`: las dependencias ya estaban disponibles y
  no cambiaron.

La prueba concordante dejó iguales (aserciones antes/después aprobadas) el SHA-256
del archivo SQLite, el mapa de SHA-256 de referencias, revisión/hash y contenido de
estado; los contadores de llamadas a `recover`, `writeReference` y `transact` fueron
cero. No se guardaron valores de hashes temporales porque se regeneran en cada
ejecución; las aserciones reproducibles verifican igualdad exacta.

## Límites abiertos

- No hay snapshot transaccional conjunta entre la fila SQLite y el archivo de
  referencia. La lectura doble de referencia y la comparación de punto detectan
  cambios observados; una carrera ambigua se clasifica `indeterminate`. No se afirma
  frescura global ni snapshot de múltiples documentos.
- El checksum de referencia es una suma estructural local, no una firma. Por ello
  nunca se informa `verified` ni se acredita una autoridad independiente.
- El soporte está limitado a `SQLiteStore`; PostgreSQL y otros `DocumentStore` quedan
  fuera de esta fase.
- El control de enlaces comprueba atributos antes y después de leer; no constituye
  una garantía frente a un atacante del sistema operativo que reemplace rutas con
  carreras de filesystem.

## Entrega remota bloqueada por no despliegue

No se creó una PR ni se publicó esta rama. En este repositorio, una vista previa de
Vercel fue observada para la PR #19; la configuración existente no contiene una
exclusión por rama y la integración puede iniciar builds/deployments ante pushes/PR.
La orden de Fase 2B prohíbe desplegar en Vercel y no se comprobó un mecanismo para
excluir solo esta rama sin cambiar la configuración del proyecto. El código,
pruebas e informe quedan en la rama local. PR #20 está fusionada; `main` no fue
modificada por esta tarea. La publicación de una PR queda bloqueada hasta resolver
una exclusión segura de Vercel o cambiar expresamente ese límite.

## Archivos previstos

- `src/persistence/integrity.ts`
- `src/observability/operation-adapter.ts`
- `tests/integrity-store-readonly.test.ts`
- `tests/observability-operation-adapter.test.ts`
- `docs/CHX012_PHASE2B_REPORT.md`

## Identificación final tras rebase

- Rama: `feat/chx-012-phase2b-integrity-readonly`
- Commit local: `de56234f95c0a06561facdf9affce74ca021df25`
- Base: `ca207ff50b21c742b279bbe5c2b2ed7587aeaca1`
