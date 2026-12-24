# Estado vivo de auditoría — 24/12/2026

**Repositorio:** `FIREmica/cherubim-xii`
**Main verificado:** `1f4f686596ae52c69fab52660f61ba72db3dc8fa` (merge de PR #92).
**Autoridad del estado vivo:** refs de GitHub; este bloque sustituye los snapshots anteriores de #83 y #86. El detalle histórico debajo se conserva como archivo, no como descripción del estado actual.

## Integraciones posteriores al snapshot anterior

- **#84** continuidad pública/Vercel integrada: `e64341036dd988012d043b59b64ba825428cb2c5`.
- **#85** pseudónimos HMAC para CHX-018 integrada: `4485394c9dd75908c2690e97a85290754fe656fa`.
- **#86** desactivación de despliegue Git automático desde `main` y Preview Deployments, según el registro de la PR: `b2f95e14ba7434445ffa4dd95218417afa591ec2`.
- **#92** validación de parches de mejora: `1f4f686596ae52c69fab52660f61ba72db3dc8fa`.

## Estado de PR e issues

- **#93 — CHX-016 verifier hardening:** borrador, head `7a60c032888916457eebf08202b6ba043a247a03`, GitHub Actions #150 `success`. `npm run verify`: 384 tests, 374 pass, 0 fail, 10 skips (PostgreSQL aislado no iniciado); pruebas focalizadas `resilience-verifier` 5/5 y `conscience-accounting` 13/13; `npm audit` 0 vulnerabilidades. Corrige límites de misión/agente, nonces, conciliación, salidas fuera de contrato, falsos `proven-not-started`, recibos con contadores cero y conciliación de consumo positivo sin intento durable. Revisión independiente pendiente; la cuota de Codex impidió completar la revisión solicitada.
- **#94 — CI de configuración Vercel:** borrador, head `f942e3e74dd5d95ee0413d9aa7a029d6adb9631b`, GitHub Actions #148 `success`. `vercel.json` ahora está en el filtro de PR y el workflow valida que sea un objeto JSON. La modificación de configuración es solo espaciado; `git.deploymentEnabled.main=false` permanece igual. Sin pasos de despliegue.
- **Issue #87** sigue abierto como registro de continuidad y gates.
- **No fusionar #93 ni #94** hasta revisión independiente, diff exacto actualizado y CI verde en el head definitivo.

## Seguridad, Vercel y gobernanza

- **CHX-016:** los P1 históricos de #48/#52 no se consideran cerrados. CI exitoso o Code Review genérica no sustituyen una Security Review sobre el árbol runtime exacto. #93 corrige un defecto concreto encontrado, pero no certifica todo CHX-016.
- **CI de configuración:** el run de #86 fue posterior al merge; no existió CI sobre el head de esa PR porque el filtro anterior omitía `vercel.json`. #94 corrige la cobertura.
- **Vercel:** #86 registra `git.deploymentEnabled.main=false` y Preview Deployments desactivados en ambos proyectos. La disponibilidad de despliegues manuales/API no quedó verificada. No se hizo ningún despliegue ni cambio de settings durante esta auditoría.
- **Protección de main:** el issue #87 documentó previamente `protected=false`, checks requeridos desactivados y ausencia de CODEOWNERS. La consulta actual de branch protection devolvió HTTP 403 (`Resource not accessible by integration`); el estado vivo de protección no pudo revalidarse. No configurar reglas sin conocer los contexts obligatorios y el alcance de bypass.

## Siguientes gates

1. Revisión de seguridad independiente de CHX-016 en el main efectivo y el head final de #93; resolver hallazgos #48/#52 con evidencia, no con declaraciones.
2. Revisión independiente de #94 y verificación del workflow #148 sobre el SHA definitivo.
3. Mantener el sandbox de sistema operativo como gate obligatorio antes de ejecutar candidatos CHX-011; sin sandbox, la fase permanece bloqueada.
4. Mantener Phase 9 como diseño únicamente hasta implementar y probar identidad/aislamiento por tenant, RLS, custodia de claves, workers aislados, backup/restore e incident response.
5. Preparar propuesta de ruleset para main, pero no mutar protección hasta poder confirmar bypass, contexts requeridos y permisos.

**Restricciones vigentes:** no inferencia ni proveedores; no servicios/workers persistentes; no grants; no producción; no despliegues manuales; `DEVELOPMENT_CHECKPOINT.json` permanece congelado (`doNotEdit=true`). La inferencia local sigue bajo CHX-008-R hasta que la conciliación histórica sea aceptada formalmente.

---

# CHX-013 — Programa integrado CHERUBIM-XII / EDEN

**Corte de auditoria:** 24/12/2026 sobre `main` `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009` (merge de PR #83).
**Estado:** PR #78 (CHX-016), #79 (continuidad), #80 (guard CHX-011), #81 (Phase 9 threat model), #82 (CHX-018 admission tests) y #83 (auditoria CHX-017A/018) estan integradas. PR #84 (continuidad/Vercel) y #85 (HMAC CHX-018) siguen abiertas en draft, ambas con CI #129/#130 `success`; la revision Codex de #85 fue bloqueada por cuota. El repositorio es publico por decision del propietario. Main bca7cdf no esta desplegado en Vercel; dos proyectos siguen READY sobre SHA antiguo 0066bc7. La revision independiente CHX-016 y el P1 de autorizacion Vercel permanecen pendientes.
**Continuidad:** [docs/CHX013_BASELINE_CONTINUITY.md](docs/CHX013_BASELINE_CONTINUITY.md) y [docs/CONTINUITY_CURRENT.json](docs/CONTINUITY_CURRENT.json).
**Naturaleza del registro:** snapshot fechado; GitHub `main` y la colección de PR abiertas son la autoridad para el estado vivo. Revalidar SHA antes de cada integración.

## Secuencia aprobada y estado

1. **Fase 0 — plan:** PR #31 fusionada.
2. **Fase 1 — continuidad verificable:** PR #33, #41, #43 y #45 integradas; esta actualización cierra la reconciliación posterior a #45.
3. **Fase 2 — EDEN product contract:** PR #34 fusionada.
4. **Fase 3 — mission-to-delivery:** PR #35 y #36 fusionadas; PR #40 corrigió el JSDoc público.
5. **Fase 4 — product console:** PR #37 fusionada.
6. **Fase 5 — collective intelligence evaluation:** PR #38 fusionada. Benchmark determinista/offline; no demuestra superioridad colectiva general ni autoriza inferencia.
7. **Fase 6 — provider routing:** PR #39 integró el router; #42 cubrió IPv4 loopback y #44 normalizó hostnames absolutos `localhost` (incluido punto DNS final), con rechazo remoto y permiso local probado. Integrada.
8. **Fase 7 - mission economy (CHX-016):** PR #73 y #78 integradas. La protección contra sobreconsumo rechaza respuestas inválidas antes de persistir recibos, conserva reservas y suspende el ledger. El P1 de PR #73 está resuelto; la revisión de seguridad independiente sobre main sigue pendiente por los P1 de PR #48/#52.
9. **Fase 8 - supervised self-development:** PR #80 integra un guard fail-closed en `runRepairTrial`: sin sandbox OS verificado no crea workspace ni lanza procesos. Fase 8 sigue bloqueada hasta implementar y revisar un sandbox OS real. No hay Docker ni WindowsSandbox en el entorno; WSL Ubuntu no se inició.
10. **Fase 9 - hybrid readiness:** PR #81 integra `docs/PHASE9_HYBRID_READINESS.md` con threat model y gates de aceptación. Es diseño solamente; no hay tenant identity/RLS, tenant key custody, isolated cloud workers ni cloud runtime.

11. **CHX-017A — supervised operating cycle:** implementada en #57 y endurecida en #58. `src/operation/cycle.ts` define transiciones firmadas, nonces, expiración, referencias hash, cadena verificable y suspensión/recuperación. No activa worker, scheduler, proveedor, presupuesto ni persistencia.
12. **CHX-018 - plataforma/auth boundary:** #59-#61 y #82 integradas; PR #85 endurece los pseudonimos del limitador con HMAC-SHA-256 usando `CHX018_RATE_LIMIT_HASH_SECRET` (minimo 32 bytes), valida URL HTTPS, rechaza userinfo/fragmentos y bloquea redirecciones. PR #85 sigue en draft; CI #130 success, 378 tests locales (368 pass, 0 fail, 10 skip), revision Codex bloqueada por cuota. Login usa admision HTTPS distribuida y responde 503 si faltan URL/token/secreto; no hay proveedor configurado. Vercel read-only confirma dos proyectos production READY sobre SHA antiguo `0066bc7` (23/12/2026); main `bca7cdf` no esta desplegado. No aparecen variables CHX018 limiter/session/admin/motor como variables propias de ambos proyectos; el inventario de variables compartidas del equipo no estuvo disponible, asi que la configuracion efectiva y el estado del login/motor no se infieren. El codigo sigue fail-closed cuando faltan sus variables requeridas. P1 de autorizacion de `vercel.json` sigue abierto; el propietario debe decidir si conservar auto-deploy serverless o deshabilitarlo.

## Entregas integradas al corte

- **#42:** integrada; protección IPv4 loopback.
- **#43:** integrada; autoridad normativa y continuidad.
- **#44:** integrada; normalización de `localhost` absoluto y regresiones.
- **#45:** integrada; reconciliación de continuidad y roadmap posterior a #44.
- **#46:** integrada; reconciliación del snapshot posterior a #45.
- **#47:** integrada; brief documental de CHX-016.
- **#48:** integrada; implementación funcional de CHX-016. Merge `38a672dc6ac41887facc850e97916f03d764753b`.
- **#49:** integrada; documentación inicial CHX-017. Merge `d363edd40c90282b32c73aaef2cb4ba657fe72d9`.
- **#50:** integrada; alcance/documentación de ejecución CHX-016. Merge `28c1b47aa088dffe3dabbc6d47ad822478a70bc9`.
- **#51:** integrada; atribución misión/agente y lectura no mutante para CHX-016 (schema 2). Merge `51e71bc77df2b10a2d738403f27858e01e24fe84`.
- **#52:** integrada; controles de ledger histórico bloqueados antes de mutación. Merge `a70d83f6e56ffdcc0107b21085cff68d41b855bc`. CI #53 pasó sobre el head de PR; Code Review completada sin hallazgos. Security Review solicitada, no confirmada.
- **#53:** integrada; continuidad de CHX-016/017 y gates de CHX-017A. Merge `9c41b9fd1983ff7a6cf82e8d1d2687fb8cef1a89`.
- **#54:** integrada; aumenta el límite de espera del test del trabajador de Consejo para tolerar contención de la suite. Merge `379f527420078e5e147ed8d3eba6f6176b249de9`.
- **#55:** integrada; registra los merges de CHX-016 y actualiza continuidad. Merge `cd0058af7b55dd340e0f37feb610ad6dea787a63`.
- **#56:** integrada; verificación/cambio de continuidad registrado en `docs/CONTINUITY_CURRENT.json`. Merge `d213ec2647098d66b76317ae5c7e8d52eb0d1057`.
- **#57:** integrada; implementación CHX-017A. Merge `d2e46569478fc3136da456296ab30f76c155bbe2`.
- **#58:** integrada; endurecimiento CHX-017A. Merge `12f71e5a03b9be6b4f91e3b8dbb3881fefd27545`.
- **#59:** integrada; CHX-018. Merge `2e02be0ef5ab5d759b3fa691962b380a3818c731`.
- **#60:** integrada; CHX-018. Merge `2f868ceb486d08957380b84ccbea60ec518cce93`.
- **#61:** integrada; admisión distribuida de login y contrato común de cookie CHX-018. Merge `51cf179a2ea028eb291069610d52f1c9623df849`.
- **#73:** integrada; coherencia de contabilidad CHX-016. Merge `8d3c1a8aa198cda685d1a8099910fbff16dac65a`.
- **#78:** integrada; fail-closed ante sobreconsumo y cuarentena de intentos no resueltos. Merge `72b621ad1580d14cf7344805188482d2797264ce`; CI PR #110 y post-merge #111 success.
- **#80:** integrada; `runRepairTrial` falla cerrado sin sandbox OS verificado. Merge `91344c40edf3e291b9bd3a23854c37e71ba620d3`; CI PR #116 y post-merge #118 success.
- **#81:** integrada; threat model y acceptance gates de Phase 9, sin runtime. Merge `df34e8bad78cbd7c87ae44bfeb561848ba869cdf`; post-merge CI #119 success.
- **#82:** integrada; seis pruebas para admision distribuida fail-closed. Merge `70ebb8b84f8d7c4cca6000ec3bdb7f0d0e468fb8`; CI PR #120 y post-merge #122 success.
- **#83:** integrada; auditoria CHX-017A/018 y continuidad actualizada. Merge `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009`; CI PR #121 y post-merge #124 success.

La lista anterior es histórica al corte de este documento; consultar GitHub para PR abiertas actuales.

Cada entrega conserva rama y PR independientes desde el último main aprobado. No escribir directamente en main. La fusión requiere diff completo actualizado, CI requerido verde sobre el head exacto y revisiones bloqueantes resueltas. Los despliegues automáticos autorizados derivados de fusiones aprobadas pueden ocurrir; no realizar despliegues manuales. No activar inferencia/proveedores, workers o servicios persistentes, presupuesto/gastos, grants ni secretos. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.


## Auditoria consolidada - 24/12/2026

- `main` confirmado: `bca7cdfb8ac17566a6419edc9f2fa4ac9a1fc009`; PR #82 (`70ebb8b`) y #83 (`bca7cdf`) cerradas y fusionadas.
- CI post-merge: #111 (PR #78), #114 (PR #79), #118 (PR #80), #119 (PR #81), #122 (PR #82) y #124 (PR #83) terminaron `success`. #124 es el check actual de main al corte.
- `npm run verify` local sobre el head de PR #82 (`54630f48`): 373 tests, 363 pass, 0 fail, 10 skipped (PostgreSQL aislado no iniciado). PR #83 es documental; JSON valido y `git diff --check` correcto.
- CHX-017A: eventos ligados a comandos firmados, recovery ligado a la suspension reproducida, y limite de 32 evidencias; regresiones pasan.
- CHX-018: login requiere admision HTTPS distribuida y falla cerrado si no hay configuracion; contrato de cookie comun. PR #82 agrega regresiones, pero no configura proveedor real: el login responde 503 hasta configurar endpoint/token.
- CHX-016: fail-closed ante sobreconsumo esta integrado (#78), pero la revision independiente de seguridad no esta completada; P1 historicos de PR #48/#52 siguen abiertos.
- PR #59 mantiene P1 de autorizacion de `vercel.json`. Vercel read-only API confirma dos proyectos de produccion `READY` sobre SHA antiguo `0066bc7` (23/12/2026); el historial incluye #59 (`2e02be0`) y #61 (`51cf179`) en READY, #60 (`2f868ce`) ERROR. Son despliegues automaticos del pipeline Git, no despliegues manuales del asistente. Main `bca7cdf` no esta desplegado y no tiene Vercel status context. No se cambiaron deployments ni env vars.
- El repositorio es publico por decision del propietario. Escaneo local de 1.206 blobs alcanzables encontro siete coincidencias de patrones; todas eran fixtures sinteticos de pruebas de seguridad. Unico path historico tipo env/key: `.env.example`; no se identificaron credenciales operativas. No es una certificacion externa.
- `main` continua sin proteccion: `protected=false`, required checks `off`, sin CODEOWNERS. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.
- Fase 8 bloqueada hasta sandbox OS real. Fase 9 es solo diseno; no habilitar cloud ni tenant data.

## Baseline y garantías

CHX-012 permanece en observabilidad parcial y `structural-only`; la muestra de recursos es puntual, de proceso e `unverified`. Cola, contabilidad Conscience y vista de consola continúan excluidas. CHX-011 no proporciona sandbox de sistema operativo. EDEN es single-supervisor local y no tiene tenant isolation ni billing.

Los resultados históricos de pruebas se atribuyen exclusivamente a sus commits y workflows de origen. No inferir que se ejecutaron sobre cada commit documental posterior.

---

# CHX-006 — Consola local

Manifestación implementada en rama. Parche de alias específico autorizado incorporado.
Ver docs/MANIFESTATION_REPORT.md. CHX-007 propuesta: revisión humana de interfaz,
rotación explícita y evaluación más amplia. No autorizada ni iniciada. Historia abajo.

# CHX-005 — ejecución supervisada

Autorizada y ejecutada en feat/chx-005-evolucion, sin incorporar candidatos. Ver
docs/EVOLUTION_REPORT.md. CHX-006 propuesta, no autorizada: revisión humana del parche,
evaluación ampliada y eventual incorporación explícita por hash. Historia abajo.

# Fase vigente

CHX-004 autorizada y ejecutada en rama feat/chx-004-memoria. Ver
docs/MEMORY_EFFICIENCY_REPORT.md. CHX-005 solo propuesta en docs/CHX005_PROPOSAL.md,
no autorizada. Las secciones siguientes conservan la historia de fases anteriores.

# Hoja de ruta

## CHX-000 — Fundación

Registro canónico, contratos, políticas denegadas por defecto, estados, suspensión
local, auditoría JSONL, interfaces y CLI. Sin operación autónoma. Consultar el checkpoint
para resultados y bloqueos reales de entrega.

## CHX-001 — GÉNESIS (autorizada y ejecutada en rama)

La orden posterior autorizó adaptación sintética, persistencia local y entrega draft.
GENESIS-0001 se completó con doce resultados; ver docs/GENESIS_REPORT.md. La lista
siguiente conserva el planteo fundacional: PostgreSQL y proveedores reales siguen
pendientes y no se habilitaron en GÉNESIS.

1. Definir una misión sintética sin efectos externos y criterios de aceptación humanos.
2. Diseñar autorización humana verificable, identificadores de concesión, expiración,
   alcance por recurso y revocación; no confiar en permisos suministrados por modelos.
3. Añadir persistencia PostgreSQL aislada con migraciones revisadas y pruebas de
   recuperación; elegir instalación local solo con autorización.
4. Preparar adaptador IA opcional bajo presupuesto explícito y pruebas con proveedor
   simulado, distinguiendo simulación de integración real.
5. Diseñar cancelación persistente, idempotencia y auditoría durable antes de conectar
   un ejecutor. No activar autonomía permanente en esta propuesta.

Las fases posteriores deberán justificar integración real, observabilidad y seguridad
con evidencias. CHX-002 — CUSTODIA fue autorizada y ejecutada en rama dependiente:
ver docs/CUSTODIA_REPORT.md. CHX-POL-001 rige permanentemente desde esa fase.
CHX-003 — CONSCIENCIA queda propuesta y requiere nueva orden; no fue iniciada.

- PR #79 documental integrada en `e5d695c`; CI #112/#114 success.
- PR #80 draft, head `91fc0a756969b08bf840175510af63b53126a449`: bloquea `runRepairTrial` sin sandbox OS verificado; CI #113 success.
- PR #81 draft: `docs/PHASE9_HYBRID_READINESS.md` define threat model, 11 amenazas y gates; diseño solamente, no cloud runtime.
- Gobierno del repositorio: `main` aparece sin protección (`protected=false`), con required checks desactivados y sin `CODEOWNERS`; los gates de revisión/CI no están impuestos por GitHub.

## Auditoría CHX-017A/CHX-018 - 24/12/2026

- CHX-017A: verificación de `event.kind` contra comando firmado, replay de `suspendedFrom` y límite de 32 evidencias; P1 de PR #57 resueltos con pruebas en `tests/operation-cycle.test.ts`.
- CHX-018: login público usa admisión distribuida HTTPS+token y falla cerrado si no está configurada; cookie `chx018_session` compartida por login/session/motor. P1 de PR #60 y #61 y medios de PR #59 resueltos. PR #82 agrega seis regresiones, draft CI #120 success.
- PR #59 conserva un P1 de autorizacion de `vercel.json`: Vercel confirma despliegues automaticos Git-linked y dos proyectos production READY sobre SHA antiguo `0066bc7`; el propietario debe decidir si conservar o deshabilitar futuros auto-deploys/API serverless.
- No hay Vercel status context en main `bca7cdf`; los despliegues visibles son antiguos y no representan el codigo de main vigente.
- `main` sigue sin protección: `protected=false`, required checks `off`, sin CODEOWNERS.

## Estado Vercel y PR #85 - 24/12/2026

- Vercel API (solo lectura) confirma dos proyectos Git-linked (`cherubim-xii` y `cherubim-xii-z6lc`), ambos con production `READY` en SHA `0066bc784b55620a2c6233e73f576c4ddbcd8973` del 23/12/2026. El historial incluye despliegues automaticos de PR #59 y #61; #60 figura ERROR. No fueron despliegues manuales iniciados por el asistente.
- El `main` actual `bca7cdf` no esta desplegado en dichos proyectos. No se cambiaron proyectos, settings, env vars ni deployments. La consulta de previews para ambas ramas de PR #84/#85 no devolvio registros en ninguno de los dos proyectos.
- Metadatos Vercel consultados con `decrypt=false`: ambos proyectos contienen nombres de variables sensibles Supabase/Postgres; no se recuperaron valores. CHX018_RATE_LIMIT_URL/TOKEN/HASH_SECRET, SESSION_SECRET, ADMIN_PASSWORD_HASH y MOTOR_URL no aparecen como variables project-scoped. Las variables compartidas del equipo no se pudieron enumerar; no se afirma el estado efectivo de login/motor. El codigo falla cerrado si falta configuracion requerida.
- PR #85, head `f4a968e5e896e6d7bf7bb255a5f876910dfc0273`: reemplaza SHA-256(IP) por HMAC-SHA-256, valida HTTPS/userinfo/fragmentos y `redirect:error`. CI #130 success; suite local 378 (368 pass, 0 fail, 10 skip), 11/11 pruebas especificas. Codex review/security review no completadas por limite de uso; PR sigue draft.
- PR #84, head `b302d004d100451b917af4a5f316e0bedde3541f`: reconciliacion documental de visibilidad publica/Vercel; CI #129 success; draft (el siguiente commit documental vuelve a disparar CI).
