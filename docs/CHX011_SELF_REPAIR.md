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

## Diagnóstico y control de regresiones
`diagnoseRepair` agrupa hallazgos por regla, prioriza por severidad, ordena líneas y entrega recomendaciones sin extractos del código. Nunca produce ni aplica un parche.

La evaluación de candidatos ahora rechaza como mejora cualquier candidato que introduzca una regla nueva, aumente ocurrencias de una regla o aumente el conteo de severidad crítica/alta/media, aunque su puntuación total baje.

## Pruebas y validación local
`tests/selfrepair.test.ts` cubre reducción de hallazgos, rechazo de SHA obsoleto, bloqueo de ruta fuera de alcance, regresión nueva, caso sin cambios, diagnóstico priorizado, agrupación y ausencia de filtración de secretos.

Validación en el equipo conectado, rama `feat/chx-011-autorreparacion-supervisada`, Node v24.15.0: `npm ci --ignore-scripts` completó con 0 vulnerabilidades; `npm run verify` compiló TypeScript y ejecutó 268 pruebas: 258 aprobadas, 0 fallidas y 10 omitidas (integraciones PostgreSQL aisladas no configuradas). Código de salida 0.

## Siguientes etapas
Implementar una propuesta estructurada de diagnóstico, una ejecución de pruebas en aislamiento con límites verificables, evidencia firmada, restauración de estado y revisión humana antes de cualquier aplicación. La decisión de fusión es separada.
