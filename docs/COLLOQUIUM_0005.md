# COLLOQUIUM-0005 — autocorrección supervisada

Desarrollo autorizado desde main `0fe769dadbaecd7db53f8c3fca6c79e76e1ccd34`.
Una rama/PR draft. Sin fusión, inferencia real, dependencias nuevas ni servicios
permanentes. No inicia CHX-010 ni integración comercial mediante GitHub App.

## Funciones implementadas

| Identidad canónica | Participación funcional |
| --- | --- |
| CHX-08 ARQUITECTO | Descompone en identidad, capacidades, límites y siguiente paso |
| CHX-07 SABIO | Selecciona fuentes locales cerradas y fija sus hashes; conserva referencia0004 |
| CHX-09 MENSAJERO | Una generación como máximo con Qwen1.5B, sin herramientas |
| CHX-03 JUSTICIA | Valida JSON, campos, citas, duplicación, cobertura y alcance de propuestas |
| CHX-06 SANADOR | Propone remedios concretos por categoría, sin aplicarlos |
| CHX-12 EVOLUCIÓN | Registra comparación, recursos, incertidumbre y decisión humana; propone evaluación futura |

Son implementaciones deterministas que encuadran una sola llamada potencial; no
seis procesos o inteligencias que deliberan independientemente. Los doce contratos
y Constitución permanecen intactos. La veracidad semántica requiere revisión humana.

## Diagnóstico, protección y persistencia

Se reutiliza `LivePilot` con ledger nuevo `chx009t-live-pilot-0005`, concesión ligada
a plan/pregunta/fuentes/modelo, reserva1912 e intento durables antes de generación.
No se reautorizan ledgers consumidos ni se liberan incertidumbres. Presupuesto piloto
independiente del histórico bloqueado. Errores del proveedor, recibos inconsistentes,
fuentes/planes alterados, JSON inválido, campos incompletos, citas inválidas, secciones
duplicadas, cobertura insuficiente y revisión semántica se distinguen explícitamente.
Revisión semántica pendiente no significa error semántico demostrado.

El diagnóstico se persiste dentro del estado protegido por IntegrityStore y sus
referencias externas. Texto no confiable en cuarentena: prefijo máximo8192 bytes,
hash SHA-256 del original, tamaño y marca de truncamiento. Sin evaluación de código,
HTML o instrucciones de ese texto. Fuera del límite no se conserva el texto completo.
No se guardan salidas ni errores del proveedor en eventos/logs de auditoría.

El estado general y observador reciben solo metadatos/hash de cuarentena. Inspección
requiere supervisor autenticado/CSRF y firma humana vinculada al diagnóstico. La UI
usa textContent y JSON en texto, nunca HTML evaluado. El contenido persistente está
en SQLite local protegido por permisos del SO e integridad: **no se añadió cifrado
del contenido de diagnóstico**. No publicar SQL, dumps ni evidencia operativa privada.
Root/OS comprometidos siguen fuera de garantías; cuarentena no es sanitización.

Se corrigió una carrera reproducida: cancelación posterior al recibo con fallo de
auditoría podía terminar en completed. La suspensión ahora bloquea inmediatamente
en memoria y aborta antes de intentar persistir; la confirmación consulta ese latch
incluso después de retirar el controlador. Recibo conocido permanece contabilizado,
respuesta cancelada no se acepta. Caída sin recibo conserva reserva desconocida.
RED/GREEN y regresión específica en evidencia; no se atribuye a0004 esta causa.

## Correcciones, autoridad y memoria

El supervisor solicita propuesta determinista de SANADOR basada en diagnóstico.
JUSTICIA reconstruye la propuesta tipada y rechaza cambios en pasos, permisos o
políticas. Único efecto: proposal-only; permisos añadidos vacíos, aplicación automática
false, nueva concesión humana obligatoria. La decisión firmada permite/rechaza
**evaluación futura**, nunca ejecutar un parche, repetir generación o crear permisos.

EVOLUCIÓN conserva problema, evidencia, hipótesis no establecida, remedio, resultado
estructural, consumo simulado/real y estado firmado en el registro de correcciones.
La comparación conserva0004 rechazado,1001 tokens, cobertura/causa desconocidas;
no calcula mejora semántica ni superioridad. Una nueva comparación independiente
sería necesaria para demostrar una mejora.

Se reutiliza Memory con episodio `COLLOQUIUM-0005-LEARNING`, propietario CHX-12,
lectores CHX-12/06/03. Su hecho sintético notice apunta al hash del detalle anterior,
sin ampliar el vocabulario ni almacenar texto de modelo como conocimiento validado.
Concesión y propuesta de memoria firmadas; permanece en cuarentena hasta admisión
humana explícita, por los mecanismos existentes. No se autoaplica una corrección ni
se conecta GitHub App; una futura integración deberá preservar estas fronteras.

## Frontera futura de GitHub App — diseño, sin implementación

