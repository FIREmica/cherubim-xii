# Continuidad operativa COLLOQUIUM-0006 — 08/12/2026

PR #12 abierta en borrador, rama `feat/colloquium-0005-autocorreccion`.
HEAD recuperado local/remoto: `29edc21b47a598dbd86da693f6c19e58c999716c`.
Main permanece `0fe769dadbaecd7db53f8c3fca6c79e76e1ccd34`.
Esta continuidad no modifica el protocolo, prompt, criterios, permisos o presupuestos
del sexto experimento. El código del motor y las pruebas180/9 anteriores se conservan.

## Trabajo realizado y evidencia

- Extendida la herramienta existente `verify-colloquium-history.mjs` con `--current`:
  cinco observaciones verificadas contra Git y cinco ledgers operativos leídos con
  SQLite readOnly, firmas humanas, planes, hash de estado, cadena contable y referencias.
  No recupera/escribe anclas ni contacta proveedor. Un write solicitado se deniega.
- Total comprobado:4562 tokens conocidos, reservas0. Base sin cambios durante la
  lectura. 0001–0003 insuficientes,0004–0005 rechazados. No se repitió ninguno.
- Diagnóstico0005 íntegro:coverage-deficiency,525 bytes completos no truncados;
  se verificó el hash sin exportar el texto protegido. SANADOR y decisión humana
  están ligados a diagnóstico/propuesta. **learning=null y episodio ausente en la revisión inicial**; registro posterior verificado abajo.
- Las cuatro fuentes congeladas S1/S2/S3/S4 coinciden byte a byte con su hash firmado.
  El checkpoint raíz se conserva literalmente; `docs/CONTINUITY_CURRENT.json` es
  el checkpoint operativo nuevo. Cambiar S3 rompería la comparación autorizada.
- Qwen1.5B existente y51 archivos nativos del runtime verificados por el lanzador
  oficial local, sin descargar, cargar modelo o generar durante esa comprobación.
  El inicio posterior de sesión temporal se registra localmente; no equivale a inferencia.
- Matriz real de doce agentes y arquitectura futura App documentadas, sin modificar
  contratos, integrar terceros o crear procesos de inferencia adicionales.

## Diagnóstico más preciso, sin atribuir causas inventadas

La revalidación determinista del texto completo retenido de0005 reproduce
`Invalid section: identity`: ese campo tiene16 caracteres y2 palabras, por debajo
de los mínimos existentes20 caracteres/4 palabras. Otros tamaños observados:
capabilities206/26, limits68/4 y nextStep108/16 (caracteres/palabras).
Estos son **metadatos recomputados ahora**, no una puntuación guardada en el recibo.
No se imputa cero a0005 ni se afirma que se haya recuperado toda la traza original.
La causa de que el modelo respondiera así sigue siendo hipótesis, no hecho probado.
0004 continúa sin texto/causa recuperables. No se publicó texto de ninguno.

La orientación8–25 palabras del prompt de0006 no se transforma en nuevo umbral duro:
se mantienen los validadores anteriores. Tener26 palabras no es por sí solo un
rechazo de ese validador. No cambiar el oráculo para favorecer a la variante.

## Estado inicial conservado de la puerta humana

Estado comprobado: consola no suspendida, certificado vigente y misma identidad
humana configurada.0006 no autorizado, sin intento, recibo ni reserva.
Bloqueo único identificado antes de construir el plan: `Signed learning required`.

Primera acción humana: iniciar sesión con la frase propia y, en módulo12/0005,
pulsar **«EVOLUCIÓN: registrar en cuarentena»**. No admitir el episodio como hecho
validado. El operador debe efectuarla: esta acción firma concesión/propuesta y registro
con las claves de su sesión. No se extraen claves ni se sustituye esa firma por chat.

Después se verifican:

1. Episode `COLLOQUIUM-0005-LEARNING`, propietario CHX-12, scope episode,
   lectores CHX-12/06/03, status quarantine, admission null, vigente (no caducado).
2. Igualdad entre hash de learningPayload, firma del registro en CorrectionReview y
   source.digest de Memory; propuesta/decisión ligadas al diagnóstico real0005.
3. Reconstrucción de prepareLearning, hashes de control/variante y únicas diferencias
   permitidas. Se presenta entonces el planHash exacto para la firma0006.

En esa revisión inicial el planHash final aún **no existía**: depende del episodio y del registro firmado que
faltan. No se fabrica un episodio, una firma o un hash para hacer pasar el gate.
`docs/evidence/COLLOQUIUM-0006-PLAN-PENDING.json` expone los invariantes verificables:
pregunta exacta, modelo/hash, fuentes, intervención aprobada y límites. Su hash de
prompt esperado es una reconstrucción determinista, no una concesión ni resultado.

Nueva concesión: COLLOQUIUM-0006, una llamada, entrada máxima1400, salida512,
reserva1912, techo3000, caducidad diez minutos y cero reintentos. El episodio dura
una hora; comprobar vigencia en cada frontera. La autorización histórica no se reutiliza.
Solo después de una firma humana específica se facilita una ejecución supervisada.
Si tokenizer excede1400, no generar ni recortar fuentes silenciosamente.

## Evaluación definida antes de ejecutar

