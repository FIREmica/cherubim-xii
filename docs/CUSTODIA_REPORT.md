# CHX-002 — CUSTODIA

Fecha: 2026-12-04, America/Montevideo. Trabajo local supervisado, sintético, sin modelos.
Base candidata auditada 28fe28f655347b0ca5376ddb62e64c4c515e249b. Se reprodujeron las
27 pruebas iniciales y una revisión independiente focalizada encontró tres defectos.

## A — Auditoría de GÉNESIS

| Hallazgo | Corrección en PR #1 |
|---|---|
| Autorizar confirma DB antes de grant.json; EEXIST podía impedir controles | La concesión se recupera transaccionalmente de DB; archivo no es fuente de autoridad |
| Denegación ajena invalidaba evidencia legítima | Verifica cadena global y filtra eventos de misión para sus invariantes |
| Cancelación imposible sin firma después de completar era aceptada | Verifica terminales y controles firmados |

RED 55a415c/e80fac0 y GREEN 212e8f7. Candidato corregido:
212e8f722abb141503f4bf6b0db64c9c16b69862, **29 pruebas aprobadas**. PR #1 está abierta, sin merge; al cierre figura preparada para revisión (isDraft=false),
estado que este trabajo no modificó. CUSTODIA parte de ese SHA; no se reinició GENESIS-0001.
Las doce identidades, cuatro órdenes, funciones y constitución se conservan.

## B–D — Consolidación

Nueve skills locales en .agents/skills, validadas con Skill Creator (PyYAML 6.0.3 solo
en var, sin instalación global). Ver política permanente TOKEN_ECONOMY.md y criterios
de activación de cada SKILL.md. No son agentes nuevos ni dependencia del runtime.

Puerto DocumentStore independiente; SQLite y PostgreSQL 18 local real. Custodia de
claves cifradas, separación raíz/supervisor/agentes, certificados rotables/revocables,
nonces, concesiones limitadas, presupuestos y checkpoints firmados. La revisión de
cierre encontró y permitió corregir bloqueo entre conexiones SQLite, error después
de COMMIT y misiones sin suspensión utilizable tras rotación. Ver TEST_EVIDENCE.md.

claves.zip y supabase.txt se excluyen sin abrirlos o borrarlos. No usar la ausencia de
patrones conocidos como garantía absoluta de que jamás exista un secreto.

## E — CUSTODIA-0001

Evidencia compacta: docs/evidence/CUSTODIA-0001.json. Checkpoint raíz firmado, revisión
152; huella 8a614c41778b543fc9b4621d7b33efe386f5d2ab8453c5728e16f53541dd37c9.

| Escenario | Resultado real |
|---|---|
| 1. Autorización correcta | Doce resultados individuales, misión completada |
| 2. Autorización inválida | Firma rechazada, cero resultados |
| 3. Duplicado | Creación repetida rechazada; paso terminal no duplica resultados |
| 4. Revocación en ejecución | Tras dos resultados, no confirma otro paso |
| 5. Interrupción abrupta | Proceso sale 73 con transacción abierta; rollback conserva 2 resultados y recuperación completa 12 |
| 6. Evidencia alterada | Verificador independiente rechaza mutación |
| 7. Rotación | Misión anterior cancelada atómicamente; nueva época completa misión con nueva clave |
| 8. Restauración | SQLite y PostgreSQL restauran checkpoint con mismo digest |

Cada resultado incluye agente, decisión y hashes de dependencias. Los doce adaptadores
intervienen en las misiones integrales; el estado firmado permite comprobar cada aporte.
Son los mismos algoritmos sintéticos de GÉNESIS, no inteligencias o investigación reales.

La ejecución adicional de economía compara contexto completo/frugal con caché fría:
123777 contra 5701 bytes, diferencia 118076, mismo digest final
6239a731a1f1bf22685fc318905680ebf1453ae25dd30c011283e5a77240da58.
Consumo de modelos 0; ahorro de tokens no medido. No extrapolar al consumo de Codex.

## F — Preparación y siguientes límites

AI_PROVIDER_CONTRACT.md diseña interfaz, contexto individual, validación, defensa de
inyecciones, herramientas explícitas y comparación individual/colectiva. Nada se activa.
Se propone CHX-003 — CONSCIENCIA como diseño/evaluación bajo presupuesto humano nuevo;
no iniciada ni autorizada por este informe.

Persistencia usa documentos completos acotados; no es almacenamiento optimizado para
escala. La raíz y mínimo de revisión deben custodiarse fuera del ledger. No se prueba
identidad civil, HSM, antirollback sin ancla externa, corte eléctrico físico o aislamiento
frente al dueño del OS. Las claves de demostración son desechables, sin passphrase retenida.

## G — Entrega y CI

43/43 pruebas con PostgreSQL, ninguna omitida; cobertura focalizada 96,85 % líneas,
82,45 % ramas y 100 % funciones. npm audit: cero vulnerabilidades informadas.
PostgreSQL temporal detenido al terminar. Sin servicios permanentes, gastos o despliegues.

PR CUSTODIA en borrador con base feat/chx-001-genesis, dependiente de PR #1. main
debe permanecer en 25428bcc9208a9d39a3c1984421a86f808d9e46b. El checkpoint y recibo
local .git/chx002-delivery.json registran SHA/URL final evitando autorreferencia.

No hay CI remoto activo. Se entrega docs/ci/validate.workflow.yml.example inactivo,
manual, para runner Windows aislado ya existente; no se instaló ninguno ni se activó
GitHub Actions privado o facturable. vercel.json mantiene autodespliegues deshabilitados.
La suite reproducible local es npm run verify:postgres; no confundirla con checks remotos.

Entrega: https://github.com/FIREmica/cherubim-xii/pull/2, PR única CUSTODIA en borrador
con base feat/chx-001-genesis, dependiente de PR #1. Sin merge. Recibo final local
.git/chx002-delivery.json contiene el SHA local/remoto y verificaciones de cierre.
