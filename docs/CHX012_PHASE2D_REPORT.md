# CHX-012 Fase 2D — observación de auditoría MANDATUM

## Base y alcance

- Base inicial de la fase: `aa4e152ebfc24701c538470bf7131c1886c59988` (PR #23).
- Rama de implementación: `feat/chx-012-phase2d-mandatum-readonly`; endurecimiento
  adicional integrado mediante PR #25.
- Estado actual: PR #23, #24 y #25 integradas en `main`, SHA
  `abf60e6baf8831b91726b43bbee2d0604ba19d43`.
- Fuente: documento firmado `console-mandatum` de una instancia MANDATUM ya construida.
- No se construye la instancia durante la observación; solo su capacidad registrada
  `readMandatumReadonly()` puede abrir la ruta.

## Dependencias y rutas auditadas

- `Mandatum.view()` y `authorityView()` usan `IntegrityStore.read()`, que llama a
  `recover()` y puede escribir/reconciliar. Se excluyen.
- `OperationQueue.snapshot()` también delega en `DocumentStore.read()` y por eso no
  se usa ni se interpreta semánticamente en esta fase.
- `IntegrityStore.inspectReadonly()` / `inspectIntegrityDocument()` valida en lectura
  la referencia, la fila SQLite, revisión y hash. Rechaza referencia preparada,
  cambio concurrente, ausencia, inconsistencia y errores como `unknown` o
  `indeterminate`; no invoca recuperación.
- La lectura valida el sobre MANDATUM con `load()`, `verifyMandatum()` y
  `validateAuthority()`. Estas funciones comprueban firmas/cadenas con las claves
  públicas suministradas al objeto; no escriben. El resultado dice
  `valid-under-supplied-keys`, sin afirmar anclaje independiente.
- Corrección de endurecimiento: la capacidad capturada ya no despacha a `this.load()`;
  usa un validador puro con las claves capturadas al construir la instancia. Un spy
  sobre el método de instancia `load` confirma que no se invoca durante la inspección.
- No se llaman `apply`, `update`, `authorizeEden`, `advanceEden`, `prepareEden`,
  `refreshEden`, ni vistas operativas. No se inicia EDEN, worker, servicio ni inferencia.

## Adaptador

- `observeMandatumAudit()` reutiliza `projectSnapshot()` y agrega categorías
  explícitas para las acciones MANDATUM, sin reinterpretarlas como eventos de cola o
  misiones. Conserva los eventos firmados como procedencia y usa su hash como
  `evidenceHash`.
- La fuente se mantiene `integrity: unverified`, `trustBoundary: structural-only` y
  `status: unknown/unverified-anchor`: las claves públicas suministradas no están
  autenticadas aquí por un ancla externa.
- Sin documento, ledger, tipo soportado, integridad consistente o lectura válida, no
  se emite estado saludable. Una referencia preparada es `indeterminate`.

## Validación

Las pruebas usan exclusivamente SQLite temporal. Espías sobre `Mandatum` y
`IntegrityStore` verifican cero llamadas a métodos operativos, `read()`, transacción,
recuperación o escritura de referencia. En el caso consistente, los SHA-256 de la
base y referencia, la revisión y el estado de lectura antes y después son idénticos.
También se prueba referencia preparada preservada, ausencia, discrepancia en la fila,
instancia cerrada, proxy y objeto falso.

- `npm run build`: correcto.
- Focalizadas (`observability-mandatum-audit-adapter.test.js` y `mandatum.test.js`):
  13 totales, 13 aprobadas, 0 omitidas, 0 fallidas.
- `npm run verify`: build correcto; 313 totales, 303 aprobadas, 10 omitidas,
  0 fallidas, 0 canceladas. Las diez omisiones requieren el PostgreSQL aislado;
  no se inició ni conectó ese servicio.
- `git diff --check`: correcto.
- Sin auditoría de dependencias: no cambiaron dependencias y no se instalaron paquetes.
- Tras fusionarse PR #25, Vercel creó automáticamente un deployment `production`
  para `main`/`abf60e6`, reportado `READY`. No se inició un deployment manual en esta
  tarea. Las ramas de trabajo de esta fase no tuvieron preview deployment.
- CI remoto: workflow `CHX-012 SQLite and observability validation`, run 5,
  éxito para `abf60e6baf8831b91726b43bbee2d0604ba19d43`.
- La PR #24 quedó integrada en `main` mediante
  `ca72e03db8932bfb7c08c03f214312353919b541`.

Las aserciones antes/después de la prueba principal pasan para SHA-256 de SQLite y
del archivo de referencia, revisión, hash/estado leído y contadores de funciones de
escritura. Todos los fixtures usan carpetas SQLite temporales.

## Límites

- Firma válida bajo claves suministradas no prueba que la raíz o identidad humana
  tenga anclaje externo vigente.
- El snapshot garantiza consistencia solo de ese documento/referencia conforme al
  inspector de Fase 2B; no es una snapshot de MANDATUM, cola, EDEN y otros documentos.
- La cola queda fuera hasta definir un contrato observacional que no le atribuya
  semántica por inferencia.

## Seguimiento posterior

La corrección #25 captura la ruta de validación y evita el despacho dinámico a un
método de instancia reemplazable. El `main` actual incluye esa corrección. El
deployment automático de producción es un hecho posterior a la fusión; no equivale
a verificación funcional de producción ni a aprobación para activar integración
operativa.
