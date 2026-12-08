# COLLOQUIUM-0002 - Coordinación supervisada de tres roles

## Referencia real conservada

COLLOQUIUM-0001 se ejecutó en Windows con Qwen 2.5 0.5B Instruct y la
autorización firmada del supervisor. La revisión independiente de solo lectura
confirmó la firma, la cadena contable, el ancla y las huellas de las fuentes:
914 tokens de entrada, 48 de salida, total 962; reserva pendiente 0.
La respuesta menciona MENSAJERO, uno de doce nombres, sin desarrollar la
pregunta completa. No es un éxito de calidad. La respuesta simulada más larga
no se atribuye al modelo. Evidencia observada: COLLOQUIUM-0001-OBSERVED.json.
Se registran las huellas de Git y del worktree, y los índices de finales CRLF
para reconstruir exactamente los bytes del checkpoint original, sin reescribirlo.
La primera observación fue revisión 4. Al cerrar se observó revisión 5 con idéntico hash de estado, concesión, recibo, uso y respuesta. No se determinó la causa del incremento; se registró sin alterar la base. No se publica material de claves.

## Nuevo experimento

Se mantiene el modelo, la pregunta original y los límites por llamada.
No se confunde la comparación de respuestas del modelo con la cobertura
del sistema combinado. Se modifica el prompt y la selección de extractos;
no es una prueba aislada de superioridad de múltiples modelos.

- MENSAJERO (CHX-09): enrutamiento determinista de la pregunta de identidad,
  y síntesis local de cuatro secciones (identidad, capacidades, límites,
  siguiente paso) mediante una única generación de Qwen.
- SABIO (CHX-07): recupera los doce roles y propósitos exactos del registro
  canónico y capacidades documentadas del checkpoint. Conserva huellas y
  extractos acotados de tres fuentes. No necesita otra inferencia.
- JUSTICIA (CHX-03): comprueba cobertura estructural de los doce roles,
  la vinculación de las fuentes y la cobertura de cuatro secciones y citas
  de la respuesta. La evaluación se persiste con la respuesta real, si llega.
  Incluso una respuesta estructuralmente suficiente exige revisión humana:
  no hay certificación semántica ni deliberación independiente demostrada.

Los roles son funciones especializadas del mismo motor local; no se lanzan
tres procesos de modelo ni se les conceden nuevas herramientas. El listado
canónico y los datos documentales se presentan aparte de la síntesis de Qwen.
Los datos preparados no constituyen una generación real.

## Fronteras y contabilidad

Se reutiliza LivePilot, el adaptador y el ledger append-only existentes.
Documento exclusivo chx009t-live-pilot-0002 y llamada COLLOQUIUM-0002-CALL-1.
No se permite autorizar sin baseline completada con consumo conocido y
ancla íntegra. La concesión nueva vincula el plan, huella de baseline,
recibo, fuentes, pregunta, modelo y límites. La concesión 0001 no sirve
para 0002; 0001 terminal queda inmutable también ante cancelación/recuperación.
El bloque histórico CHX-008 sigue vigente.
Techo 3000, una llamada, reserva 1912, entrada 1400, salida 512, cero reintentos.
El error o la interrupción sin recibo conservan la incertidumbre.
No se autoriza borrar almacenamiento para repetir.

## Validación de desarrollo

161/161 pruebas en Windows, incluyendo PostgreSQL dedicado, sin omisiones.
20/20 focalizadas. Tres casos nuevos: aislamiento de concesiones y ledgers
con baseline inmutable, bloqueo ante consumo desconocido, cobertura y citas
sin certificar verdad. Chrome: 7/7 mediante configuración temporal aislada
127.0.0.1:3190, porque el usuario había reabierto 3187/11435. Se usó el
servidor de consola con datos sintéticos independientes; no se cambió el CLI
ni se detuvo la sesión del usuario. Puerto 3190 y PostgreSQL de prueba cerrados.
No hubo contacto con Qwen durante desarrollo ni nueva concesión real.
La prueba de navegador comprueba el bloqueo sin baseline; los casos de flujo
coordinado completo usan proveedores mock en pruebas unitarias.

## Uso supervisado

Cerrar con Ctrl+C el lanzador anterior si continúa abierto. Desde
C:/CHX009T-review ejecutar el mismo lanzador (sin crear otro almacenamiento):

    node scripts/colloquium-local-runner.mjs --start

Abrir manualmente http://127.0.0.1:3187/ e ingresar con la autoridad local
ya existente. En módulo 12, localizar COLLOQUIUM-0002, comprobar pregunta y
baseline. Firmar autorización nueva y revisar datos y límites; ejecutar
COLLOQUIUM-0002 una sola vez. Evaluar consumo conocido, cobertura de cuatro
secciones y exactitud de los datos frente a la referencia. No repetir si
el resultado es incompleto; documentarlo. No borrar la base ni el ancla.

La nueva inferencia y su calidad permanecen pendientes. No se inicia CHX-010
ni se fusiona PR #11; custodia física externa y riesgos de raíz/SO/ancla
continúan pendientes.

## Resultado observado de COLLOQUIUM-0002

767 tokens conocidos (716 entrada, 51 salida), sin reservas pendientes.
Una de cuatro secciones, citas incompletas y respuesta en inglés.
Ver docs/evidence/COLLOQUIUM-0002-OBSERVED.json. No se afirma mejora de
calidad; sigue COLLOQUIUM-0003 con el prompt congelado y Qwen 1.5B.