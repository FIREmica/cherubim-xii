# Estado actual verificado — CHX-013 / CHERUBIM-XII, 19 de diciembre de 2026

`main` está en `64902ae505991a2ef7b673a91b4b5faab33b2a3f`, commit firmado y verificado por GitHub. Estado de entregas:
- PR #34 — contratos supervisados EDEN (merge `fdaa1b04a32abdcaef7c61411a76b7b8f1cc6589`).
- PR #35 — conexión de misiones con entregas verificables (merge `c1b68e5537532daf6b09cd7c99fb2895a19b2278`).
- PR #36 — entrega EDEN (merge `5dd5dd15a9ef4ae73bdc7674ac2deb46156a5db7`).
- PR #37 — consola supervisora EDEN (merge `eb068eb6b8a036b107fc7ac181954ed58ef040cd`).
- PR #38 — evaluación colectiva determinista CHX-014 (merge `736d7008467ce090105bbb0cf99f157efd4c2ab5`).
- PR #40 — corrección JSDoc de entrega (merge `3c7a4cdb532c5d13e373ef4f98b153d25bf91da8`).
- PR #41 — actualización documental de continuidad (merge `ecadc9534be137f92d8cc7d6bbe036c85b1ff20c`).
- PR #39 — CHX-015 provider routing (merge `64902ae505991a2ef7b673a91b4b5faab33b2a3f`); la auditoría posterior detectó que la validación remota todavía acepta direcciones dentro de `127.0.0.0/8`. La corrección está aislada en PR #42 y no debe considerarse integrada.

**PRs abiertas:** #42 (corrección de loopback IPv4) y #43 (autoridad normativa y continuidad actualizada). PR #41 quedó fusionada sin actualizar `AGENTS.md`; PR #43 corrige la fuente normativa y reconcilia los documentos de estado. No hay otras PR abiertas al momento de esta actualización.

Los workflows históricos se deben atribuir únicamente a los heads en los que se ejecutaron. No se afirma que toda la suite se haya repetido sobre el main actual. Node requerido: `>=24.15.0 <25`.

CHX-015 está integrado funcionalmente, pero su endurecimiento de seguridad sigue pendiente de PR #42. CHX-016 Mission Economy no comenzará hasta integrar la corrección de CHX-015 y la reconciliación de continuidad; usará recibos existentes válidos, separando estimación, reserva, consumo medido y desconocido, sin crear presupuesto operativo. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.

La continuidad histórica y las decisiones de fase se conservan en [CHX-013 baseline continuity](docs/CHX013_BASELINE_CONTINUITY.md). La autoridad aplicable a esta entrega se documenta al inicio de `AGENTS.md`.

# Antecedente histórico — COLLOQUIUM-0006

[Checkpoint operativo](docs/CONTINUITY_CURRENT.json) ·
[Preparación y firma pendiente](docs/COLLOQUIUM_0006_CONTINUITY.md) ·
[Madurez de los doce agentes](docs/AGENT_MATURITY_20261208.md) ·
[Hoja de ruta App, solo diseño](docs/GITHUB_APP_TECHNICAL_ROADMAP.md).
Cinco pilotos íntegros:4562 tokens conocidos, reservas0. Falta el registro humano de
EVOLUCIÓN;0006 no está autorizado ni ejecutado. Conservar S3 congelada, usar el nuevo
checkpoint operativo y `node scripts/verify-colloquium-history.mjs --current`.
PR #12 continúa en borrador. Apartados inferiores son antecedentes, no órdenes de
repetir pilotos consumidos. Sin CHX-010, permisos nuevos o presupuesto histórico libre.

# Antecedente histórico — COLLOQUIUM-0005 en desarrollo supervisado

