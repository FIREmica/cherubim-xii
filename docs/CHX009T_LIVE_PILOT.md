# CHX-009-T - Piloto local Qwen: integración y límites

Estado: implementación del adaptador conversacional real verificada con mocks;
primera inferencia real COLLOQUIUM-0001 todavía pendiente de autorización
firmada específica y ejecución humana. No se inicia CHX-010.

Base de esta continuación: 90af838b3bb4998322607c571f9b879bd11a6e4e
sobre la PR #11 en borrador. Main y las evidencias históricas permanecen intactas.

## Implementación

- Nuevo LivePilot sobre DocumentStore e IntegrityStore, usando las funciones
  existentes de contabilidad append-only (reserva, intento, recibo, error,
  timeout e interrupción). Se conserva el bloqueo histórico CHX-008;
  inference-hold.ts no cambia. El cupo simulado anterior es independiente.
- Una sola llamada por piloto en esta entrega, dentro del máximo autorizado
  inicialmente de tres; techo 3000, reserva durable 1912 (1400 entrada, 512
  salida). No se estima uso a partir de caracteres. Pretokenización mediante
  plantilla y tokenizador del mismo proveedor. El recibo de generación se
  compara con la pretokenización; las respuestas no conformes se descartan
  pero el consumo válido se conserva.
- Concesión Ed25519 del supervisor vincula la pregunta, modelo/huella, endpoint,
  identidad CHX-09, fuentes, extractos, mensajes y límites mediante planHash.
  Caduca a los diez minutos; firmar no contacta proveedor.
- Fuentes locales cerradas: registro canónico, aceptación CHX-009-R y checkpoint.
  Se incluyen extractos acotados y sus huellas; nunca herramientas en el modelo.
  Revalidación antes de reservar, antes de generar y antes de aceptar respuesta.
- Una respuesta JSON contiene answer y evidenceIds. La validación de referencias
  es estructural, no demuestra verdad, razonamiento colectivo ni una revisión
  independiente de JUSTICIA. Los doce roles son contratos.
- Rechazo de doble ejecución y firma alterada; cancelación y suspensión abortan
  la solicitud local. Si un intento puede haber ocurrido y no hay recibo,
  se retiene la reserva, se conserva la incertidumbre y no hay reintentos.
  Un reinicio con reserva en vuelo exige recuperación humana; esta versión
  no ofrece conciliación que libere reservas de uso desconocido.
- Endpoint exclusivo 127.0.0.1:11435; redirecciones y tool_calls denegados.
  El adaptador requiere una clave efímera de sesión entregada por el lanzador
  mediante memoria, no por variables del entorno, ni por UI, ni por Git.
  La clave no sustituye protección frente a un propietario hostil o compromiso
  del sistema operativo. El endpoint local no es un entorno multiusuario.
- Lanzador foreground Windows, sin servicios permanentes, descarga, API paga,
  scheduler ni exposición externa. Antes del arranque verifica las huellas
  fijadas de GGUF y ZIP, 51 binarios y la versión de llama.cpp. Usa --no-warmup
  y --no-webui, contexto 2048, un slot y dos hilos CPU. Solo se consulta
  /health para disponibilidad, nunca generación automática.

## Preparación en Windows

En el worktree C:/CHX009T-review, ejecutar:

    npm.cmd run build
    node scripts/colloquium-local-runner.mjs --check

La verificación offline anterior pasó. No carga el modelo.

Tras revisión humana del estado y autorización de iniciar el piloto:

    node scripts/colloquium-local-runner.mjs --start

Abrir manualmente http://127.0.0.1:3187/ sin parámetros. La consola anterior
3186 no se cambia. El directorio de datos fijo es var/console-colloquium-live
en la copia principal del repositorio, distinto de los datos anteriores.
En la primera apertura crear una autoridad local de prueba y una frase de
acceso de al menos 24 caracteres; no enviarla a otras personas ni al chat.
En módulo 12, escribir una pregunta breve, firmar la autorización específica
y revisar la concesión y fuentes. Solo entonces pulsar Ejecutar una inferencia
local. No borrar la base ni el ancla para repetir el piloto.

Cerrar con Ctrl+C para que el lanzador cierre la consola y su propio proceso
llama-server. Si termina abruptamente, verificar los puertos y recuperar sin
repetir. No se ha ejecutado --start en esta entrega: compatibilidad de
arranque real, autenticación del backend y calidad/consumo de Qwen pendientes
de prueba. La verificación de hashes se limita a artefactos locales fijados
y recibos existentes, no constituye verificación remota independiente.

## Resultados de pruebas

Windows: 158/158 suite con PostgreSQL aislado, 0 omitidas, 7/7 Chrome.
Seis pruebas nuevas de piloto: firma/reserva/intento/recibo; incertidumbre
persistente; pretokenización excesiva y caducidad; cancelación; citas/contadores
incorrectos; transporte HTTP mock con esquema, sin redirecciones ni herramientas.
Prueba de navegador existente ampliada: firma y cancelación real sin contacto,
botón de generación desactivado sin lanzador. Verificación offline del runtime
y sintaxis del lanzador aprobadas. Ninguna prueba invocó un modelo real.

Riesgos residuales: raíz/SO/ancla y custodia externa pendientes, límites locales
por instancia de almacenamiento, posible respuesta infundada del modelo,
lanzador sin prueba de carga real. Eliminar DB y referencia o copiar el sistema
fuera del modelo de confianza no está permitido. No hay garantía de
resistencia a un administrador hostil ni conciliación de recibos desconocidos.

## Resultado observado y continuidad

COLLOQUIUM-0001 se ejecutó realmente con 962 tokens y cero reserva pendiente.
La respuesta fue estructuralmente válida pero insuficiente. Ver
docs/evidence/COLLOQUIUM-0001-OBSERVED.json. COLLOQUIUM-0002 reutiliza el
mismo modelo con coordinación determinista de tres roles y presupuesto
separado: docs/CHX009T_COORDINATED_PILOT.md. No hay segunda inferencia real aún.