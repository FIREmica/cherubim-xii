# COLLOQUIUM-0007 — Resultado del intento único

**RECHAZADO** por cobertura insuficiente. Concesión humana verificada, plan exacto `850318e1a78322a42cb5f715081cec85b8c2aa3021638d59655be3b0c9a4d227`, una llamada Qwen1.5B. Se comprobó ausencia de intentos antes de pulsar ejecutar. No hubo reintentos.

## Resultado y consumo

- Entrada540, salida18, total**558 tokens**; reservas pendientes0, recibo conocido.
- Los seis pilotos previos conservan5604; siete pilotos suman**6162 tokens conocidos**. No incluye ni resuelve consumo histórico indeterminado de CHX-008.
- Reserva→intento→recibo único, revisión4, estado/contabilidad/firmas/ancla verificados. El verificador no contacta proveedor ni cambia SQLite.
-49 bytes completos retenidos en cuarentena, hash verificado, sin publicar texto. Diagnóstico `coverage-deficiency`; causa interna del modelo no establecida.
- Revalidación determinista: `Invalid section: nextStep`. El campo generado tiene8 caracteres/1 palabra, inferior al mínimo original20/4. Se mantienen los validadores.

## Comparación con la referencia y los pilotos anteriores

|Dimensión|Referencia determinista|Candidato híbrido real|
|---|---|---|
|Cobertura|Cuatro secciones aceptadas estructuralmente|Rechazo de nextStep; evaluación agregada no realizada, no imputar puntuación0|
|Identidad/capacidades/límites|Campos deterministas de SABIO ligados a S1/S2/S3|Previstos como campos inmutables; respuesta compuesta final no aceptada|
|Procedencia|Cuatro campos deterministas|Tres deterministas, solo nextStep generado; no atribuir los hechos a la IA|
|Exactitud semántica|Alcance acotado a hechos documentados y una propuesta revisable|Semántica de texto rechazado pendiente de inspección humana firmada0007|
|Consumo de inferencia|0 llamadas/0 tokens|1 llamada/558 tokens|
|Latencia observada|Muestra de auditoría: aproximadamente2,82ms|22709,28ms registrados para conteo/contacto/revalidación del intento|
|RSS observado|59404288→59555840 bytes en proceso verificador|71438336→71393280 bytes en proceso Node de consola|

Las muestras provienen de procesos y momentos distintos. No son un benchmark de velocidad ni una medida de pico; RSS no incluye llama-server ni equivale a memoria episódica. No inventar métricas ausentes de pilotos anteriores. No se admitió conocimiento nuevo en Memory; la inspección0006 dejó únicamente su recibo separado.

Frente a0006 (1042 tokens), se consumieron484 menos (46,45%). La reducción no demuestra eficiencia útil: ambos candidatos fueron rechazados y la referencia resuelve estructuralmente esta pregunta sin inferencia. No se ha demostrado mejora semántica, generalización o superioridad colectiva. El objetivo de no regenerar hechos estáticos se implementó; el modelo sigue sin completar su encargo mínimo.

La evaluación técnica de0006 ya está completada tras su inspección personal firmada; no se reutiliza esa firma para leer la nueva cuarentena0007. No se publican respuestas rechazadas ni se fuerza su admisión.

## Diagnóstico y propuesta separada

**CONFIRMADO:** el formato del transporte permite cadenas y el resultado recibido incumple el mínimo local de nextStep. La validación final denegó correctamente su aceptación. La instrucción por sí sola tampoco garantiza cumplimiento en este piloto.

**INDETERMINADO:** por qué el modelo eligió ese contenido, su significado sin inspección autorizada y cualquier causa relacionada con hardware. La cuarentena no está truncada; no se atribuye el fallo a contexto o presupuesto sin evidencia. Los contadores inferiores al máximo no sustituyen una traza completa del proveedor.

Propuesta para revisión, **sin aplicar ni autorizar otro piloto**: evaluar restricciones de longitud mínima en el JSON Schema del proveedor, conservando la validación local de longitud, palabras, unicidad y citas. Primero probar la compatibilidad del runtime con fixtures y transporte simulado. Ello cambia el plan experimental y necesita revisión/firma independientes; no reducir mínimos, rellenar automáticamente texto del modelo o reintentar con la concesión consumida. Para esta pregunta, priorizar la referencia determinista ya disponible.

## Verificación y cierre

Se conservan193/193 pruebas de motor con PostgreSQL aislado y10/10 navegador de la implementación. No se repiten suites por registrar un resultado: src/tests y los criterios no cambian. Ahora se comprueban sintaxis del verificador, lectura firmada del ledger0007, recibo, métricas, diagnóstico, composición determinista y hashes. Evidencia: `evidence/COLLOQUIUM-0007-OBSERVED.json`; manifiesto actualizado con modos de hash explícitos.

```powershell
node --check scripts/verify-colloquium-history.mjs
node scripts/verify-colloquium-history.mjs --current
```

Modelo y consola temporales de sesión86259 cerrados con Ctrl+C tras recibo terminal. No quedan listeners propios3187/11435 ni servicio permanente. PR #12 se mantiene en borrador; main intacta. Sin fusión, nueva concesión, API paga, descarga, dependencia, privilegio o CHX-010.

Persisten custodia física externa pendiente, confianza compartida raíz/OS/ancla, cuarentena sin cifrado adicional y bloqueo presupuestario histórico. Esta evidencia local no es certificación externa. La aprobación humana del contenido no está registrada. Próximo límite, si se solicita evaluación semántica0007: inspección personal firmada, facilitada sin cargar el modelo. No otra inferencia.
