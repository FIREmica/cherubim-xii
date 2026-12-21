# CHX-016 Runtime — ejecución y cierre verificable

**Base auditada:** main inmediatamente posterior a PR #48 y #49 (ambas fusionadas el 2026-12-21). Verificar el SHA vivo antes de editar.
**Rama:** feat/chx016-runtime-implementation
**Objetivo:** completar CHX-016 sobre el ledger y el motor Conscience existentes. Este documento es una instrucción de ejecución para esta PR; no declara la fase implementada.

## Hallazgos confirmados en el código actual

1. `src/conscience/accounting.ts` mantiene una cadena hash y tipos de eventos, pero `AccountingEntry` solo persiste `callId`, `requestHash`, `reservedTokens`, `usage`, `evidenceHash` y `reason`. No contiene atribución explícita `missionId` / `agentId`.
2. `src/conscience/engine.ts` ya registra reserva, intento, recibo, error/timeout/interrupción y conciliación; `Receipt` ya contiene `missionId` y `agentId`. No crear un segundo ledger.
3. `Conscience.report()` usa `store.read()`. En `IntegrityStore`, `read()` invoca `recover()`, que puede reconciliar una referencia preparada escribiendo en disco. Por tanto, el informe no es de solo lectura en esa ruta.
4. `Conscience.evidence()` también usa `store.read()` y después `IntegrityStore.reference()`; tampoco debe anunciarse como exportación no mutante.
5. `IntegrityStore.inspectReadonly()` entrega únicamente una inspección estructural `integrity: unverified`; no demuestra firma criptográfica de Conscience. No elevar ese resultado a verificado.
6. `docs/CHX012_PHASE2F_ACCOUNTING_READONLY_REPORT.md` documenta expresamente esta exclusión histórica y sus límites. Debe actualizarse solo si la nueva implementación demuestra y prueba una ruta segura.

## Trabajo requerido en esta PR

- Reutilizar el ledger contable actual, su cadena hash, las llamadas/recibos existentes, la persistencia y la conciliación firmada.
- Añadir a cada entrada contable la atribución explícita `missionId` y `agentId`, derivada exclusivamente de la llamada persistida y validada. Rechazar cualquier desajuste entre evento, llamada, misión, agente, hash de solicitud y reserva.
- Actualizar todos los productores, validadores, exportadores, fixtures, pruebas y el verificador independiente `src/resilience/verify.ts` de forma coordinada. No permitir compatibilidad permisiva que oculte registros antiguos ambiguos; si se requiere migración, clasificar explícitamente el histórico como desconocido/cuaren­tena y documentar el camino.
- Diseñar un informe/proyección de solo lectura por misión y agente. Debe separar estimado, reservado, medido, desconocido e inválido/rechazado solo cuando cada estado tenga una semántica y evidencia definidas. Nunca mostrar desconocido como cero ni como saldo disponible.
- Para almacenamiento `IntegrityStore`, el informe debe usar una capacidad realmente no mutante, comprobar `status === 'consistent'`, validar de nuevo estado, firma, hash, procedencia y correspondencia de ledger/recibos y conservar la frontera `structural-only/unverified` como tal. Si no se puede demostrar la lectura segura, responder `unknown/unsupported` sin acceder a métodos dinámicos ni mutar. No llamar a `read()`, `recover()` ni `reference()` en una ruta declarada read-only.
- `evidence()` debe seguir siendo una operación de evidencia claramente diferenciada: no describirla como no mutante si usa rutas que pueden recuperar o escribir. Si la ruta de lectura no mutante no puede verificar una prueba firmada y anclada, devolver error/unknown en vez de elevar confianza.
- Conservar invariantes: append-only/hash-chain, límites, idempotencia, nonce, vinculación de recurso, fencing, separación de autoridad, conciliación firmada humana y bloqueo de inferencia real.
- No permitir que conciliación reactive misiones, quite suspensión, emita grants o desbloquee llamadas.
- No añadir dependencias runtime, workers, schedulers, proveedores, inferencia real, secretos, permisos, presupuesto operativo ni servicios persistentes.
- No modificar `DEVELOPMENT_CHECKPOINT.json`.

