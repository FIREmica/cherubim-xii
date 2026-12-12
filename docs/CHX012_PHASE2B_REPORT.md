# CHX-012 Fase 2B — inspección local no mutante

## Base, ramas y dependencia

- `origin/main` usado: `d96171d13daa47d4dfe5ed16afa79e68e1c54be5` (ya incluye PR #19).
- PR #20 (`fix/chx-012-sqlite-close-failure`) fue inspeccionada y sigue abierta,
  draft y sin fusionar; HEAD observado `3ca0698285b14a96615c3c82d90954818e6ef4b0`.
- La rama Fase 2B deriva directamente de `origin/main`: no depende de PR #20 y no
  incorpora sus commits. #20 corrige el cierre nativo; esta fase agrega una ruta de
  inspección separada y no altera `close()`.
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
  proyector y ciclo de vida/concurrencia): 31 totales, 30 aprobadas, 1 omitida,
  0 fallidas. La única omisión es la prueba existente que requiere PostgreSQL
  aislado; el symlink temporal sí se probó y pasó.
- `npm run verify`: 301 totales, 291 aprobadas, 10 omitidas, 0 fallidas. Las 10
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

No se creó una PR ni se publicó esta rama. En este repositorio, la PR #19 en borrador
produjo una vista previa automática de Vercel; la integración puede iniciar builds y
deployments ante pushes/PR. La orden de Fase 2B prohíbe desplegar en Vercel y no hay
un mecanismo comprobado para excluir solo esta rama sin cambiar configuración del
proyecto. Por eso el código, pruebas e informe quedan en la rama local únicamente.
La PR #20 no fue alterada y permanece abierta en borrador. `main` no fue modificada.
Para crear la PR solicitada habría que resolver previamente la exclusión segura de
Vercel para esta rama o cambiar expresamente el límite de no despliegue.

## Archivos previstos

- `src/persistence/integrity.ts`
- `src/observability/operation-adapter.ts`
- `tests/integrity-store-readonly.test.ts`
- `tests/observability-operation-adapter.test.ts`
- `docs/CHX012_PHASE2B_REPORT.md`
