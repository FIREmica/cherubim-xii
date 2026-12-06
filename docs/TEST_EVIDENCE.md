# CHX-006 — cierre 2026-12-06

Base PR #5: 83/83 y evidencia firmada válidas. RED de alias ampliados y consola antes
de implementación; GREEN después. Suite final PostgreSQL/motor/API: 92/92, sin omisiones.
Playwright Chrome: 3/3. Cobertura Node server/service/evidence: 92.99% líneas, 83.19%
ramas, 93.10% funciones; no incluye frontend. Logs evidence/manifestacion-*.
Instalación limpia sin scripts y npm audit sin vulnerabilidades. No CI remoto habilitado.
Parche exacto autorizado y rollback dry-run verificados; ningún otro candidato aplicado.
MANIFESTACION-0001 desde UI: creación, rechazo no autorizado, concesión humana, doce
resultados, auditoría, memoria validada y revisión. Tokens de inferencia 0.

# CHX-005 — cierre 2026-12-06

Auditoría base PR #4 ya fusionada: 71/71. Candidato aislado: 78/78. Cierre rama:
83/83 con PostgreSQL local aislado, cero omisiones/fallos. No son conjuntos idénticos.
RED/GREEN: ciclo ausente; benchmark y memoria; recuperación restrictiva caducada;
verificación independiente. Suspensión con disco fallido, firmas/replay, presupuesto
global de intentos, rechazo de autoaprobación y memoria de aprendizaje cubiertos.
Cobertura engine/benchmark/evidence: 95.90% líneas, 84.73% ramas, 100% funciones.
Logs en evidence/evolution-*.txt; npm audit cero vulnerabilidades. Sin CI activado.
Benchmark: base 9/12, útil 12/12, fixture regresivo 8/12. 0 inferencia real.

# CHX-004 — cierre 2026-12-06

Instalación limpia `npm ci --ignore-scripts`; suite `npm run verify:postgres`: 71/71,
cero omisiones/fallos, PostgreSQL detenido. npm audit: cero vulnerabilidades.
RED/GREEN preservados en commits: memoria ausente → ACL/versiones; contentHash
y propiedad; pretokenización/routing; verificador experimental independiente.
Cobertura engine/efficiency/evidence: líneas 98.18%, ramas 88.43%, funciones 98.11%.
engine ramas 90.80%; evidence ramas 78.05%, no se afirma cobertura total individual.
Logs: evidence/memory-verify.txt, memory-coverage.txt, memory-audit.json.
La primera suite de recuperación falló en un worker de persistence sin diagnóstico
detallado; aislada pasó, repetición completa 58/58 y cierre limpio 71/71. No se
atribuye una causa no demostrada. Sin checks remotos activados.
Experimento firmado separado: 5 llamadas, 920 tokens, 2 errores semánticos de B;
ningún fallo técnico. Las pruebas offline no gastan presupuesto de inferencia.

# CHX-003: cierre 2026-12-06

- `npm run verify:postgres`: 58/58, cero fallos u omisiones; PostgreSQL detenido.
- Cobertura engine/rules/providers: lineas 98.09%, ramas 85.13%, funciones 90.24%.
  rules individual: ramas 74.51%; no se afirma cobertura completa.
- npm audit: cero vulnerabilidades. Instalacion limpia npm ci --ignore-scripts
  verificada durante desarrollo; sin cambios de dependencias posteriores.
- RED/GREEN: uso nulo, identidad de endpoint, recuperacion, mutabilidad del request,
  caducidad antes/despues de despacho y uso cero inconsistente.
- 15 pruebas nuevas: mocks/offline. Evidencia real separada: tres llamadas, 590 tokens;
  demostracion anterior al ultimo refuerzo, prueba offline valida firma y contenido.
- Logs: evidence/consciencia-verify.txt, consciencia-coverage.txt, consciencia-audit.json.
- CI remoto no habilitado. Pruebas locales no equivalen a checks GitHub.

# Evidencia de pruebas CHX-001

