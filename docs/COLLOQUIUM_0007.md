# COLLOQUIUM-0007 — Inteligencia híbrida supervisada

Implementación desde `32c8e2b5b5cd08c340ba8e1d2cb002333c991476`, en la misma rama y PR #12 en borrador. Main permanece `0fe769dadbaecd7db53f8c3fca6c79e76e1ccd34`. No se fusiona ni inicia CHX-010. Este documento sustituye como continuidad activa el estado anterior de preparación0006, sin modificar evidencias históricas.

## Estado y puerta humana

Se conservan seis pilotos y sus5604 tokens conocidos, reservas0.0006 rechazado por cobertura,1042 tokens (920/122), diagnóstico y308 bytes íntegros en cuarentena. Su inspección humana firmada continúa pendiente; ni estructura ni tamaños de campos permiten juzgar su significado. No se repite ninguna inferencia. El consumo histórico indeterminado de CHX-008 sigue separado y bloqueado.

Para completar la evaluación0006: iniciar consola temporal **sin proveedor ni modelo**, abrir módulo12, pulsar **«Inspeccionar cuarentena 0006»** con sesión de supervisor. La interfaz firma inspect-quarantine ligado al digest del diagnóstico. Se conserva ahora un recibo firmado de esa inspección en un documento separado, con hash y fecha, sin texto protegido ni cambio del ledger histórico. Una inspección no es admisión ni evaluación semántica completada. Verificar la firma y vinculación, revisar identidad/capacidades/límites/mejora/español/citas contra fuentes y registrar razones por campo sin publicar cuarentena. El agente no pulsa el botón en nombre del supervisor ni obtiene claves.

## Diseño y procedencia

La pregunta sigue siendo: «¿Quién eres y qué capacidades, límites y mejoras supervisadas tiene el proyecto?». El experimento está deliberadamente acotado a esta pregunta, no es un respondedor general.

|Responsabilidad|Implementación|Límite|
|---|---|---|
|ARQUITECTO CHX-08|Cuatro tareas explícitas con propietario y origen por campo|No llama modelos ni concede permisos|
|SABIO CHX-07|Identidad, alcance y límites deterministas, ligados a hashes S1/S2/S3|No incorpora cuarentena como conocimiento|
|MENSAJERO CHX-09|Únicamente nextStep y citas en JSON parcial|No puede sustituir campos deterministas; rechaza propiedades adicionales|
|JUSTICIA CHX-03|Compone y valida cuatro campos con parseStructuredReply y assessReply existentes|No certifica automáticamente verdad semántica|
|SANADOR CHX-06|Diagnóstico persistente y cuarentena ante fallo; recibo conservado|No reintenta ni aplica remedios|
|EVOLUCIÓN CHX-12|Comparación explícita de cobertura, procedencia, consumo y métricas con referencia|No proclama superioridad ni admite aprendizaje automáticamente|

La referencia **completamente determinista** usa cuatro frases revisables y el mismo validador. No construye adaptador ni contacta proveedor:0 llamadas,0 tokens. Su nextStep también es determinista; la procedencia de la referencia lo distingue de nextStep del candidato híbrido. Identidad: motor local supervisado, doce contratos y núcleo que no es agente. Capacidades: alcance aceptado de desarrollo/operación determinista. Límites: propuestas sin permisos y bloqueos históricos/sensibles. Siguiente paso: propuesta de revisión humana, sin ejecución.

El candidato híbrido fija los tres primeros campos desde SABIO y genera solo el cuarto. El esquema del transporte cambia a next-step-v1, pero la **respuesta final** conserva exactamente los criterios originales: cuatro campos distintos,20–450 caracteres y al menos4 palabras por campo, límites globales, referencias permitidas y evaluación estructural previa. No se baja ningún umbral para aceptar identity de0006. Las citas S1/S2/S3 de los campos deterministas se añaden por composición documentada; no se atribuyen al modelo ni demuestran que este haya entendido esas fuentes.

Fuentes: S1 registro canónico; S2 aceptación condicionada; S3 checkpoint raíz congelado. Los bytes de S1/S2/S3/S4 históricos se conservan. Los cambios de autorización, composición, fuentes o procedencia cambian el hash de plan y requieren nueva firma. No se envía texto de cuarentena, claves o herramientas al modelo. El contexto evita volver a generar la lista de doce contratos y omite el siguiente paso de la referencia en el prompt del candidato.

## Evaluación y evidencia

|Dimensión|Comprobado sin inferencia|Pendiente del candidato real|
|---|---|---|
|Cobertura|Referencia4/4, mismos validadores; simulaciones aceptadas y rechazadas|Cobertura del resultado realmente recibido|
|Exactitud|Hechos acotados sustentados en registro/alcance/checkpoint; nextStep es propuesta|Revisión humana de afirmaciones del modelo; español y pertinencia|
|Procedencia|Tres campos deterministas y uno potencialmente generado; fuente y propietario por campo|No confundir propuesta generada con hecho validado|
|Consumo|Referencia0; cuentas sintéticas de pruebas expresamente simuladas; desarrollo0 tokens runtime|Tokenizador real antes de chat, recibo del proveedor; denegar si entrada>1400|
|Latencia|Referencia medida con performance.now; una muestra, sin conclusión estadística|Intervalo de preparación contable/contacto/revalidación del intento; no suma ficticia por agente|
|Memoria|Snapshots RSS de proceso Node antes/después|No equivalen a pico de RAM, memoria de llama-server o memoria episódica aprendida|

