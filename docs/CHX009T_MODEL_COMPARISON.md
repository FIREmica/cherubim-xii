# COLLOQUIUM-0003 - Comparación controlada de modelo local

## Resultados observados

COLLOQUIUM-0001: 914 tokens de entrada, 48 de salida, total 962.
COLLOQUIUM-0002: 716 tokens de entrada, 51 de salida, total 767;
reducción observada 20,27%, pero calidad insuficiente en ambos casos.
0002 produjo una sola sección de las cuatro requeridas y no cumplió las
citas; respondió en inglés pese a la instrucción de idioma. SABIO recuperó
12 roles canónicos de manera determinista, no por generación de Qwen.
Total conocido de estos dos pilotos: 1729 tokens, reservas pendientes 0.
Se conserva el consumo histórico independiente e indeterminado de CHX-008.

La observación de solo lectura verificó firma, ledger, ancla, plan, fuentes
y evaluación de 0002. Ver docs/evidence/COLLOQUIUM-0002-OBSERVED.json.
El promptHash registrado vincula exactamente los mensajes de 0002.
No se copian claves ni se alteran los documentos persistidos.

## Nuevo modelo

Qwen/Qwen2.5-1.5B-Instruct-GGUF, archivo qwen2.5-1.5b-instruct-q4_k_m.gguf.
Revisión oficial dd26da440ef0330c47919d1ecae0966d24022222.
URL:
https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/dd26da440ef0330c47919d1ecae0966d24022222/qwen2.5-1.5b-instruct-q4_k_m.gguf
Bytes descargados: 1117320736.
SHA-256 esperado y observado:
6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e

Se conservó el GGUF anterior. Descarga fuera de Git en var/consciencia-runtime.
Verificación del hash antes de instalar el archivo y mediante --check-0003;
los 51 binarios existentes permanecen verificados. Sin API paga, sin generación,
sin descargar otros modelos ni cargar el nuevo durante desarrollo.

## Diseño experimental

Reutiliza LivePilot, MENSAJERO, SABIO y JUSTICIA, el esquema JSON, parámetros
de generación, pregunta y mensajes exactos de 0002. Se clona el plan firmado
de 0002 y se cambia solamente la identidad/huella del modelo y se liga la
referencia de comparación (huella del estado, recibo y prompt de 0002).
Los extractos históricos permanecen congelados; no se sustituyen por un
checkpoint nuevo. Se comprueba la referencia 0001/0002 y se reconstruye
el plan antes de reservar, antes del contacto y antes de aceptar recibo.
La evaluación de cobertura sigue siendo estructural, no prueba veracidad,
idioma correcto ni superioridad colectiva. La comparación es una observación
única y la variante de modelo incluye su cuantización y tokenizador.

Documento chx009t-live-pilot-0003, una llamada, nueva firma humana,
reserva 1912, máximo 3000, 1400 entrada y 512 salida, cero reintentos.
El proveedor rechaza tokenización y generación de un modelo distinto del
que fue configurado por el lanzador. Las dos concesiones previas no sirven.
Se conserva el bloqueo histórico, el almacenamiento y las anclas previas.
No se repite ni se reinicia un ledger para recuperar cupo.

## Pruebas

Windows: 163/163 suite con PostgreSQL aislado, cero omitidas/fallidas;
22/22 focalizadas; 7/7 Chrome, puerto de prueba 3190 aislado porque la
consola del usuario permanece abierta en 3187. PostgreSQL de prueba y
3190 cerrados. Dos casos nuevos verifican el prompt congelado, aislamiento
de tres ledgers, firma cruzada, alteración del prompt, modelo incorrecto.
Navegador bloquea 0003 sin baseline o runtime configurado; flujo completo
de inferencia probado con mocks. El nuevo adaptador no contactó Qwen real.

## Inicio supervisado

La sesión 0.5B que dejó abierta el supervisor no se termina por la fuerza.
Cerrar ese lanzador con Ctrl+C en su terminal, preservando sus datos.
El lanzador nuevo usa los mismos puertos y directorio fijo, y exige que
11435 y 3187 estén libres y al menos 2100 MiB de RAM libre para 1.5B.
Es una guarda conservadora, no garantía de que la carga vaya a prosperar.
Desde C:/CHX009T-review:

    node scripts/colloquium-local-runner.mjs --start-0003

Abrir manualmente http://127.0.0.1:3187/, autenticarse con la autoridad ya
existente, buscar COLLOQUIUM-0003 en módulo 12, firmar la autorización y
ejecutar una sola inferencia. El asistente no sustituye la firma del
supervisor ni extrae credenciales o cookies. No se ha probado aún la carga
real de 1.5B, ni se ha generado su respuesta. Cerrar con Ctrl+C al terminar.

No CHX-010, fusión, servicios permanentes, despliegues o gastos. Custodia
externa y riesgos residuales históricos permanecen pendientes.

## Resultado observado de COLLOQUIUM-0003

779 tokens, una sección de cuatro, respuesta en español y citas válidas
estructuralmente; calidad insuficiente. Ver COLLOQUIUM-0003-OBSERVED.json.
El siguiente ensayo cambia prompt y esquema, no modelo. Ver
docs/CHX009T_STRUCTURED_PILOT.md.