## CHX-002 — cierre vigente

Se preserva abajo la evidencia histórica CHX-001. Cierre CUSTODIA: **43/43** pruebas,
0 fallos y **0 omitidas**, mediante npm run verify:postgres. La ejecución incluyó las
dos pruebas de PostgreSQL real. Transcripción: docs/evidence/custodia-verify.txt.
Sin PostgreSQL, la suite omite explícitamente esas dos pruebas; no equivale al cierre.

Instalación npm ci --ignore-scripts correcta (19 paquetes instalados, 20 auditados).
Driver pg 8.23.1 y tipos fijados en lockfile. npm audit informó 0 vulnerabilidades.
Skill Creator validó los nueve SKILL.md, con PyYAML 6.0.3 instalado solo en var.

Cobertura focalizada del código CUSTODIA y puerto: líneas **96,85 %**, ramas **82,45 %**,
funciones **100 %**. Ver docs/evidence/custodia-coverage.txt. No incluye el harness demo
ni la CLI verificadora. Verificador tiene 65 % de ramas: no se afirma exhaustividad.
La cobertura de regresión GÉNESIS quedó en 97,44 % líneas/87,19 % ramas/98,04 % funciones;
esa medición posterior omitió PostgreSQL, cuya prueba completa está en el log anterior.

| Garantía nueva | Evidencia |
|---|---|
| Puerto común y conformidad real | persistence.test.ts y custody-conformance.test.ts, ambos backends |
| Rotación, revocación, autoridad separada | custody.test.ts, vault.test.ts y escenario 7 |
| Presupuesto global/misión/agente y routing mínimo | custody.test.ts, certificados/concesiones firmados |
| Contexto reducido sin perder resultados | custody-evidence.test.ts recalcula 123777/5701 bytes desde estado firmado |
| Caché invalidable y deduplicación | custody.test.ts: caliente/fría, invalidación raíz y nonces |
| Interrupción y recuperación | demo: proceso SQLite sale 73; conformidad: proceso PG sale sin COMMIT |
| Restauración y antirollback con ancla | evidencia revisión152, rechazo mínimo153, restauración cruzada |
| Claves cifradas y no sobrescritura | vault.test.ts: passphrase incorrecta, raíz distinta y creación exclusiva |

