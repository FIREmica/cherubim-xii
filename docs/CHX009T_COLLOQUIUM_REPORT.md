# CHX-009-T — PRIMUM COLLOQUIUM

Ancla: `94f7bb48dbabccaca74061b023ed9650a0d051e5`.
Rama: `feat/chx-009t-primum-colloquium`.

## Resultado

Se implementa un prototipo local de conversación supervisada determinista con respuestas predefinidas; no existe adaptador de inferencia conectado al módulo.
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
- Se rechazan patrones de texto reservados conocidos; no se demuestra resistencia general a inyección de prompts. Las propuestas quedan en revisión requerida.
- La preparación de una concesión piloto es una firma humana persistida, pero no activa contacto ni
  ejecución de inferencia.

## Capacidades actuales

La respuesta predefinida COLLOQUIUM-0001 distingue identidad conceptual, capacidades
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

## Reanudación y validación independiente en Windows

Se recuperó el commit de Copilot 1323732c7678f25334204d5568eccfcc0b3c0ed7
en un worktree aislado, sin alterar main ni los datos de la consola previa.
La suite original de Copilot queda como antecedente, no como resultado nuevo.

- RED: el hash individual incluía el campo del propio hash vacío al crear el
  mensaje, mientras cancelación lo excluía. Se reprodujo con una prueba nueva.
- GREEN: creación y cancelación sellan el mismo cuerpo; lectura valida cada
  hash, identidades contractuales, unicidad y coherencia del cupo simulado.
- Segunda regresión: cinco solicitudes simultáneas permiten únicamente tres;
  1536 unidades de reserva simulada y cero tokens reales. No se interpreta
  dicha reserva como medición de entrada o salida de un modelo.
- Concesión preparada: se rechazan fechas incoherentes, emisión futura e
  identificadores/nonce fuera de alcance. No existe una ruta de contacto real.
- La respuesta de identidad enumera los propósitos del registro canónico.
- TypeScript: aprobado; núcleo/consola: 11/11; suite completa: 152/152 con
  PostgreSQL dedicado 127.0.0.1:55492, cero omitidas/fallidas; navegador
  Chrome: 7/7. Los servicios temporales de la prueba se detuvieron.

Las referencias de archivos documentan procedencia y hashes, no demuestran
que un modelo haya leído sus contenidos ni que JUSTICIA haya deliberado
sobre la respuesta. Los doce participantes son referencias contractuales,
no doce procesos de inferencia. Cancelación de una respuesta simulada
terminada es un marcado de historial, no una prueba de interrupción de IA.

**Estado: prototipo simulado verificado, no conversación con modelo real.**
Pendiente: adaptar el proveedor local existente, seleccionar agentes según
evidencia, validar respuestas estructuradas, implementar una contabilidad
real independiente con reserva de entrada y salida antes del contacto,
recibos y reconciliación, cancelación efectiva y autorización específica.
No se afirma que una concesión preparada en esta versión habilite una
llamada. La custodia externa, presupuesto histórico indeterminado y los
bloqueos sensibles se conservan. No se abre CHX-010 ni se despliega.

Las evidencias CHX-009-R y ALBEDRIO-0001 permanecen intactas. El manifiesto
CHX-009-R corresponde al cierre anclado en 94f7bb4, no al inventario de
una fase nueva. No se regenera ni se reescribe para validar esta rama.
## Continuación del piloto local

El cierre simulado anterior se conserva como antecedente. La continuación
implementa un adaptador local y un ledger independiente, verificados con
mocks, 158/158 pruebas PostgreSQL y 7/7 navegador. La primera inferencia
real permanece pendiente. Ver docs/CHX009T_LIVE_PILOT.md y el nuevo recibo
CHX009T_LIVE_PILOT_VALIDATION.json. No se declara superioridad colectiva.