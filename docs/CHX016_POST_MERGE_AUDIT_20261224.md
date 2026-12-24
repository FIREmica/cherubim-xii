# CHX-016 - Auditoría posterior a PR #78

**Fecha:** 24/12/2026
**Repositorio:** `FIREmica/cherubim-xii`
**Main verificado:** `72b621ad1580d14cf7344805188482d2797264ce`
**PR:** [#78](https://github.com/FIREmica/cherubim-xii/pull/78) - merge commit `72b621ad1580d14cf7344805188482d2797264ce`.

## Hallazgo de integración

PR #74 estaba marcada como fusionada por GitHub, pero su rama base era `fix/chx016-accounting-consistency-20261223`, no `main`. La comparación confirmó que la corrección de sobreconsumo no estaba integrada en la rama principal. PR #78 portó el cambio a `main` desde el SHA `8d3c1a8aa198cda685d1a8099910fbff16dac65a`.

## Cambios integrados

- Rechazo `indeterminate` ante modelo inesperado, contadores inválidos o uso superior a los límites de input/output o a la reserva. No se registra un recibo inválido ni se inventa consumo medido.
- Se conserva la reserva y se suspende el ledger cuando el consumo es desconocido.
- Si falla la persistencia terminal, el motor entra en cuarentena local, aborta las demás llamadas activas de esa instancia y bloquea nuevas inferencias.
- Tras reinicio, una reserva `attempted=true,status=reserved` sin controlador activo bloquea nuevas llamadas y exige conciliación humana.
- La finalización de otra llamada detecta reservas intentadas huérfanas y persiste suspensión antes de aceptar un recibo.

## Verificación

| Evidencia | SHA | Resultado |
|---|---|---|
| `npm run verify` local, Node v24.15.0 | `eb142c66e659f1d0fc3ded42364b0b088a685398` | 367 tests; 357 pass; 0 fail; 10 skipped (PostgreSQL aislado no iniciado) |
| GitHub Actions #110, PR head | `eb142c66e659f1d0fc3ded42364b0b088a685398` | success, 13 pasos |
| GitHub Actions #111, post-merge push | `72b621ad1580d14cf7344805188482d2797264ce` | success, 13 pasos |
| `git diff --check` | PR head | success |

Las 12 pruebas focalizadas de `tests/conscience-accounting.test.ts` pasaron, incluyendo sobreconsumo, modelo inesperado, fallo de escritura terminal, reinicio y concurrencia con una segunda llamada en curso.

## Revisión y riesgos pendientes

- La revisión Codex de PR #78 no se completó: el servicio informó límite de uso. No se interpreta como aprobación ni como hallazgo de código.
- La Security Review independiente del código CHX-016 en el SHA efectivo de `main` no está completada.
- Permanecen abiertos los hilos P1 de PR #48 y #52 que documentan la imposibilidad anterior de revisar el árbol runtime exacto. La disponibilidad del árbol y CI actuales resuelve el bloqueo técnico de acceso, pero no sustituye una revisión de seguridad independiente.
- No se activaron proveedores, inferencia real, workers, servicios persistentes, grants, secretos, producción ni despliegues manuales.
- `DEVELOPMENT_CHECKPOINT.json` no se modificó; SHA-256 verificado: `c4a9fd4d59eebadfb151345fb2f320cc1c0d8b504906b2444b4655702d181f0b`.

## Siguientes gates

1. Completar revisión de seguridad independiente de CHX-016 sobre `main` `72b621ad` y resolver los P1 de PR #48/#52.
2. Fase 8: no ejecutar candidatos no confiables mediante `src/selfrepair/trial.ts` hasta disponer de sandbox OS real. El aislamiento de proceso en un workspace temporal no es una frontera de seguridad del sistema operativo.
3. Fase 9: diseñar y probar aislamiento multi-tenant, identidad, custodia de claves, topología, backup/restore, observabilidad e incident response antes de cloud runtime.

## Continuidad posterior y Fase 8

- PR #79 actualiza ROADMAP y CONTINUITY_CURRENT; está en draft, CI #112 success.
- PR #80 (`91fc0a756969b08bf840175510af63b53126a449`) bloquea `runRepairTrial` antes de crear workspace o ejecutar comandos cuando no hay sandbox OS verificado; CI #113 success y verificación local 367/357/0/10. Sigue en draft hasta revisión.
- Entorno local: Docker y Windows Sandbox no disponibles; WSL Ubuntu registrado pero no iniciado. No se activó ningún runtime de sandbox.

## Fase 9 - diseño de preparación híbrida

- PR #81 agrega `docs/PHASE9_HYBRID_READINESS.md`: estado actual, fronteras de confianza, 11 amenazas, controles y programa de pruebas adversariales. Está en draft; no habilita runtime ni tenant onboarding.
- PR #79 de continuidad quedó integrada en `e5d695c`; CI #112 y post-merge #114 success.

## Gobierno de merges

La metadata de GitHub para `main` indica `protected=false`, `protection.enabled=false` y `required_status_checks.enforcement_level=off`, sin contexts obligatorios. No se encontró `.github/CODEOWNERS`. Por tanto, GitHub no impone revisión independiente ni CI requerido; los merges dependen de disciplina del operador. Esto debe corregirse mediante ruleset antes de cualquier cloud runtime. No se cambió la configuración del repositorio.