Revisión independiente GÉNESIS: RED 55a415c/e80fac0 → GREEN 212e8f7 (PR #1, 29 pruebas).
Persistencia: RED c9889e3 → GREEN 0eb31fc. Custodia: RED 1f3c490 → GREEN 451ec6c.
Revisión de cierre: RED 6b9f118 → GREEN 271f4d1 (cola por archivo y vault), RED d086047
→ GREEN 622b801 (resultado validado antes de COMMIT), RED 69f32d7 → GREEN a842559
(cancelación atómica por retiro de clave). No se eliminó la secuencia RED/GREEN.

La demo final contiene 8/8 escenarios; checkpoint independiente y comparación de bytes
verificados. La suite no prueba modelos, PostgreSQL alojado, fallo de disco físico o CI
remoto. PostgreSQL temporal fue detenido después de cada ejecución final.

## CHX-001 — evidencia histórica

Validación final local 2026-12-04. Node.js 24.15.0, npm 11.12.1, TypeScript 7.0.2,
SQLite nativo 3.51.3. Sin dependencias de producción nuevas.

| Comando | Resultado |
|---|---|
| npm ci --ignore-scripts | Instalación limpia correcta; 4 paquetes instalados |
| npm run verify | Compilación estricta correcta; **27/27** pruebas, 0 fallos/omitidas |
| npm run test:coverage | 27/27; umbrales agregados 80 % superados |
| npm audit --audit-level=low | 0 vulnerabilidades informadas |
| CLI preparar/autorizar/ejecutar/verificar | GENESIS-0001 completada y verificable offline |

Transcripciones: `docs/evidence/verify.txt`, `coverage.txt`, `npm-audit.txt`. Evidencia
de misión: `docs/evidence/GENESIS-0001.json`. No son pruebas de IA real.

## Correspondencia con los requisitos

| Garantía | Prueba / evidencia |
|---|---|
| Doce identidades, cuatro órdenes, núcleo separado | foundation.test.ts: diez pruebas originales conservadas |
| Participación y resultados individuales | genesis.test.ts y evidencia versionada: 12 outputs, 11 mensajes, aceptación de CHX-12 |
| Autorización humana limitada | Firma falsa, autoridad inválida, plan alterado, ausencia de concesión y expiración rechazados |
| Competencias y DAG | Identidad CHX-13, competencia ajena, ciclo, dependencia ausente y duplicados rechazados |
| Cancelación persistente y en vivo | genesis-process.test.ts: supervisor cancela mientras proceso ejecutor permanece vivo; conserva 2 outputs |
| Recuperación | Proceso sale con código 73 con transacción sin commit; rollback y recuperación desde otro proceso hasta 12 outputs |
| Prevención de duplicados | Dos procesos concurrentes, mismo DB: solo 12 outputs y 12 eventos task.completed |
| Revocación/replay | Nonce repetido, concesión repetida y concesión revocada rechazados; revertir flag revoked no elude evento |
| Integridad | Mutaciones de evento, tarea, mensaje, resultado, concesión y estado cancelado impiden continuación |
| Límite automático | Concesión de 2 pasos termina limitada; fecha expirada detiene sin ejecutar |
| Reproducción offline | Recalcula resultados; compara dos ejecuciones; rechaza alteraciones de evidencia |
| Ausencia de efectos externos ensayados | CLI con fs restringido y preload que aborta red/subprocesos; sin imports de proveedores o paquetes externos del motor |

## TDD y secuencia de commits

- Plan previo: fa77b40.
- RED 84caf1c: TS2307 por coordinador aún no implementado; errores de tipos derivados.
- GREEN 53ea2ef: mismo objetivo compiló y las 18 pruebas existentes pasaron.
- RED 90b7674: alteración del estado persistido no era detectada.
- GREEN 213f37c: control de outputs/mensajes contra eventos; 21 pruebas.
- RED 00bca65: CLI supervisada aún ausente; fallan sus pruebas de aceptación.
- GREEN 44d1794: CLI/evidencia implementadas; 23 pruebas.
- RED 5a458e0: se podía eludir cancelación alterando el estado persistido.
- GREEN 84b240e: estado contra auditoría y límite temporal; 24 pruebas.
- 7e9ebd4: pruebas adicionales de cancelación en vivo, evidencia y ausencia de efectos.
- RED a46ec30 / GREEN bbdf0f7: rechazar estado falsificado en evidencia offline.
- Cierre: se añade la prueba de evidencia versionada para total 27.

No se reescribió ni eliminó la secuencia RED/GREEN; todos esos commits pertenecen a
feat/chx-001-genesis. Se corrigieron errores de placeholders SQL durante el primer
ciclo GREEN. Ningún fallo se declaró aprobado antes de volver a verificarlo.

## Cobertura y límites

Cobertura agregada **del código nuevo `dist/src/genesis/*.js`**: líneas 98,33 %, ramas
87,37 %, funciones 98,90 %. No es cobertura de todo el repositorio. La cobertura de
ramas de CLI es 35,71 %; quedan caminos de errores por ampliar. El umbral es agregado,
no por archivo. No se afirma exhaustividad ni tolerancia demostrada a corte eléctrico
físico: se probó terminación abrupta de proceso y rollback SQLite.

La instrumentación de efectos no equivale a un sandbox de seguridad para código
hostil. La auditoría no tiene anclaje externo ni reloj confiable. Los modelos y bases
externas no están conectados y no se evaluaron.

Checks remotos: se detectó un contexto Vercel fallido (`Deployment was blocked`)
de una integración existente. No es una prueba del motor ni un CI verde. Se añadió
git.deploymentEnabled=false en vercel.json; no se hicieron despliegues manuales.
