# Evidencia de pruebas CHX-001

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