Una integración futura podrá adaptar artefactos autorizados de repositorio/ref/ruta
al mismo plan congelado y registro de diagnóstico; deberá vincular permisos a cada
repositorio y supervisor, conservar hashes y separar lectura, propuesta y ejecución.
El adaptador no entregará credenciales al modelo ni convertirá un diagnóstico en
autorización de escritura. Las propuestas de SANADOR y la decisión firmada existente
son el punto de revisión; harán falta otra orden y controles de aislamiento antes
de conectar repositorios de terceros. Esta etapa no instala App, cliente remoto,
webhook, credenciales, servicio, rutas de escritura ni automatización comercial.

## Reproducción y piloto real pendiente

```powershell
powershell.exe -NoProfile -File scripts/verify-local.ps1
npm run test:ui
node scripts/verify-colloquium-history.mjs
```

El verificador de historia solo lee cuatro observaciones versionadas y, si está
disponible, SQLite operativo en modo readOnly: firmas humanas, hashes de plan/estado,
cadenas contables, recibos y referencias. No abre vaults ni escribe anclas. Distinguir
observaciones locales de atestaciones independientes del proveedor. En este cierre
se verificaron las cuatro bases lógicas,3509 tokens, reservas0, base sin cambios.
0004 perdió texto/causa: no se recuperaron por inferencia ni se repitió el piloto.

**Instrucciones posteriores, no ejecutadas durante desarrollo:**

1. Revisar esta entrega y aprobar por separado un piloto real. Usar el modelo Qwen1.5B
   existente y el lanzador foreground
   `node scripts/colloquium-local-runner.mjs --start-0003`, que comprueba el artefacto fijado por SHA-256. No descargar otro
   modelo ni habilitar servicio permanente. No se inició este lanzador aquí.
2. Abrir módulo12 PRIMUM COLLOQUIUM, sección0005. Revisar pregunta, fuentes y límites.
   Pulsar «Firmar autorización COLLOQUIUM-0005» genera una **nueva firma humana** en
   sesión supervisada, con caducidad diez minutos. Esta documentación no la sustituye.
3. Solo después de esa autorización criptográfica, ejecutar manualmente0005: techo3000,
   llamada máxima1, entrada máxima1400, salida512, reserva1912, sin reintentos.
   Tokenización real se valida antes de generación; su tamaño efectivo no se midió
   aquí. Si no cabe, no generar ni adaptar el prompt bajo la firma existente.
4. Cancelar/suspender cuando corresponda. Inspeccionar diagnóstico y cuarentena;
   solicitar propuesta, registrar decisión y aprendizaje pendiente si se desea.
   No autorizar automáticamente otro piloto ni admitir respuestas como hechos.
5. Detener y cerrar la sesión temporal foreground. Conservar recibo y referencia;
   nunca reiniciar ledgers para reutilizar una concesión consumida.

Próximo objetivo recomendado: evaluación supervisada independiente de cobertura y
calidad semántica contra criterio congelado. Sigue pendiente de autorización; esta
entrega prepara el mecanismo y **no demuestra mejora real del modelo**.

## Evidencias de esta entrega

PR #12 en borrador. Implementación probada en `85bfe253c06b6c06859d7e3506d712a10ef1097e`;
SHA final de cierre documental en `.git/colloquium-0005-delivery.json`.

- Motor/PostgreSQL aislado: **178/178**, cero fallos/omisiones; conserva166 y añade12.
- Navegador: **8/8**, conserva7; escritorio/móvil, observador y cuarentena sin evaluar HTML.
- TypeScript estricto aprobado. Dependencias, Constitución y registro canónico sin cambios.
- RED real de cancelación posterior al recibo, GREEN y regresión específica conservados.
- Historia verificada:4 ledgers y4 observaciones,3509 tokens, reservas0, SQLite intacto.
- **Cero llamadas reales y tokens nuevos del runtime**; valores de mocks se etiquetan
  simulated y no se suman al consumo real. No se cuantifican tokens de desarrollo Codex.
- No hubo nuevo servidor de modelos, descarga, firma operativa, despliegue o gasto.

Evidencia seleccionada en `docs/evidence/COLLOQUIUM-0005-VALIDATION.json`,
`COLLOQUIUM-0005-HISTORY-CHECK.json`, `COLLOQUIUM-0005-SOURCES.json` y logs
`colloquium-0005-*.txt`. El manifiesto identifica fuentes/resultados y normalización
LF; no es una atestación externa. Suite repetida al corregir la carrera y añadir su
control positivo; no se repitieron experimentos históricos. PostgreSQL/webs de tests
quedan detenidos. No se ejecutó el piloto real preparado.

## Observación posterior al piloto real

0005 rechazado con 1053 tokens (857 entrada, 196 salida). Diagnóstico
coverage-deficiency verificado; 525 bytes preservados sin truncar, sin
exportar cuarentena. Propuesta SANADOR firmada y aprobada para evaluación
futura únicamente. Aprendizaje EVOLUCIÓN aún no registrado en memoria.
Cinco pilotos íntegros, 4562 tokens conocidos, reservas cero.
Ver docs/evidence/COLLOQUIUM-0005-OBSERVED.json y
docs/COLLOQUIUM_0006_PROTOCOL.md. No repetir el piloto ni interpretar
las instrucciones históricas de inicio como permiso para reutilizarlo.