[Informe y procedimiento del piloto](docs/COLLOQUIUM_0005.md) ·
[PR #12 en borrador](https://github.com/FIREmica/cherubim-xii/pull/12).
Diagnóstico persistente, evidencia acotada en cuarentena, propuestas de SANADOR,
validación de JUSTICIA y aprendizaje episódico de EVOLUCIÓN sin aplicación/admisión
automáticas. ARQUITECTO, SABIO y MENSAJERO reutilizan una sola generación potencial.
178/178 pruebas con PostgreSQL y 8/8 navegador; main permanece intacta en0fe769d.
Piloto real0005 preparado, sin firmar ni ejecutar: Qwen1.5B existente, techo3000,
una llamada máxima, entrada1400/salida512, nueva concesión criptográfica humana.
Cuatro pilotos históricos intactos:3509 tokens conocidos, reservas0; causa0004
desconocida. Cero inferencias nuevas de desarrollo. Sin CHX-010, fusión o servicios.
Los apartados siguientes conservan antecedentes y sus autorizaciones históricas.

# Antecedente histórico — CHX-009-R aceptada condicionalmente

## CHX-009-T — PRIMUM COLLOQUIUM

Orden humana autorizada desde `94f7bb48dbabccaca74061b023ed9650a0d051e5`, en la
rama `feat/chx-009t-primum-colloquium`. Implementación local simulada con presupuesto
piloto independiente de hasta 3000 tokens, tres llamadas y 512 tokens de salida.
No contacta proveedores reales ni desbloquea presupuesto histórico. Una inferencia
real requiere concesión específica posterior. CHX-010 no está autorizado.

LIBERUM ARBITRIUM aceptado por orden humana para desarrollo y operación determinista
local supervisada bajo controles existentes. [Acta de cierre](docs/CHX009R_ACCEPTED.md).
PR #10 fusionada mediante merge commit `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`,
desde el HEAD autorizado `ec63b03c8d07ff1eb093f2b5cc14c285b2faf929`.
main sincronizada por fast-forward; reconciliación posterior separada, con corrección
del import del CLI y sin cambios al motor de misiones.

Se conserva la evidencia histórica 146/146 y no se repitió ALBEDRIO-0001. Tras
corregir el CLI, `npm run verify` pasó: 139 pruebas, 7 omisiones PostgreSQL, 0 fallos.
Custodia física externa pendiente; **no utilizar el USB defectuoso**. Inferencias,
recuperación sensible y cambios de claves reales no quedan autorizados. Persisten
riesgos raíz/OS/ancla y saldo histórico indeterminado. No iniciar CHX-010 ni CHX-009-T.
Los apartados inferiores son antecedentes, no permisos nuevos.

# Antecedente — cierre técnico condicionado CHX-009-R

[Aceptación preparada para revisión humana](docs/CHX009R_CONDITIONAL_ACCEPTANCE.md).
146/146 pruebas con PostgreSQL: conserva 143 y añade tres regresiones de aislamiento
entre ciclos. Misma iniciativa puede reaparecer; no hereda autorizaciones ni duplica
trabajo por repetir el botón. Código operativo y ALBEDRIO-0001 sin cambios.

Custodia USB: procedimiento preparado, **sin aprovisionamiento físico ni exportación
de secretos**. Deep y revisiones mediante servicios pagos retirados como requisitos
futuros; registros históricos conservados. Aceptación propuesta solo para desarrollo
y operación determinista local supervisada bajo controles existentes. Se mantienen
riesgos residuales, cuarentena y bloqueo de inferencia/operaciones sensibles. PR #10
ya fue fusionada mediante `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`; no CHX-010.

# Antecedente — consolidación CHX-009-R

Consolidación de **LIBERUM ARBITRIUM — Libre albedrío supervisado**: iniciativa,
deliberación y selección funcional de propuestas bajo autoridad humana.
Ledger durable, referencias contra rollback, conflicto del supervisor, verificador
de lectura y respaldo cifrado con restauración aislada en cuarentena.
**143/143 pruebas con PostgreSQL y 6/6 navegador.** Cero nuevas inferencias; saldo
histórico indeterminado y bloqueado. PR #10 fusionada, sin CHX-010.

[Informe y límites](docs/CHX009R_CONSOLIDATION_REPORT.md) ·
[Matriz de riesgos](docs/CHX009R_RISK_MATRIX.md) ·
[Ledger](docs/CHX009R_LEDGER.md) · [Custodia](docs/ROOT_CUSTODY.md) ·
[Respaldo y recuperación](docs/CHX009R_BACKUP_RESTORE.md).

La protección depende de custodia confiable de raíz y referencia externa. Compromiso
conjunto de SO/raíz/ancla queda como riesgo crítico residual: no se declara cierre
incondicional ni certificación externa. Deep no disponible. ALBEDRIO-0001 se conserva
sin repetir. El estado de CHX-009 inferior es antecedente, no una autorización nueva.

# Antecedente — CHX-009

Iniciativa funcional determinista supervisada y módulo **CONSEJO XII**. Doce
propósitos persistidos, propuestas/abstenciones, disenso, veto independiente,
autorización humana y ejecución mediante la cola/trabajador existentes. Sin modelos,
schedulers ni modificación automática de código o reglas.

[Informe CHX-009](docs/CHX009_ALBEDRIO_REPORT.md) ·
[Manual del Consejo](docs/CONSEJO_XII.md) ·
[Propósitos y reglas](docs/CHX009_PURPOSES_AND_RULES.md).

ALBEDRIO-0001: seis ciclos, 60 decisiones, dos informes reales con referencia
convencional y cero solicitudes de modelos. Misma calidad observada y mayor
coordinación; no hay superioridad colectiva demostrada. `npm run council:verify`
comprueba evidencia sin repetir el experimento. 126/126 pruebas con PostgreSQL y
6/6 de navegador. PR #10 fusionada mediante `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`;
no iniciar CHX-010.

Presupuesto adicional CHX-009: **0 tokens**. Se conserva el saldo histórico
indeterminado y bloqueado. Ninguna de estas capacidades demuestra voluntad humana,
consciencia o autonomía permanente. Los apartados siguientes son historia.

# Historia — CHX-008-R

PR #9 fusionada por orden humana mediante merge commit `798fc4c`; se conservan
sus once commits y evidencias. `main` local sincronizada por fast-forward. Ver
[informe de aceptación](docs/CHX008R_ACCEPTANCE_REPORT.md) y
[checkpoint](DEVELOPMENT_CHECKPOINT.json).

Las misiones actuales son deterministas y requieren autorización humana. Hay
1.077 tokens históricos firmados; consumo fallido sin conciliar y saldo bloqueado.
No iniciar inferencia, CHX-009 ni servicios permanentes. La comprobación Windows
de llama.cpp usa `--version`, sin cargar el modelo.

Los apartados inferiores conservan hechos y procedimientos de fases anteriores;
sus referencias a capacidades pendientes o permisos no sustituyen este estado.

# Historia — CHX-006

Consola local ES/EN: `npm run build` y `npm run console`, luego
http://127.0.0.1:3186. Crear una frase propia; no hay claves por defecto.
[Guía e informe](docs/MANIFESTATION_REPORT.md) · [Arquitectura](docs/MANIFESTATION_ARCHITECTURE.md).
Parche de alias autorizado incorporado; 92 pruebas de motor/API y 3 de navegador.
0 inferencia, sin despliegues o servicios permanentes. Historia previa a continuación.

# Historia — CHX-005

Autodesarrollo supervisado determinista: [informe](docs/EVOLUTION_REPORT.md) y
[arquitectura](docs/EVOLUTION_ARCHITECTURE.md). EVOLUCION-0001: mejora aislada 9→12
de 12 comprobaciones y regresión rechazada 9→8. 0 tokens de inferencia.
El parche permanece separado; la consulta principal conserva su comportamiento.
`npm run evolucion:verify` verifica evidencia offline. Historia previa a continuación.

# Historia — CHX-004

Memoria con permisos, conocimiento validado y caché versionada: [sistema](docs/MEMORY_SYSTEM.md).
[Evaluación real](docs/MEMORY_EFFICIENCY_REPORT.md): 920/5000 tokens; código 3/3, individual
1/3, selectiva 3/3 (dos por código). Sin superioridad colectiva demostrada.
`npm run memoria:verify` verifica evidencia offline; no inicia inferencia.
Los apartados siguientes conservan el contexto de fases anteriores.

# Historia — CONSCIENCIA local supervisada

CHX-003 incorpora inferencia real llama.cpp/Qwen bajo demanda y adaptador Ollama
probado con mocks. Sin servicios permanentes ni API paga. Las doce identidades siguen
intactas; tres participaron en la prueba real. Ver [informe](docs/CONSCIENCIA_REPORT.md)
y [conexion y reproduccion](docs/MODEL_CONNECTION.md).

Verificacion offline: `npm run verify`; con PostgreSQL aislado: `npm run verify:postgres`.
La verificacion no descarga modelos ni inicia inferencia. El texto fundacional inferior
describe las fases previas.

# CHERUBIM XII

Versión **0.1.0-alpha**. Motor de organizaciones artificiales con fundación CHX-000
y GÉNESIS CHX-001 sintética supervisada. Independiente de Victoriosas Autopilot.
Propiedad intelectual reservada. Sin licencia de distribución ni publicación npm.

Hay exactamente doce identidades canónicas y un núcleo de infraestructura. Los agentes
conservan sus **contratos verificables** y tienen doce adaptadores sintéticos
deterministas para GENESIS-0001, sin modelos de IA, autonomía permanente ni operaciones externas.

## Requisitos y uso

Windows 11, Node.js 24.15.0 o superior de la rama 24, npm y PowerShell.

```powershell
npm ci --ignore-scripts
npm run verify
npm run diagnostico
npm run agentes
```

La instalación no requiere base de datos, servicios ni credenciales. `verify` compila
TypeScript estricto y ejecuta las pruebas mediante el runner de Node.js. Los comandos
terminan después de responder; no inician procesos residentes.

El diagnóstico escribe un evento en `var/events.jsonl`, excluido de Git. La CLI
crea un núcleo efímero por invocación y no permite despachar misiones.

## Estructura

```text
src/contracts/types.ts    Contratos de agentes, misiones, mensajes, IA y persistencia
src/core/registry.ts      Doce identidades canónicas inmutables
src/core/kernel.ts        Políticas, estados, misiones y suspensión local
src/adapters/audit.ts     Eventos JSONL locales
src/cli.ts               Diagnóstico y listado en español
tests/                   Pruebas de fundación
docs/                    Arquitectura, seguridad, contratos y decisiones
DEVELOPMENT_CHECKPOINT.json Estado real y evidencias
```

Leer [CONSTITUTION.md](CONSTITUTION.md), [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md)
y [ROADMAP.md](ROADMAP.md) antes de ampliar el sistema.

## GÉNESIS supervisada

El nuevo coordinador usa concesiones Ed25519 por misión, cancelación/revocación,
dependencias, comunicación interna y transacciones SQLite locales. CHX-000 conserva
su CLI de diagnóstico efímero; no habilita el ejecutor GÉNESIS.

- [Informe y reproducción](docs/GENESIS_REPORT.md).
- [Arquitectura y límites](docs/GENESIS_ARCHITECTURE.md).
- [Pruebas](docs/TEST_EVIDENCE.md).
- [Diagnóstico del entorno](docs/DEVELOPMENT_ENVIRONMENT.md).
- [Propuestas de skills](docs/PROJECT_SKILLS_PROPOSAL.md), sin instalación.

## CUSTODIA y economía permanente

CHX-002 autorizada y ejecutada localmente: [informe](docs/CUSTODIA_REPORT.md),
[persistencia](docs/PERSISTENCE_ARCHITECTURE.md), [claves](docs/KEY_MANAGEMENT.md),
[auditoría](docs/AUDIT_INTEGRITY.md) y [política CHX-POL-001](docs/TOKEN_ECONOMY.md).
Nueve skills locales guían desarrollo; el motor conserva independencia de Codex/ECC.

`npm run verify:postgres` usa solo el clúster temporal propio preparado y lo detiene.
El verificador independiente y el mínimo de revisión están en AUDIT_INTEGRITY.md.
La demo rechaza reiniciar un directorio existente; la evidencia firmada se verifica
sin volver a ejecutarla. CHX-003 requiere nueva autorización. Ninguna PR se fusiona.

### PRIMUM COLLOQUIUM - piloto Qwen local

PR #11, desarrollo supervisado, sin fusión. Adaptador y ledger independientes
probados con mocks; la generación real requiere una firma específica.
En Windows: `node scripts/colloquium-local-runner.mjs --check` verifica
offline los artefactos instalados; `--start` prepara una sesión temporal
para autorización humana. Ver docs/CHX009T_LIVE_PILOT.md.
### COLLOQUIUM-0002

La primera llamada local observada consumió 962 tokens y respondió de forma
incompleta. La siguiente prueba coordina MENSAJERO, SABIO y JUSTICIA en un
único motor, con una nueva firma y una sola llamada. Se conserva el ledger
original. Ver docs/CHX009T_COORDINATED_PILOT.md.
### COLLOQUIUM-0003

Se conserva el resultado real de 0002 (767 tokens, insuficiente).
Comparación controlada con Qwen 1.5B Q4_K_M verificado. Usar el lanzador
local con --start-0003, tras cerrar el modelo anterior, y firmar un nuevo
piloto. Ver docs/CHX009T_MODEL_COMPARISON.md.
### COLLOQUIUM-0004

Tres pilotos reales conservados, 2508 tokens conocidos. Cuarta prueba con
ARQUITECTO, SABIO, MENSAJERO y JUSTICIA; cuatro campos obligatorios, una
llamada de Qwen 1.5B y una nueva firma. Ver docs/CHX009T_STRUCTURED_PILOT.md.
### Cierre CHX-009-T

Cuatro pilotos reales, 3509 tokens conocidos, calidad insuficiente;
0004 rechazado con contabilidad íntegra. Cierre experimental supervisado
autorizado para PR #11. Continuidad en pausa; COLLOQUIUM-0005 propuesto,
no iniciado. Ver docs/CHX009T_CLOSURE.md.