## Pruebas mínimas obligatorias

1. Evento contable con misión/agente correctos; evento con misión, agente, solicitud, reserva o llamada cruzados debe fallar.
2. Manipulación, reordenamiento, duplicación, replay, truncado y discrepancia de hash-chain.
3. Recibo válido; recibo ausente/malformado/no coincidente; consumo desconocido después de intento durable, timeout, interrupción y reinicio.
4. Cero consumo solo ante evidencia de no-inicio válida y sin intento durable.
5. Conciliación válida firmada; firma incorrecta, nonce repetido, evidencia cruzada, cero artificial tras intento, exceso de reserva y replay deben fallar.
6. Aislamiento por misión y agente; agregaciones reproducibles que no mezclen identidades ni llamadas.
7. Informe sobre SQLite y sobre IntegrityStore consistente: misma semántica de datos y ninguna escritura.
8. IntegrityStore con referencia preparada, ausente, sustituida, corrupta, rollback o cambio concurrente: informe unknown/indeterminate; cero escrituras, cero recuperación y cero elevación de confianza.
9. Store/adaptador no compatible o malicioso con getters/proxies: rechazo sin invocar propiedades dinámicas ni ejecutar código del objeto.
10. Verificador independiente acepta evidencia válida y rechaza todas las combinaciones incompatibles.

## Verificación y revisión

- Inspeccionar primero los archivos existentes y todos los consumidores de tipos contables.
- Ejecutar pruebas focalizadas y `npm run verify`; registrar comandos, resultados, skips y motivos.
- Confirmar que el workflow CHX-012 se dispara para cambios `src/**` y `tests/**`.
- Solicitar `@codex review` y `@codex security review` sobre el SHA final exacto; resolver findings y volver a probar después de cada cambio.
- Mantener draft hasta que haya implementación, evidencia y revisión. No fusionar automáticamente.
- Actualizar ROADMAP y CONTINUITY_CURRENT solo con estados y SHA reales, en un cambio documental separado si es necesario.

## Criterio de cierre

CHX-016 solo se puede marcar funcional cuando el código, pruebas, verificador independiente y CI demuestren atribución y proyección correcta, y cuando las rutas denominadas de solo lectura no tengan efectos laterales. Un documento, una PR fusionada o una revisión de código sin ejecución de pruebas no constituye cierre.
## Implementation candidate — local validation update

The implementation branch now contains the following code changes (candidate only; not merged):

- New Conscience ledgers use accounting schema 2. Every accounting event binds missionId and agentId from the persisted receipt; the hash chain covers both fields.
- verifyAccounting checks those fields against the receipt. The independent verifyAccountingEvidence verifier requires schema 2 and rejects missing or cross-linked attribution.
- Legacy schema-1 accounting remains verifiable for historical/offline compatibility, but Conscience does not authorize new missions, reconcile, infer, report, or export evidence from an unattributed legacy ledger. No automatic migration or fabricated historical attribution is performed.
- Conscience report/evidence use the registered non-mutating IntegrityStore inspection capability, require a consistent structural snapshot, then independently validate the root-signed state and schema-2 accounting. structural-only/unverified remains explicitly unverified; proof signing does not upgrade the local reference trust boundary.
- Prepared, missing, changed, quarantined, or unsupported integrity snapshots fail closed. Recovery is a separately signed control transition, not a report side effect.
- Added regression tests for mission/agent binding, altered attribution, no-write report/evidence, explicit recovery after process interruption, and restore-quarantine refusal.

**Validation evidence so far:** npm ci completed with 0 reported vulnerabilities; the focused build and four-test-file run passed (18/18). A full npm run verify run after the quarantine-test adjustment passed 339 tests, failed 0, skipped 10; however, that run preceded the final schema-2/legacy-compatibility hardening. It must be rerun on the final candidate SHA before this PR can be considered ready. PostgreSQL integration tests remain skipped when the isolated local PostgreSQL service is unavailable.

**Remaining gate:** rerun focused and full verification after the final schema-2 changes, inspect the complete diff, run git diff --check, push the candidate, and obtain GitHub CI plus independent review on the exact head SHA. Keep the PR draft; no merge or deployment.
