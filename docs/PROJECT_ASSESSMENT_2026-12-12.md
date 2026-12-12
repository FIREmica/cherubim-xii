# Evaluación técnica de CHERUBIM XII — 12 de diciembre de 2026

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

- `main`: `dbc071e32fc3fbec0820ed6c4dbf3c5af5d47638`; PR #23–#26 integradas.
- CHX-012 observa un conjunto acotado de eventos GÉNESIS y auditoría MANDATUM; el
  inspector SQLite y el lector MANDATUM evitan las rutas de lectura con recuperación
  o despacho dinámico peligroso cubiertas por las pruebas.
- Confianza declarada: `structural-only`. No existe snapshot multifuente ni raíz
  criptográfica externa demostrada. Firmas bajo claves suministradas no prueban por
  sí solas la identidad civil del titular ni la custodia de la raíz.
- Validación local sobre el árbol de código que coincide con `main`: compilación
  correcta; 313 pruebas, 303 aprobadas, 10 omitidas por PostgreSQL aislado no iniciado,
  ninguna fallida. `npm audit` informa cero vulnerabilidades conocidas.
- Vercel produjo automáticamente un deployment de producción `READY` después de la
  fusión de PR #25. No fue un despliegue manual de esta tarea ni demuestra por sí solo
  el comportamiento de extremo a extremo en producción.
- Vercel informó un Preview `READY` generado automáticamente al abrir PR #26; la PR
  luego se integró mediante `dbc071e32fc3fbec0820ed6c4dbf3c5af5d47638`.
- CHX-011 sigue sin sandbox de sistema operativo. La prueba en copia temporal ejecuta
  procesos con los permisos del usuario local; no debe tratarse como confinamiento
  para código hostil. EDEN-0001, workers persistentes e inferencia no se activaron.

## Mi valoración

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
