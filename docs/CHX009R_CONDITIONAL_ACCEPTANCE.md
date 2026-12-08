# CHX-009-R — aceptación técnica condicionada para revisión humana

Estado: **PREPARADA; PENDIENTE DE REVISIÓN HUMANA**. Fecha: 07/12/2026,
America/Montevideo. Exclusivamente FIREmica/cherubim-xii, `C:\CHERUBIM-XII.C`,
`feat/chx-009-libre-albedrio`, PR #10 ya fusionada mediante `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`. Main remoto está en `c016aeed6a988f06ca0dc9222b163fde2138436a`. Referencia de esta orden:
`24d23d1ec89b3981a7795eb488038cba6a94642f`. Main avanzado a `c016aeed6a988f06ca0dc9222b163fde2138436a`.

## Decisión propuesta y alcance

**APTA CON CONDICIONES para desarrollo y operación determinista local supervisada**
ya autorizados. No se propone aceptación operativa incondicional. La ausencia de
custodia física offline no bloquea desarrollar, probar con claves aisladas o usar
los diagnósticos locales existentes con autorización humana vigente y referencias
locales íntegras. No autoriza nuevas capacidades, efectos, permisos, sesiones
permanentes ni reactivación de datos restaurados.

Condiciones: máquina/sesión controladas por el propietario, integridad de SQL y
referencias actuales verificada, Constitución y fuentes vigentes, concesión humana
específica para cada ciclo/plan/cola, caducidad y presupuesto determinista respetados,
suspensión disponible. Ante anomalía de integridad o compromiso de raíz, suspender.
Proponer o visualizar una iniciativa nunca concede permiso de ejecución.

**Deep y cualquier revisión mediante servicios pagos quedan retirados como requisitos
presentes o futuros.** No se contratarán ni se dejan como dependencia de cierre.
Se conservan informes, resultados y menciones históricos; su ausencia registrada no
representa una tarea pendiente ni impide esta aceptación condicionada. Verificación
local reproducible y revisión humana son las vías de aceptación de este alcance.

## Investigación de iniciativa repetida

| Observación / hipótesis | Clasificación | Resultado y evidencia |
| --- | --- | --- |
| Un mismo INI aparece en dos ciclos | CONFIRMADA en reproducción | Al alternar Consejo/referencia convencional, o al reevaluar tras TTL, mismo efecto+hash de fuente produce mismo INI |
| Causa exacta de la sesión manual original | INDETERMINADA | No se aportó traza de estrategia/fechas; no se atribuye retrospectivamente una causa específica |
| Dos ciclos vigentes, misma estrategia, producen otra propuesta equivalente | REFUTADA en escenario probado | Se deduplica por effectKey durante vigencia |
| El segundo ciclo hereda la autorización del primero | REFUTADA en escenarios probados | Grant y plan incluyen ciclo; grant alterado, plan cruzado y hash reciclado se rechazan sin mutar estado |
| Repetir botón autorizar crea dos trabajos | REFUTADA en escenario probado | Un job idempotente para el mismo ciclo; misión diferente para el segundo, sin grant implícito |
| Propuesta del segundo ciclo con enlace reciclado llega al ejecutor | REFUTADA en escenario probado | ConsoleOperation niega grant; cola no reclama esa propuesta; attempts0, resultnull |

Tres regresiones nuevas en `tests/council-cycle-isolation.test.ts`. Se reproduce la
repetición de identificador, **no un defecto de autorización**. No se modifica el
motor ni los identificadores históricos para ocultar esa repetición. No corresponde
inventar un RED de seguridad: las regresiones pasan sobre la implementación existente.
Dos autorizaciones humanas independientes y válidas sí pueden permitir dos
diagnósticos; esa revisión deliberada no equivale a duplicación no autorizada.

## Custodia offline y riesgos residuales

Procedimiento USB en [ROOT_CUSTODY](ROOT_CUSTODY.md): medio ya disponible,
identificación humana, paquete público mínimo, firmas y hashes, recibo de cotejo,
anotación externa del último checkpoint, expulsión y desconexión física. **PREPARADO /
NO APROVISIONADO**. No se enumeró ni escribió un USB; no se firmó con claves reales,
exportó un secreto ni transfirió un respaldo operativo. Aprovisionar exige orden
específica y evidencia física; la documentación no sustituye esa evidencia.

