# CHX-013 — Programa integrado CHERUBIM-XII / EDEN

**Corte de auditoría:** 24/12/2026 sobre `main` `df34e8bad78cbd7c87ae44bfeb561848ba869cdf` (merge de PR #81).
**Estado:** PR #78 (CHX-016), #79 (continuidad), #80 (guard CHX-011) y #81 (threat model Phase 9) están integradas. GitHub Actions #111, #114, #118 y #119 terminaron `success`; el check `verify` de main `df34e8b` también terminó success. PR #82 (tests de admisión distribuida) sigue en draft con CI #120 success y 373 tests locales (363 pass, 0 fail, 10 skip). La revisión de seguridad independiente de CHX-016 y el P1 de capacidad de despliegue Vercel siguen pendientes.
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
12. **CHX-018 — plataforma/auth boundary:** #59–#61 integradas. Login requiere admisión HTTPS distribuida y falla cerrado si no está configurada; la cookie usa `SESSION_COOKIE_NAME` compartida por login/session/snapshot. La integración del limitador externo sigue sin configurarse ni declararse operativa. Los contextos GitHub actuales de ambos proyectos Vercel (`Vercel – cherubim-xii` y `Vercel – cherubim-xii-z6lc`) están en `failure` por bloqueo de despliegue de la cuenta. CI de GitHub Actions #89 (main anterior) y #92 (HEAD exacto de PR #72) terminó correctamente; no se realizó despliegue manual.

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
- **#82:** draft; tests para limitador de login distribuido fail-closed. CI #120 success; no proveedor real configurado.

La lista anterior es histórica al corte de este documento; consultar GitHub para PR abiertas actuales.

Cada entrega conserva rama y PR independientes desde el último main aprobado. No escribir directamente en main. La fusión requiere diff completo actualizado, CI requerido verde sobre el head exacto y revisiones bloqueantes resueltas. Los despliegues automáticos autorizados derivados de fusiones aprobadas pueden ocurrir; no realizar despliegues manuales. No activar inferencia/proveedores, workers o servicios persistentes, presupuesto/gastos, grants ni secretos. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.


## Auditoría posterior a PR #78 - 24/12/2026

- `main` confirmado: `72b621ad1580d14cf7344805188482d2797264ce`; PR #78 cerrada y fusionada.
- Validación local: `npm run verify`, Node v24.15.0, 367 tests (357 pass, 0 fail, 10 skipped por PostgreSQL aislado no iniciado).
- GitHub Actions #110: success sobre el head `eb142c66e659f1d0fc3ded42364b0b088a685398`; #111: success sobre el merge commit `72b621ad1580d14cf7344805188482d2797264ce`.
- Codex no completó la revisión de PR #78 por límite de uso. No existe aprobación independiente de seguridad; los P1 de revisión en PR #48/#52 siguen abiertos.
- `DEVELOPMENT_CHECKPOINT.json` permanece intacto (SHA-256 `c4a9fd4d59eebadfb151345fb2f320cc1c0d8b504906b2444b4655702d181f0b`).
- Fase 8 no puede ejecutar candidatos no confiables: el trial actual ofrece aislamiento de proceso, no sandbox OS. Fase 9 no habilita cloud: faltan aislamiento multi-tenant y controles de seguridad.
- PR #80 draft, head `91fc0a756969b08bf840175510af63b53126a449`: bloquea `runRepairTrial` antes de crear workspace o lanzar procesos si no hay sandbox OS verificado; CI #113 success y suite local 367/357/0/10.
- Entorno revisado sin mutaciones: `docker.exe` y `WindowsSandbox.exe` ausentes; `wsl.exe` registra Ubuntu, pero la distro no se inició. No hay adaptador OS sandbox disponible.
- PR #79 documental en draft; CI #112 success.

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
- PR #59 conserva un P1 de autorización de `vercel.json`: no se desplegó ni se activó ningún servicio; la decisión de conservar o retirar esa capacidad queda pendiente.
- No hay Vercel status context en main `df34e8b`; los fallos de Vercel citados en snapshots anteriores corresponden al SHA `a19e925` y son históricos.
- `main` sigue sin protección: `protected=false`, required checks `off`, sin CODEOWNERS.