La muestra de referencia, sus métricas y límites se conservan en `evidence/COLLOQUIUM-0007-VALIDATION.json`. No se comparan latencias simuladas con rendimiento de inferencia real ni se inventan tokens a partir de bytes. El candidato aún no se ejecutó: no hay mejora semántica, ahorro real de inferencia o superioridad colectiva demostrados. La referencia es una opción útil por sí sola; un modelo deberá demostrar utilidad adicional para justificar su coste.

Pruebas nuevas:13 casos incluyendo subcasos adversariales. Firma ausente/alterada/vencida, plan cambiado, concurrencia, intento único, replay, override de identidad, campo corto, citas ausentes/ajenas, duplicación, conteo excesivo, interrupción con consumo desconocido, cancelación y esquema de transporte sin herramientas. SQLite aislado comprueba persistencia. Se conservan todas las pruebas anteriores: **193/193 motor con PostgreSQL aislado**, sin omisiones; **10/10 Chrome**, incluida interfaz móvil del nuevo panel. TypeScript estricto compila. No hay dependencias nuevas; instalación/auditoría de dependencias no repetidas al permanecer package/lock intactos. No existe comando lint separado ni se inventa cobertura porcentual.

Reproducción:

```powershell
node --check scripts/verify-colloquium-history.mjs
node scripts/verify-colloquium-history.mjs --current
pwsh -NoProfile -File scripts/verify-local.ps1
npm run test:ui
```

La herramienta histórica abre SQLite en solo lectura, verifica archivos y ledgers0001–0006, fuentes congeladas, firmas, anclas y recibos; prepara el plan0007 sin crear su ledger ni contactar proveedor. Si existe recibo de inspección0006 comprueba su firma y vinculación, sin interpretarlo como aprobación semántica. Generador y verificador comparten componentes/autoridad local; no son certificación externa.

## Plan independiente listo para revisión

- PlanHash: `850318e1a78322a42cb5f715081cec85b8c2aa3021638d59655be3b0c9a4d227`.
- Modelo existente Qwen2.5-1.5B, SHA256 `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`.
- Ledger nuevo dentro de LivePilot existente: chx009t-live-pilot-0007. No otro ejecutor/scheduler.
- Una llamada; entrada1400, salida512, reserva persistente1912, techo3000; caducidad10 minutos;0 reintentos.
- Sin concesión firmada, sin intento, sin reserva ni consumo real. La UI muestra el hash antes de firmar. Concesiones anteriores no sirven.

El siguiente límite es la inspección firmada0006, no otra inferencia. Posteriormente presentar este plan al supervisor para su firma específica. La autorización de desarrollo no firma el piloto; el modelo se inicia solo con lanzador temporal verificado y guard de RAM existente. No descargar modelos ni usar APIs pagas. Un prompt que no quepa se deniega; no se recortan fuentes silenciosamente durante el intento.

## Continuidad y riesgos

Suites: procesos temporales detenidos, PostgreSQL aislado cerrado. Se prepara exclusivamente consola foreground sin modelo para la acción humana de inspección, cerrable con Ctrl+C; no es servicio permanente. Estado de la sesión en `.git/colloquium-0007-session.json`. No sustituir login o firma del propietario. No firmar/ejecutar0007 mientras se facilita inspección0006.

Persisten confianza raíz/OS/ancla compartida, custodia física externa pendiente, cuarentena sin cifrado adicional y saldo histórico indeterminado bloqueado. No se usa USB defectuoso, modifica claves reales, amplía permisos, instala GitHub App, conecta terceros o admite contenido no confiable. El checkpoint operativo es `CONTINUITY_CURRENT.json`; el raíz sigue literalmente congelado.


## Actualización tras inspección firmada0006

Firma personal de inspección verificada y texto revisado exclusivamente en la interfaz autorizada. La revisión técnica está completada; no equivale a aceptación humana ni cambia semanticTruthVerified del runtime. Evaluación por campo y razones, sin texto protegido, en `evidence/COLLOQUIUM-0006-SEMANTIC-REVIEW.json`. Identidad del proyecto incorrectamente limitada al rol comunicador; capacidades parciales; límites sustituidos por un antecedente de autorización; siguiente paso limitado a comprobar formato. No se atribuye al modelo una causa interna no demostrada. No se repite0006.

Se cerró la consola propia de inspección para preparar el lanzador completo temporal. Verifica el mismo Qwen1.5B y conserva guard de RAM2100 MiB; se observaron2627 MiB antes de preparar el lanzamiento. Nueva sesión requiere login propio. Próximo acto humano: firmar únicamente autorización0007, plan850318e1a78322a42cb5f715081cec85b8c2aa3021638d59655be3b0c9a4d227. Mismos límites de una llamada,1400/512,reserva1912,techo3000,diez minutos y cero retries. No generación automática ni firma sustitutiva. Ver recibo local de sesión para estado efectivo del lanzador.


## Resultado posterior de0007

El único intento autorizado ya fue ejecutado: RECHAZADO,558 tokens (540/18), reservas0. nextStep8 caracteres/1 palabra incumple el validador original. Concesión consumida; no repetir. Modelo/consola cerrados. Detalle en `COLLOQUIUM_0007_RESULT.md` y `evidence/COLLOQUIUM-0007-OBSERVED.json`. Las secciones anteriores de preparación son antecedentes; no reabren el plan. No se demostró ventaja sobre la referencia determinista sin inferencia.
