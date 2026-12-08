# COLLOQUIUM-0004 - Inteligencia coordinada con respuesta estructurada

## Evidencia previa

COLLOQUIUM-0003: 716 tokens de entrada, 63 de salida, total 779.
Respuesta en español, referencias estructuralmente válidas, una de cuatro
secciones. El prompt y las fuentes son idénticos a los de 0002.
No se demuestra superioridad general del modelo 1.5B.
Consumo conocido 0001-0003: 2508 tokens; reservas pendientes: 0.
Los estados, recibos y concesiones previos permanecen íntegros.
Ver docs/evidence/COLLOQUIUM-0003-OBSERVED.json.

## Intervención experimental

Mismo modelo Qwen 1.5B y mismas fuentes firmadas de 0003. Se modifica
el prompt y esquema de respuesta; no es una prueba aislada del efecto
de un solo cambio. ARQUITECTO descompone la pregunta determinísticamente
en identity, capabilities, limits y nextStep, con referencia documental.
SABIO aporta los doce roles y fuentes congeladas; MENSAJERO produce las
cuatro frases en una sola llamada; JUSTICIA rechaza campos ausentes,
vacíos, duplicados exactos, etiquetas anidadas o referencias no autorizadas.
Se conserva el JSON original de una respuesta estructuralmente válida
en el ledger y se comprueba su equivalencia con el texto presentado.
La evaluación anterior se conserva y se aplica al texto compuesto; las
etiquetas se generan determinísticamente, por lo que cuatro campos no
equivalen a cuatro razonamientos independientes ni prueban veracidad.
La calidad semántica y el idioma requieren revisión humana.
La arquitectura implementada se limita a esta pregunta de identidad;
no es todavía un planificador de cualquier misión ni una GitHub App.

Nueva concesión específica de COLLOQUIUM-0004, documento independiente,
una llamada, 1400 tokens de entrada, 512 de salida, reserva 1912, techo
3000, cero reintentos. El plan reconstruye y verifica las referencias
anteriores antes de autorizar, reservar, contactar y aceptar recibo.
No hay nuevas herramientas, acciones sobre GitHub ni inferencia automática.
Se conserva el bloqueo histórico y no se exportan claves.

## Validación

Windows: 166/166 pruebas con PostgreSQL aislado, cero omitidas; 25/25
focalizadas. Tres casos nuevos: planificación y separación de ledger,
rechazo de campos inválidos, esquema HTTP cerrado sin herramientas.
Chrome 7/7 con datos sintéticos en puerto temporal 3190. PostgreSQL
temporal y puerto de prueba cerrados. No se contactó Qwen durante las
pruebas. El esquema real de llama.cpp y la calidad de generación de 0004
deben verificarse en el piloto humano. No se afirma mejora ya demostrada.

## Inicio

Cerrar el lanzador anterior con Ctrl+C. Desde C:/CHX009T-review:

    node scripts/colloquium-local-runner.mjs --start-0003

Conservar el almacenamiento anterior. Entrar en http://127.0.0.1:3187/,
módulo 12, COLLOQUIUM-0004. Firmar nueva autorización y ejecutar una vez.
Evaluar respuesta completa, evidencia, veracidad, idioma y tokens frente a
0003. Si falla, registrar el resultado; no reiniciar ledger ni reintentar.
No se inicia CHX-010 ni se fusiona PR #11.

## Resultado real y cierre

COLLOQUIUM-0004: 1001 tokens (694 entrada, 307 salida), rechazado tras
recibo, sin reservas pendientes. El motivo concreto y la salida rechazada
no se conservaron. Ver docs/evidence/COLLOQUIUM-0004-OBSERVED.json.
Cierre de los cuatro pilotos: docs/CHX009T_CLOSURE.md.
No repetir el ensayo; continuidad en pausa.