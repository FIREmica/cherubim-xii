# CHX-012 Fase 2A — informe de observabilidad y auditoría SQLite

## Base y alcance

- Repositorio: `FIREmica/cherubim-xii`.
- Base PR #19 / `origin/main`: `b6c3888544e1fba718d9380a3c240f6ce368de29`;
  contiene los merges de PR #17 y #18.
- Rama de trabajo: `feat/chx-012-phase2a-readonly-adapters`.
- El adaptador solo admite por identidad de instancia un `SQLiteStore` creado por
  este módulo (capacidad en `WeakMap`; proxies, objetos falsos y wrappers se rechazan).
  La lectura usa una función capturada que ejecuta únicamente el `SELECT` previsto,
  sin despachar a un método `read` reemplazable. Cada resultado conserva
  `status: unknown`; si existe una fila, la proyección reutiliza `projectSnapshot()`
  con integridad `unknown` y `trustBoundary: structural-only`.
- No interpreta eventos, mandatos, colas, leases o contabilidad. No conecta fuentes
  operativas envueltas por `IntegrityStore`, PostgreSQL o servicios.

## Hallazgos de concurrencia

- `Serial` usa un mapa estático de promesas indexado por ruta normalizada. Serializa
  operaciones entre instancias `SQLiteStore` dentro de este proceso. No coordina
  procesos distintos.
- SQLite aplica bloqueos entre procesos. Una prueba con un proceso Node separado
  abrió `BEGIN IMMEDIATE`, cambió una fila sin confirmar y mantuvo el lock. Durante
  ese intervalo, una lectura local obtuvo la revisión/estado previamente confirmados
  (revisión 1, versión 1), no los bytes no confirmados. La escritura local concurrente
  esperó el `busy_timeout=5000` y falló con `errcode=5` (`SQLITE_BUSY`); después, al
  confirmar el proceso externo, una lectura obtuvo revisión 2 / versión 2.
- Dos instancias locales abiertas en la misma ruta realizaron lecturas concurrentes
  y dos transacciones de escritura. La serialización por ruta produjo revisiones 2 y
  3, cada una ligada al estado de la misma fila; 20 lecturas concurrentes observaron
  pares revisión/estado coherentes.
- La garantía probada es de una fila/documento por `SELECT`. No se afirma una
  instantánea coherente entre varias lecturas independientes o múltiples documentos.
  `snapshotDocuments()` usa una transacción SQLite de lectura para su recorrido, pero
  `IntegrityStore.checkSnapshotRows()` puede reconciliar/escribir y esa ruta no está
  integrada ni se certifica aquí como inspección no mutante.

## Ciclo de vida

- `SQLiteStore` registra el cierre en un `WeakSet`, expone `isClosed`, serializa el cierre con las operaciones y
  hace `close()` idempotente. Una operación encolada antes del cierre termina primero;
  llamadas posteriores a lectura, inspección, snapshot y transacción fallan con
  `SQLiteStore is closed`.
- Probado: lectura concurrente que se encola antes del cierre; cierre simultáneo con
  transacción activa; dos `close()` simultáneos; cierre independiente de dos
  instancias sobre la misma ruta; lectura desde la instancia restante; reapertura y
  lectura de la base temporal después del cierre.
- Un error de almacenamiento sigue siendo error. El adaptador captura errores de
  lectura, incluidos store cerrado, y devuelve `{status: unknown, report: null}`.
  Proxy con getter hostil y objeto inválido también terminan como `unknown` sin
  escapar una excepción desde la comprobación de tipo.
- `close()` no cancela una operación que ya está ejecutándose: espera su turno en la
  cola serial. Esto se verificó para lectura y transacción. No se prueba terminación
  abrupta del proceso ni corrupción del archivo.
- Seguimiento de robustez: el cierre marca la instancia como no disponible antes de
  llamar al cierre nativo. Si este falla, las lecturas y escrituras siguen bloqueadas;
  una llamada explícita posterior a `close()` puede reintentar liberar el recurso.
  La prueba de fallo simulado se incorpora en la PR correctiva y queda pendiente de CI.

## Auditoría de efectos del adaptador

- La ruta admitida usa solo la capacidad de lectura capturada, que ejecuta
  `SELECT revision,body`. Un `read()` de instancia adversarial que intentaría llamar
  a `transact()` no es invocado; el spy de escrituras queda en cero. Antes/después se
  comparan SHA-256 del archivo SQLite, revisión y hash canónico del estado y
  permanecen iguales.
- `IntegrityStore.read/inspect/reference/reconcile` pueden llamar a `recover()` y
  escribir referencias. El adaptador rechaza ese wrapper antes de leerlo; un spy
  demuestra que su `read()` no se llama.
- Construir `SQLiteStore` crea directorios/tablas y cambia PRAGMAs; el adaptador no
  construye stores. La fuente de prueba ya inicializada se conserva en almacenamiento
  temporal.
- Las filas ausentes no se convierten en reportes saludables vacíos. Estados
  contradictorios o marcados como pendientes se dejan sin interpretar; una fila
  existente permanece `unknown` e incompleta.

## Evidencia reproducible

```text
npm run build
node --test dist/tests/observability-projection.test.js dist/tests/observability-operation-adapter.test.js dist/tests/sqlite-lifecycle-concurrency.test.js
npm run verify
git diff --check
```

Base de todas las pruebas: bases SQLite dentro de directorios temporales. El único
writer externo es un proceso Node hijo contra una base temporal dedicada. No se
inició PostgreSQL, worker, servicio persistente o inferencia; no se instalaron
dependencias.

## Resultados de validación

- `npm run build`: correcto.
- Pruebas focalizadas (proyector, adaptador y ciclo de vida/concurrencia): 18 totales,
  18 aprobadas, 0 omitidas y 0 fallidas.
- `npm run verify`: 294 totales, 284 aprobadas, 10 omitidas y 0 fallidas.
- Las 10 omitidas son las pruebas PostgreSQL que exigen el clúster local aislado;
  se dejaron omitidas intencionalmente y no se inició ni conectó ese servicio.
- `git diff --check`: sin errores.
- Dependencias sin cambios; no se ejecutó `npm audit`.

## Archivos de esta PR

- `src/persistence/store.ts`: estado de ciclo de vida y cierre idempotente.
- `src/observability/operation-adapter.ts`: uso de capacidad de lectura registrada y
  manejo de errores fail-closed.
- `tests/sqlite-lifecycle-concurrency.test.ts`: concurrencia y ciclo de vida.
- `tests/observability-operation-adapter.test.ts`: stores cerrados, proxies y objetos
  inválidos.
- `docs/CHX012_PHASE2A_REPORT.md`: este informe.

La evidencia no prueba una snapshot multifuente, integridad criptográfica,
disponibilidad frente a escritores externos, ni corrección de todos los modos de
fallo del sistema operativo. La fuente observada sigue sin certificación semántica y
criptográfica; no elevar a `verified` ni ampliar la integración sin mecanismos
independientes demostrables.


## Corrección posterior — cierre nativo fallido

La PR correctiva separada añade un estado terminal fail-closed ante excepciones de `DatabaseSync.close()`, conserva el rechazo de operaciones y permite reintentar explícitamente el cierre nativo. Añade una prueba de fallo simulado y reintento. Sus resultados de compilación y suite deben tomarse del CI de esa PR; no se atribuyen aquí resultados todavía no ejecutados.
