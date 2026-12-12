# CHX-012 Fase 2F — exclusión segura de contabilidad Conscience

## Continuidad y decisión

- Base: `main` en `11ba389a17e8cff5044d7bf60d18f8fd04b04e27`, que incluye las PR #26 y #27.
- Rama de trabajo: `feat/chx-012-phase2f-accounting-readonly`.
- La contabilidad de Conscience permanece fuera de la integración CHX-012 y se clasifica como `unknown` desde las rutas observacionales actuales.

## Auditoría de lecturas

- `Conscience.report()` llama a `store.read<State>()`, verifica el estado y calcula contadores. En un `IntegrityStore`, `read()` llama a `recover()` dentro de `base.inspect()`; una referencia preparada puede escribirse/reconciliarse.
- `Conscience.evidence()` también usa `store.read<State>()`; luego puede llamar a `IntegrityStore.reference()`, que vuelve a ejecutar `recover()`. Por ello no es un exportador no mutante.
- `IntegrityStore.inspectReadonly()` es una ruta no mutante solo cuando se invoca a través de la capacidad registrada y devuelve `consistent`; no verifica la firma del estado y declara `integrity: unknown`/`trustBoundary: structural-only`. Aún no existe adaptador de Conscience que valide estructura, procedencia y correspondencia entre llamadas y eventos contables sin interpretar de más.
- `verifyAccounting()` y `validateReconciliation()` son validadores en memoria. No obtienen datos persistentes ni prueban que la lectura precedente sea inocua.

## Protección y evidencia

Se añadió una prueba adversarial que pasa al adaptador un objeto con getters para `report`, `evidence` y `store`. El resultado debe ser `unknown/unsupported-store`; la prueba demuestra cero accesos y cero invocaciones. Esto protege la frontera y no constituye un adaptador contable.

La fuente seguirá excluida hasta que haya una lectura no mutante registrada que cubra el ledger completo, revalide revisión y hash, preserve procedencia y represente reconciliaciones preparadas/inconsistentes como `unknown` o `indeterminate`. No se cambió el comportamiento operativo de Conscience.

## Límites

- No se abrió una instancia Conscience sobre almacenamiento operativo ni se conectó proveedor. La prueba es un objeto falso; los tests existentes de Conscience usan fixtures SQLite temporales.
- La inspección consistente del documento subyacente no demuestra validez criptográfica del estado Conscience ni una instantánea multifuente.
- No hubo cambios a identidades, permisos, mandatos, EDEN-0001, modelos, workers, servicios ni configuración de Vercel.