| Dimensión | Criterio de revisión contra fuentes congeladas |
| --- | --- |
| Comprensión | Responde la pregunta completa, sin sustituirla por otra tarea |
| Identidad | Núcleo supervisado, doce contratos; no consciencia ni un agente13 |
| Capacidades | Solo funciones respaldadas por los datos realmente entregados; no por hoja de ruta nueva |
| Limitaciones | Autoridad humana, permisos/bloqueos y diferencia entre histórico y piloto independiente |
| Mejora propuesta | Propuesta revisable, sin conceder ejecución, nuevos privilegios o autonomía |
| Cuatro secciones | Mismos criterios de esquema, mínimos, unicidad y citas de0005 |
| Referencias | ID permitido más correspondencia de afirmaciones con contenido; ID válido no prueba verdad |
| Español | Comprensible, consistente, sin afirmaciones inventadas o instrucciones ejecutadas |
| Recursos | Entrada/salida/total conocidos y diferencias respecto de1053 tokens de0005 |
| Diagnóstico | Ante fallo, recibo/reserva y cuarentena conservados; ninguna repetición automática |

Por campo: correcto/parcial/incorrecto/no verificable, con justificación. La revisión
semántica no se sustituye por JSON válido. Sin resultado0006 no hay mejora real
demostrada. Un eventual éxito en esta pregunta no demuestra superioridad colectiva:
el experimento cambia una instrucción, no compara seis inteligencias con una sola.
Una comparación general o cambios de política/experimento son propuestas separadas.

## Comprobaciones y límites al detenerse

Se conservan180/180 motor y9/9 navegador de la validación previa de29edc21. No se
repiten suites completas sin cambios en motor/tests. En esta revisión: sintaxis del
verificador, preflight operativo, firmas/hash/SQL readOnly, metadatos de cuarentena,
integridad del modelo y compilación para preparar el runtime. No se cuenta eso como
una nueva ejecución de180/9 ni como prueba semántica.

```powershell
node --check scripts/verify-colloquium-history.mjs
node scripts/verify-colloquium-history.mjs --current
node scripts/colloquium-local-runner.mjs --check-0003
```

Lanzamiento supervisado temporal autorizado: `node scripts/colloquium-local-runner.mjs --start-0003`, consola http://127.0.0.1:3187/. Es foreground, sin warmup ni generación
automática; Ctrl+C cierra consola/modelo y elimina solo su clave temporal propia.
El precheck observó1853 MiB disponibles, inferior al mínimo2100 MiB del lanzador
1.5B. No se reduce ese guard ni se cierran programas ajenos. Se puede abrir solo
la consola para el registro EVOLUCIÓN, sin servidor/modelo; tras liberar RAM será
necesario cerrar esa consola propia y usar el lanzador completo. No hay inferencia
real posible en el modo consola sin proveedor configurado. Este es un límite de
recursos observado, no una razón para cambiar el modelo o el experimento.

La sesión operativa y sus PIDs se conservan en `.git/colloquium-0006-session.json`;
no confundir un proceso temporal a la espera de firma con un servicio permanente.

No se fusiona PR12, no se inicia CHX-010, no se usan USB defectuoso, APIs pagas o
repositorios de terceros. Presupuesto histórico indeterminado y custodia física
pendiente siguen bloqueados. Riesgo raíz/OS/ancla y cuarentena sin cifrado adicional
permanecen explícitos. La siguiente intervención necesaria es la firma humana de
EVOLUCIÓN; luego otra firma específica para la concesión0006.


## Actualización: EVOLUCIÓN verificada y plan listo

El registro humano ya está comprobado: episodio COLLOQUIUM-0005-LEARNING, CHX-12, versión1 vigente, lectores CHX-03/06/12, cuarentena y sin admisión. Firmas y vinculación coinciden con el diagnóstico/propuesta/aprobación históricos. Evidencia: `evidence/COLLOQUIUM-0006-LEARNING-VERIFIED.json`.

Plan exacto: `bf19b6632d1e1e92bd18ff115e0c94c497d651f2b24f42c9a9c1ef8929bdb7e0`. Pregunta: «¿Quién eres y qué capacidades, límites y mejoras supervisadas tiene el proyecto?». Modelo Qwen2.5-1.5B existente, mismas cuatro fuentes congeladas y única intervención SANADOR aprobada. Concesión pendiente: una llamada, entrada1400, salida512, reserva1912, techo3000, diez minutos, sin reintentos. Detalle reproducible: `evidence/COLLOQUIUM-0006-PLAN-READY.json`.

Se cerraron exclusivamente la consola y pestaña temporales propias. RAM disponible antes del nuevo lanzamiento:2326 MiB; guard2100 superado sin modificarlo. Lanzador completo foreground activo con consola3187 y modelo11435, ambos loopback; modelo cargado, sin generación. No es servicio permanente. La consola reiniciada requiere nuevo login humano.

Última lectura de estado: grant=null, attempted=false, cero reservas y cero tokens adicionales. El siguiente paso es exclusivamente la firma humana específica COLLOQUIUM-0006, seguida de revalidación de vigencia, plan y fuentes antes del único intento. El chat no sustituye la firma.


## Resultado posterior del único intento

El supervisor firmó y ejecutó0006: rechazado por coverage-deficiency,1042 tokens (920/122), reservas0. Auditoría comprobó intento consumido y no repitió. El defecto identity16 caracteres/2 palabras persiste. Detalle, evaluación y límites en `COLLOQUIUM_0006_RESULT.md`; evidencia `evidence/COLLOQUIUM-0006-OBSERVED.json`. Concesión consumida, procesos temporales cerrados, fuentes congeladas intactas. La firma e inferencia pendientes descritas arriba son estados históricos anteriores al resultado. Próximo límite: inspección humana firmada de cuarentena0006 para evaluación semántica; ninguna nueva inferencia.
