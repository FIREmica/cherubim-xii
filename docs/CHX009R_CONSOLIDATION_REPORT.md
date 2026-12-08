# CHX-009-R — consolidación verificable de LIBERUM ARBITRIUM

Fecha: 07/12/2026 (America/Montevideo). Repositorio FIREmica/cherubim-xii;
directorio `C:\CHERUBIM-XII.C`; rama histórica `feat/chx-009-libre-albedrio`, PR #10 fusionada.
Main avanzado a `c016aeed6a988f06ca0dc9222b163fde2138436a`. HEAD inicial local/remoto
`fca404c96c30314a5bd650403067ce1b7aa2bdf3`, revalidado antes de publicar.
SHA final y cotejo remoto en `.git/chx009r-delivery.json`, sin autorreferencia Git.

## Resultado y límites

Implementadas y verificadas contabilidad durable, integridad local contra rollback,
auditoría adversarial del Consejo, conflicto del supervisor y respaldo cifrado con
restauración aislada. **143/143 pruebas con PostgreSQL, 6/6 navegador, TypeScript
estricto y audit sin vulnerabilidades informadas.** Se conservan las 126 pruebas
previas y se añaden17 casos. Sin dependencias nuevas.

Aceptación técnica dentro del modelo de máquina y referencia confiables. No se
declara cierre incondicional: compromiso conjunto raíz/OS/ancla tiene impacto crítico
residual. No se provisionó custodia física externa ni certificación externa. Consumo
fallido histórico indeterminado e inferencia bloqueada. Deep no disponible:
observación INDETERMINADA, sin contenido inventado.

## Cambios y evidencias

- Reserva/intento confirmados antes de contacto simulado; recibos, errores, timeout,
  interrupción y conciliación trazables. Incertidumbre nunca se convierte en cero.
  Concurrencia/idempotencia y conciliación con firma humana verificadas.
- IntegrityStore: revisión/hash fuera de SQL y respaldo, preparado/confirmado
  recuperable sin repetir mutación, referencias ausentes/antiguas fallan cerradas.
  Snapshot detecta también eliminación de filas ancladas.
- Verificador de lectura separado de motor, SQL y proveedor; mínimo externo explícito.
  Seis manipulaciones y firma/referencia/resultado ausentes rechazados. Comparte
  primitivas, serialización y raíz: independencia de flujo, no absoluta.
- Consejo conserva iniciativa de doce agentes, abstención, recusación, minorías,
  disenso y ciclo vacío. Mayoría no elude veto; identidades/colas/grants incompatibles
  no ejecutan. Constitución/fuentes se revalidan antes de ejecutar y confirmar.
  Conflicto declarado del supervisor queda firmado e impide autorizar/ejecutar ciclo.
- Custodia existente probada con claves aisladas: vault, roles, rotación/revocación.
  ROOT_CUSTODY documenta límites y respuesta ante compromiso de raíz.
- AES-256-GCM+scrypt, manifiesto y checkpoint firmado externo. Restauración en
  directorio nuevo abre SQL y recalcula motor determinista, conserva revocaciones y
  cupo. Cuarentena niega escritura y desbloqueo de consola; sin claves privadas.

## Criterios de aceptación de la orden

