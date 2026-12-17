# Evaluación técnica de CHERUBIM XII — actualización de continuidad, 17 de diciembre de 2026

## Qué es hoy

CHERUBIM XII es un prototipo privado, local-first y escrito en TypeScript para
coordinar trabajo determinista bajo una autoridad humana explícita. Su propuesta
técnica combina identidades y contratos canónicos, mandatos, misiones, cola y
workers acotados, almacenamiento SQLite, auditoría, contabilidad, herramientas y
flujos supervisados de propuestas. La arquitectura intenta denegar por defecto,
separar propuesta de autorización y conservar evidencia reproducible.

El código ya contiene más que una maqueta: hay motor de misiones GÉNESIS con
transacciones y permisos firmados, persistencia e integridad, controles de parada,
cola de operaciones, MANDATUM, contabilidad de inferencia, consola y flujos
deterministas colectivos. Sin embargo, las identidades/modelos no equivalen a doce
agentes de IA activos. Las capacidades documentadas deben distinguirse de servicios
operativos, aislamiento del sistema operativo y garantías externas.

## Estado comprobable

- `main`: `70948f9fc6e8cc12236cd145402e2d183d8a44a6`. PR #30 integró CHX-012 Fase 2H mediante `085df3bd9139876edfe69f5a175dedecf685128f`; PR #31 integró el plan CHX-013 mediante squash.
- CHX-012 mantiene fuentes específicas: inspección estructural SQLite/IntegrityStore, eventos GÉNESIS, auditoría MANDATUM y una muestra puntual del proceso Node. Esta última informa CPU acumulada y RSS, con alcance `process`, integridad `unverified` y frontera `structural-only`.
- `OperationQueue.snapshot()`, `Conscience.report/evidence` y `ConsoleOperation.view()` permanecen excluidos. No hay snapshot multifuente, ancla externa, telemetría continua ni medición de coste por misión.
- Validación documentada en PR #30: 318 pruebas, 308 aprobadas, 10 omitidas por requerir PostgreSQL aislado y 0 fallidas. GitHub Actions, workflow CHX-012, ejecución 10, terminó `success` para el head de PR #30 `5c9bb999110b4ab0d4265e0ebb6ec05b55d2d58d`. Esta evidencia no equivale a una nueva ejecución sobre el HEAD documental actual.
- Vercel reportó `success` para el merge de PR #30 y `READY` para el Preview de PR #31. No se inició un despliegue manual de producción; los previews/despliegues automáticos deben distinguirse de una aceptación funcional.
- GitHub reportó `main` sin protección y sin checks obligatorios en la consulta del 17/12/2026. No se modificó la configuración de protección en esta fase.
- Confianza declarada: `structural-only`. No existe snapshot multifuente ni raíz criptográfica externa demostrada. Firmas bajo claves suministradas no prueban por sí solas identidad civil ni custodia independiente de la raíz.
- CHX-011 sigue sin sandbox de sistema operativo. La ejecución en copia temporal conserva los permisos del usuario local y no confina código hostil.
- EDEN ya implementa organizaciones locales firmadas, catálogo, ciclo de aprobación, misiones deterministas, memoria estructurada aislada por organización y scanner estático acotado. Continúa single-supervisor local, sin tenant isolation multiusuario, billing, planificación general ni ejecución autónoma completa.
- La última evidencia versionada mantiene EDEN-0001, workers persistentes e inferencia inactivos. Esta actualización fue documental; no inició PostgreSQL, servicios, workers ni modelos.

La línea base, precedencia documental, autorizaciones y fuentes están desarrolladas en [CHX-013 baseline continuity](CHX013_BASELINE_CONTINUITY.md). La valoración cualitativa que sigue corresponde al análisis original del 12/12 y se conserva como tal.

## Mi valoración original — 12 de diciembre de 2026

