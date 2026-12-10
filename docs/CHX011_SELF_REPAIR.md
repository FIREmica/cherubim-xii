# CHX-011 — autorreparación supervisada: primera entrega

## Alcance implementado
`evaluateRepair` compara el texto original con un candidato sin escribir en disco. Comprueba ruta acotada a `src/` o `tests/`, tamaño máximo 400000 bytes, ausencia de NUL y SHA-256 esperado del original (protección frente a origen obsoleto). Reutiliza `scanSource` de EDEN y devuelve ambos diagnósticos, hashes, señal de mejora y estado de propuesta. El resultado siempre exige aprobación humana y siempre es no ejecutable.

## Límites de seguridad y calidad
- No genera automáticamente parches; evalúa un candidato aportado externamente.
- No ejecuta código, comandos, tests, git, modelos ni despliegues.
- El escáner es heurístico y estático: una menor puntuación no demuestra corrección funcional ni seguridad. La aprobación humana y las pruebas aisladas son etapas futuras independientes.
- La evaluación no persiste evidencias firmadas ni aplica rollback: no se afirma autorreparación operativa.
- No habilita EDEN-0001 ni cambia sus firmas.
- El control de ruta es sobre la cadena lógica, no una garantía contra enlaces simbólicos; por eso no se accede al filesystem.

## Pruebas añadidas
`tests/selfrepair.test.ts`: reducción de hallazgos, rechazo de SHA obsoleto, bloqueo de ruta fuera de alcance, rechazo de falsa mejora y caso sin cambios.

## Validación pendiente
Ejecutar `npm run verify` en un entorno Node >=24.15 con dependencias instaladas. Las pruebas **no fueron ejecutadas** desde el conector GitHub; no se declara un resultado aprobado.

## Siguientes etapas
Implementar una propuesta estructurada de diagnóstico, una ejecución de pruebas en aislamiento con límites verificables, evidencia firmada, restauración de estado y revisión humana antes de cualquier aplicación. La decisión de fusión es separada.