| Criterio | Estado | Evidencia / justificación |
| --- | --- | --- |
| Continuidad, rama/PR única y main preservada | APROBADO | Git y recibo final; sin duplicar componentes |
| Ledger, atomicidad, concurrencia, replay y conciliación | APROBADO | conscience-accounting, logs completos |
| Interrupción abrupta sin liberar cupo ni repetir | APROBADO | resilience-crash: tres SIGKILL controlados |
| Criptografía/rollback dentro del modelo | APROBADO | integrity-store, resilience-verifier, mínimo externo explícito |
| Custodia física externa operativa de referencia | BLOQUEADO | No provisionada; fixtures y procedimiento no prueban custodia real |
| Consejo, veto, conflictos y autoridad humana | APROBADO | Council/adversarial/worker y UI |
| Verificación independiente de flujo | APROBADO | CLI de lectura, verify-chx009r-evidence, pruebas de manipulación |
| Independencia absoluta/compromiso total de raíz | BLOQUEADO | Límite crítico residual, ROOT_CUSTODY; sin afirmación de invulnerabilidad |
| Custodia y separación por roles | APROBADO | custody/vault/council, exclusivamente claves aisladas |
| Respaldo/restauración SQLite aislados | APROBADO | RESTORE-0001; original sin sobrescritura |
| Respaldo PostgreSQL operativo | NO APLICABLE | PG solo aislado para tests; sin servidor operativo a respaldar |
| Matriz de riesgos y no recurrencia | APROBADO | CHX009R_RISK_MATRIX y casos específicos |
| Identidad conceptual/Constitución/contratos | APROBADO | Constitución/registro sin cambios; texto técnico consola/docs |
| ALBEDRIO-0001 conservado sin repetir | APROBADO | Verificador histórico y cotejo bytes contra HEAD inicial |
| Cero inferencia/gasto/dependencias nuevas | APROBADO | Proveedor real bloqueado, mocks, lockfile sin cambios |
| Conciliar consumo histórico/desbloquear saldo | BLOQUEADO | Faltan recibos; conocido1077, fallido/saldo null; no autorizado desbloquear |
| Anexo de Deep | NO APLICABLE | Informe ausente, observación INDETERMINADA |
| Validación integral y procesos detenidos | APROBADO | Logs y recibo final; sin nuevos servicios permanentes |
| Documentación, fuentes, checkpoint y PR10 fusionada | APROBADO | Entrega y cotejo local/remoto del recibo final |

## Validación reproducible

```powershell
powershell.exe -NoProfile -File scripts/verify-local.ps1
npm run test:ui
npm ci --ignore-scripts
npm audit --json
npm run council:verify
npm run memoria:verify
npm run evolucion:verify
npm run manifestacion:verify
node dist/src/conscience/verify-cli.js docs/evidence/CONSCIENCIA-0001.json docs/evidence/CONSCIENCIA_ROOT.public.pem 1
node scripts/verify-chx009r-evidence.mjs
```

PostgreSQL propio127.0.0.1:55492, propiedad validada y detenido en finally. Chrome
local, escritorio/móvil ES/EN, observador, suspensión/recuperación, worker y conflicto
del supervisor. Build forma parte de verify; ninguna prueba PG omitida. No se
reutilizan porcentajes de cobertura históricos como medida de esta consolidación.

Pruebas focalizadas precedieron al cierre integral. No se conservó RED ejecutado
para todos los cambios: no se inventa RED/GREEN retroactivo. Casos del tokenizador
sin abort y snapshot con fila eliminada reproducen los defectos y quedan como no
recurrencia. Verificadores históricos ejecutados sin repetir demos.

## Fuentes, recursos y continuidad

`docs/evidence/chx009r-*.txt`: logs originales. CHX009R_SOURCE_MANIFEST vincula
fuentes/resultados SHA-256 con normalización LF explícita. ACCOUNTING-0001 y su
referencia conservan reserva simulada desconocida; ADVERSARIAL-0001 y RESTORE-0001
son recibos firmados de tests con claves efímeras, no auditorías externas. Solo se
publican JSON y claves públicas. El verificador comprueba presencia/firmas/invariantes
y manifiesto; referencia y raíz reales requieren custodia fuera del respaldo.

ALBEDRIO-0001 conserva seis ciclos,60 decisiones,dos informes reales,0 llamadas
reales,0 tokens adicionales y equivalencia frente a referencia convencional. Mayor
coordinación; superioridad colectiva no demostrada. No se repitió.

CHX-POL-001/ECC: fragmentos dirigidos, reutilización, pruebas focalizadas y cierre
integral. Skills: security, token-economy, constitution, mission-engine, verification,
memory, continuity; ECC security-review y verification-loop. Director/evolution no
necesarios; sin subagentes ni modelos adicionales. Tokens Codex no son tokens del
runtime CHERUBIM; no se cuantifican ni declaran cero.

Runtime: **cero llamadas reales y cero tokens nuevos**. Histórico CHX-008:1.077
conocidos, intentos fallidos y saldo desconocidos, bloqueo activo. Revisar checkpoint
y recibo SHA antes de otra orden. No levantar cuarentena, conciliar sin recibos,
repetir ALBEDRIO, reabrir PR10 o iniciar CHX-010. Sin scheduler, servicio permanente,
despliegue o autorizaciones nuevas.