Veo potencial real en un segmento concreto: orquestación supervisada y auditable de
tareas para organizaciones que necesitan límites explícitos, aprobación humana,
trazabilidad y recuperación controlada. La mejor diferenciación no sería “doce
agentes” ni autonomía general; sería demostrar que una acción propuesta, autorizada,
ejecutada y registrada mantiene una cadena de autoridad verificable y falla de forma
segura.

El potencial técnico es alto; la preparación para competir como producto empresarial
es todavía baja. Hoy es un proyecto alfa privado, con evidencia principalmente local
y determinista. Aún faltan anclas externas confiables, límites reales de aislamiento,
operación multiusuario y multi-host probada, contratos estables para integraciones,
métricas de fiabilidad en uso real, documentación de instalación/migración y pruebas
de valor con usuarios. No hay evidencia aquí de ajuste producto-mercado, ventas,
ventaja comparativa medida o cumplimiento empresarial; no conviene presentarlo como
plataforma lista para producción.

Mi principal cambio de rumbo sería reducir amplitud y fijar un caso de uso inicial:
por ejemplo, automatización interna de ingeniería que analiza y propone cambios, con
aprobación explícita y aplicación fuera del sistema hasta que exista aislamiento
demostrable. Entregar una experiencia pequeña, repetible y evaluable antes de añadir
más identidades, fases o autonomía. El producto debe ganar confianza por evidencia,
no por cantidad de módulos.

## Línea de desarrollo recomendada

1. **Consolidar estado y CI.** Mantener un solo documento de continuidad vigente,
   checks que cubran persistencia/observabilidad y resultados separados para pruebas
   que requieren PostgreSQL. Evitar que cifras o despliegues se queden obsoletos.
2. **Cerrar garantías de almacenamiento.** Documentar límites SQLite entre procesos,
   transacciones y cierre; definir si las lecturas de auditoría necesitan snapshots
   coordinados. No prometer consistencia de varias fuentes sin implementarla y probarla.
3. **Definir confianza externa.** Diseñar custodia y rotación de claves, anclaje
   independiente y verificación reproducible. Mantener `unknown` si falta evidencia.
4. **Aislar CHX-011 de verdad.** Usar un límite de SO soportado, con permisos mínimos,
   recursos acotados y salida sin secretos; hasta entonces, aceptar solo candidatos
   confiables y revisión manual.
5. **Elegir una ruta de producto y medirla.** Un piloto local supervisado, sintético
   primero, con criterios de éxito como tasa de finalización, denegaciones correctas,
   recuperabilidad, tiempo de revisión y coste. No activar inferencia como sustituto
   de validación de utilidad.
6. **Después, endurecer para equipos.** Versionado de esquema/API, migraciones,
   observabilidad privada, respaldo/restauración probados, control de acceso por
   usuario, soporte y matriz de amenazas. Recién con evidencia, estudiar servicio
   distribuido o despliegue más amplio.

## Riesgos prioritarios

- Confianza concentrada en el mismo host/administrador que puede alterar datos,
  claves y referencias locales.
- Lectores seguros son específicos por fuente; `read()`, `snapshot()` y `view()` no
  son contratos de solo lectura universales.
- No hay snapshot consistente de cola, MANDATUM, EDEN e integridad como conjunto.
- Las diez pruebas PostgreSQL no corrieron en la validación reportada; la evidencia
  SQLite no cubre el backend PostgreSQL.
- CHX-011 no confina código malicioso a nivel de sistema operativo.
- Despliegues automáticos en `main` pueden publicar los cambios web; la señal `READY`
  de Vercel no debe confundirse con aceptación operativa o evaluación funcional.
- La historia acumulada es extensa y contiene documentos con estados antiguos; la
  continuidad debe indicar cuál es vigente y conservar los demás como historia.

## Alcance de esta evaluación

Lectura del código, pruebas y documentación versionada en `main` a la fecha indicada.
No es auditoría criptográfica independiente, pentest, revisión legal, estudio de
mercado ni verificación funcional manual del sitio desplegado. La siguiente fase
requiere una orden específica; esta recomendación no activa servicios ni operación.
