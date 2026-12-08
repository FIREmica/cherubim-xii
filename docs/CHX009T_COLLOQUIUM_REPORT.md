# CHX-009-T — PRIMUM COLLOQUIUM

Ancla: `94f7bb48dbabccaca74061b023ed9650a0d051e5`.
Rama: `feat/chx-009t-primum-colloquium`.

## Resultado

Se implementa un módulo local de conversación supervisada con proveedor simulado.
Permite interpretar preguntas acotadas, mostrar las doce identidades participantes
como contratos, enumerar fuentes autorizadas, conservar historial, cancelar una
conversación y preparar una propuesta que nunca concede autorización.

El módulo no contacta llama.cpp, Ollama u otro proveedor. Tampoco usa herramientas
externas, sistema de archivos arbitrario, claves ni APIs pagas.

## Controles

- Presupuesto independiente de 3000 tokens máximos.
- Máximo de tres llamadas y 512 tokens de salida por llamada.
- Cero llamadas reales, cero tokens usados y cero reintentos automáticos.
- El presupuesto histórico CHX-008 permanece separado y indeterminado.
- Suspensión humana, cancelación, integridad persistida y recuperación.
- Preguntas maliciosas se rechazan; las propuestas quedan en revisión requerida.
- Una concesión real es una firma humana persistida, pero no activa contacto ni
  ejecución de inferencia.

## Capacidades actuales

La respuesta COLLOQUIUM-0001 distingue identidad conceptual, capacidades
implementadas, capacidades verificadas, limitaciones y necesidades futuras. Las
doce identidades son presentadas como contratos de especialización; no se declara
que tengan conciencia, voluntad humana, autonomía o superioridad intelectual.

## Evidencia

- Pruebas unitarias simuladas: `tests/colloquium.test.ts`.
- Suite focalizada: 9 pruebas de núcleo/consola aprobadas.
- Suite completa: 143 aprobadas, 7 omitidas por PostgreSQL y 0 fallidas.
- Navegador: 7 pruebas aprobadas.
- Evidencia simulada: `docs/evidence/COLLOQUIUM-0001-SIMULATED.json`.
- Registro contable piloto: `docs/evidence/COLLOQUIUM-0001-BUDGET.json`.
- Verificación integral: `npm run verify`.

Los archivos anteriores distinguen explícitamente ejecución simulada de inferencia
real. Una ejecución real requiere una concesión humana posterior específica.