| Riesgo residual | Impacto | Condición de aceptación / bloqueo conservado |
| --- | --- | --- |
| Compromiso conjunto raíz/OS/ancla | Crítico | Fuera de garantía local; suspender todas las operaciones ante sospecha. Sin HSM, certificación o seguridad absoluta |
| USB inexistente, sustituido, antiguo o sin recibo | Alto | No habilita recuperación/operación sensible. Anotación independiente y comprobación de actualidad pendientes de aprovisionamiento |
| Datos restaurados / revocaciones o permisos antiguos | Alto | Mantener cuarentena; no activar ni recuperar autoridad por restaurar. Referencia ausente/dudosa falla cerrada |
| Uso fallido histórico indeterminado | Alto | Conocido1077, fallido/saldo null. Inferencia bloqueada; cero presupuesto nuevo, sin conciliación ficticia |
| Reutilización legítima de iniciativa con otro ciclo | Medio operativo | Cada ejecución requiere concesión nueva; el INI solo no identifica una ejecución |
| Implementación/verificador comparten raíz y primitivas | Límite de confianza | Independencia de flujo, no absoluta; custodiar huella externa y Git de referencia confiables |

Inferencias, APIs pagas, exportación de secretos, cambios de claves operativas,
ampliación de privilegios, efectos externos, despliegue, servicios permanentes y
CHX-010 permanecen fuera de autorización. PR #10 fue fusionada mediante
`859a43056e3a8dfe820d0c36e3d7c6725de0a74f`; no se reabre esa fase ni se marca
la aceptación como autorización de CHX-010. La aceptación propuesta no elimina
controles existentes.

## Validación y conservación

**146/146 pruebas con PostgreSQL aislado, cero fallos/omisiones**: las143 anteriores
sin modificar y tres nuevas. TypeScript estricto aprobado dentro de `npm run verify`.
Log: `docs/evidence/chx009r-closure-suite.txt`; prueba focalizada:
`docs/evidence/chx009r-closure-focused.txt`. PostgreSQL temporal detenido por finally.

Sin cambios en código operativo `src`, UI, Constitución, identidades, dependencias ni
claves operativas. Las6 pruebas previas de navegador se conservan con su evidencia;
no se repiten porque no cambió la interfaz. Audit0 y npm ci anteriores son históricos,
no se atribuyen a una ejecución nueva; lockfile conservado. Lint no configurado y
cobertura no usada como criterio; no se instalan herramientas para inflar la entrega.

ALBEDRIO-0001 sin repetir, bytes originales y verificador conservados: seis ciclos,
60 decisiones, dos informes reales, equivalencia con referencia convencional, mayor
coordinación; superioridad no demostrada. Esta revisión usa cero llamadas reales y
cero tokens nuevos del runtime; tokens de desarrollo Codex no se declaran cero.

Manifiesto previo, logs y recibos firmados permanecen intactos. Un nuevo manifiesto
`CHX009R_CLOSURE_SOURCE_MANIFEST.json` enlaza las fuentes/resultados actuales. El
verificador contrasta el manifiesto previo con los blobs Git del HEAD de referencia,
además del inventario/hash actual; no reescribe historia para hacer pasar comprobaciones.

```powershell
powershell.exe -NoProfile -File scripts/verify-local.ps1
node scripts/verify-chx009r-evidence.mjs
npm run council:verify
```

## Acta preparada para el humano

| Criterio | Estado técnico | Pendiente humano |
| --- | --- | --- |
| Desarrollo/pruebas y diagnóstico determinista bajo controles existentes | APROBADO para propuesta condicionada | Revisar y aceptar expresamente este alcance limitado |
| Deep/revisión paga como requisito | RETIRADO por orden humana | Ninguno; historial conservado |
| Repetición entre ciclos y no duplicación no autorizada | APROBADO en escenarios descritos | Revisar evidencia; causa exacta del incidente manual sigue indeterminada |
| Custodia USB | PROCEDIMIENTO PREPARADO; aprovisionamiento NO REALIZADO | Si se desea, ordenar después una operación física específica sin exportación implícita de secretos |
| Operaciones sensibles/recuperación activa/inferencia | BLOQUEADO | Esta aceptación no las habilita |
| Fusión de PR #10 | COMPLETADA | Merge commit `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`; no autoriza CHX-010 |

SHA final, estado fusionado/privacidad, cotejo local/remoto, árbol limpio y procesos
detenidos se registran en `.git/chx009r-conditional-delivery.json`. La firma de esta
acta humana no está simulada ni sustituida por una salida de tests o de Codex.
