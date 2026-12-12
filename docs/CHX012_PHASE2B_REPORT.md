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

## Protección de previews y entrega

El complemento de Vercel documenta `git.deploymentEnabled` como mapa de ramas a
booleanos: una rama con `false` no dispara despliegues automáticos y las ramas no
enumeradas conservan el valor predeterminado habilitado. Se agregó una regla exacta
para `feat/chx-012-phase2b-integrity-readonly` en `vercel.json`; no cambia la regla de
`main` ni otras ramas. Esto evita tener que desconectar el repositorio o cambiar la
configuración global del proyecto.

La documentación de Vercel se consultó mediante el complemento. Tras publicar la
rama y abrir la PR #21, `list_deployments` para el proyecto `cherubim-xii` y la rama
exacta devolvió cero deployments. PR #21 se fusionó el 12 de diciembre de 2026; su
merge commit es `ed7ce7e0bcc1ea11ab971f5f5e4d2f602fde8756`. PR #20 también estaba
fusionada en la base.

Después del merge, Vercel creó automáticamente para `main`/`ed7ce7e` el deployment
`dpl_C1cmhopZmiwanRuLBNnHRMeRAAiC`, con target `production` y estado `READY`. No se
ejecutó un deployment manual. El check combinado de GitHub mostró Vercel `success`,
pero no hubo workflow de GitHub Actions para esta PR: el filtro existente no incluía
los archivos `src/persistence/integrity.ts`, `src/observability/**` ni sus pruebas.
La suite y compilación descritas arriba son validación local del mismo árbol de
archivos que quedó en `main`; no deben presentarse como CI remota.

La rama de Fase 2B no modificó `main` directamente; el cambio se integró mediante
PR. El deployment automático a `production` es un efecto de la integración de Vercel,
no una acción manual de este trabajo.

## Archivos previstos

- `src/persistence/integrity.ts`
- `src/observability/operation-adapter.ts`
- `tests/integrity-store-readonly.test.ts`
- `tests/observability-operation-adapter.test.ts`
- `docs/CHX012_PHASE2B_REPORT.md`
- `vercel.json` (exclusión automática de despliegue para esta rama solamente)

## Identificación final tras rebase

- Rama integrada: `feat/chx-012-phase2b-integrity-readonly`
- HEAD de PR: `48a93273b97d740e20c19aee8f0bda7d4a56b761`
- Merge en main: `ed7ce7e0bcc1ea11ab971f5f5e4d2f602fde8756`
- Base: `ca207ff50b21c742b279bbe5c2b2ed7587aeaca1`
- PR fusionada: https://github.com/FIREmica/cherubim-xii/pull/21
