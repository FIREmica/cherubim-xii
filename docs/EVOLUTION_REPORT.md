# EVOLUCION-0001 — Entrega CHX-005

Fecha: 2026-12-06 (America/Montevideo). PR #4 ya fusionada en main al iniciar:
b8159a883e6953fbd39e695f222668f36a1ebaec, merge observado 2026-12-06T06:13:16Z.
No se repitió la fusión. Auditoría de firmas, ACL, caché, caducidad, presupuesto y
restauración; sin bloqueantes encontrados. Suite de la base: 71/71, sin omisiones,
PostgreSQL local incluido. La deficiencia seleccionada es funcional y no bloqueante.

## Defecto real, reproducción y corrección aislada

Memory normaliza sujetos al guardar, pero consulta términos sin el mismo normalizador.
Antes de corregir: Q-ES-01/02/03 fallan para servidor de almacenamiento, servidor web
y aviso. Fixture congelado de 12 casos: inglés/español, búsquedas parciales, inexistentes,
frases negativas, ACL y memoria individual. No se cambió el oráculo entre modalidades.

Worktree: C:/Users/micahael/.codex/worktrees/chx005-experiment/cherubim-xii.
HEAD del harness probado: eeb4781 (SHA completo en evidencia). Misma fuente de Memory
que main; nuevas herramientas de evaluación en la rama CHX-005. Corrección experimental:
normalizar la consulta completa mediante normalizeSubject existente; mantener búsqueda
por términos para entradas parciales/desconocidas. Sin embeddings o inferencia.

| Ensayo | Comprobaciones correctas | Errores técnicos | Regresiones nuevas | Inferencia | Latencia total de consultas |
|---|---:|---:|---:|---:|---:|
| Base | 9/12 | 0 | — | 0 tokens | 100,9007 ms |
| Alias normalizados, aislado | 12/12 | 0 | 0 | 0 tokens | 88,7246 ms |
| Regresión solo en fixture | 8/12 | 0 | Q-EN-01 | 0 tokens | 82,9063 ms |

La corrección mejora 3 comprobaciones; todos los casos de permisos, equivalencia
lingüística, negativos y búsqueda parcial pasan. El menor tiempo NO demuestra mejora
de rendimiento: una ejecución por variante, con efectos de sistema/caché no controlados.
La ganancia demostrada es funcional. No se infiere superioridad de agentes o modelos.

Suite completa del candidato: 78/78, sin omisiones, PostgreSQL aislado. El harness de
ese punto precede a los tests de seguridad y evidencia añadidos al cierre: la suite
final de la rama es 83/83. No se afirma que ambas suites sean el mismo conjunto.

## Rechazo y restauración

Segundo candidato: modificar únicamente tests/fixtures/evolution-regression.json para
vaciar el resultado de Q-EN-01 dentro del benchmark. Ninguna regla del motor se alteró
para producir esa regresión. Baja 9→8; el coordinador lo rechaza. No se gastan recursos
en una suite adicional de un candidato que ya falla el oráculo focalizado; suitePassed
queda false. Esto es fallo funcional deliberado de fixture, no fallo de infraestructura.

Tras cada candidato se restauraron ambos archivos autorizados. Worktree limpio, fuente
principal idéntica a main. Constitución e identidades intactas. El candidato útil queda
RECOMMENDED con incorporación null; el regresivo queda REJECTED. No se incorporó
ninguno automáticamente. docs/candidates/EVOLUCION-0001-alias.patch es un artefacto
para revisión; el descriptor de regresión es texto de fixture, no un parche ejecutable.
Hash del parche útil previsto = observado:
e70aad3ed4c30d683ef53af112d893cefce8a40bd56ef5cecb12ef47cd3534ef.

## Gobernanza, memoria y pruebas

Mandato firmado: 2 intentos y 0 tokens, más estricto que el techo humano 3000. Ningún
modelo, API o servidor de inferencia se inició. Red bloqueada en el test del benchmark;
0 llamadas observadas. No se mide el consumo de tokens de desarrollo Codex.

Dos conclusiones de aprendizaje persistidas: alias recomendados y regresión rechazada.
Firmadas por la autoridad de DEMOSTRACIÓN y ligadas a evaluaciones y hechos admitidos
en Memory. Son claves efímeras nuevas, no identidad civil ni aprobación humana real de
incorporación. La orden humana autoriza esta ejecución supervisada; la demo no crea
una aprobación real para incorporar el candidato. Ver EVOLUTION_ARCHITECTURE.md.

ECC 2.2.3 aplicado para TDD y revisión de seguridad. Las nueve skills propias guían
coordinación, constitución, motor, seguridad, verificación, memoria, continuidad,
evolución y economía. Sin agentes auxiliares redundantes, hooks o instalaciones globales.

83/83 pruebas al cierre; cobertura engine/benchmark/evidence: 95,90% líneas,
84,73% ramas, 100% funciones. evidencia individual ramas 75%, no cobertura total.
npm audit: cero vulnerabilidades. Dependencias sin cambios; npm ci --ignore-scripts
verificado en el worktree aislado. SQLite cerrado y PostgreSQL local real detenido.
No se afirman checks CI remotos: no se habilitaron runners o automatizaciones.

## Evidencia reproducible sin ejecutar candidatos

`npm run build` y `npm run evolucion:verify` verifican firma y artefactos sin inferencia,
SQL o ejecución de parches. `node dist/src/evolution/benchmark.js --run` reproduce la
base actual: 9/12, conserva la deficiencia al no incorporar el candidato. Los oráculos
son JSON versionados; pruebas offline no precisan modelos. La demo entregada bloquea
repetición accidental; conservar el presupuesto/checkpoint de la fase.

Evidencia: docs/evidence/EVOLUCION-0001.json, EVOLUCION_ROOT.public.pem,
evolution-candidate-suite.txt, evolution-verify.txt y evolution-coverage.txt.
Fingerprint autoridad demo:
e68dbaa60dd68eeddd18a0577b299081dd8b0719f6e438a053df577639819082.
La raíz externa y las firmas prueban consistencia, no verdad física del host.
El log firmado del candidato conserva sus bytes CRLF mediante .gitattributes; una
prueba compara el blob Git con el hash firmado para evitar diferencias al clonar.

CHX-006 solo propuesta: revisión humana del parche, evaluación más amplia de consultas,
incorporación manual autorizada por hash y comprobación de recuperación/cancelación
multiproceso. No iniciada; requiere nueva orden. No despliegues, gastos de API,
schedulers, servicios permanentes ni modificaciones de otros proyectos.
