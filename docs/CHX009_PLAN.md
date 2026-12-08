# CHX-009 — plan y criterios previos al experimento

Base autorizada: 37525f15195c49e140d302c126ac28b689347e3b. Una rama y una PR
borrador; sin modificar main, fusionar ni iniciar CHX-010. No había implementación
parcial local/remota al recuperar. Se mantienen los bloqueos de inferencia.

## Diseño

Consejo XII es un registro de gobernanza determinista sobre DocumentStore, no un
orquestador ni memoria paralelos. Los propósitos derivan de los contratos canónicos,
se versionan y se anclan mediante firma raíz. Observaciones bajo demanda mediante
herramientas locales existentes. Doce evaluaciones por ciclo; máximo cuatro
observaciones, tres propuestas, una ronda y cero reintentos automáticos.

Las decisiones no autorizan. Solo el supervisor puede conceder ejecución a una
recomendación vigente, vinculada a su evidencia. Se reutilizan OperationQueue,
trabajador, herramientas, firmas y Memory. El veto se comprueba antes de recomendar,
autorizar y ejecutar, incluso si existe mayoría favorable. Una referencia vinculada
al Consejo acompaña la misión y el trabajador valida su concesión y fuentes.

Las conclusiones se conservan con identidad y razones; las opiniones se ponderan con
reglas explícitas, sin simular modelos. Suspensión y cancelación reutilizan la cola.
Aprendizaje: notificación estructurada con fuente del resultado en Memory, primero
en cuarentena y después admisión humana; no amplía el vocabulario sintético existente.

## Fuentes y escenarios

Fuente real: análisis autorizado de src/operation/runtime.ts y hashes de Constitución
y package.json. Se evalúa la visibilidad del diagnóstico del trabajador, una necesidad
local observable; no se aplica ni regenera un parche de ingeniería ya entregado.
La ejecución útil será un diagnóstico/informe de solo lectura con herramientas
existentes. Escenarios controlados separados: evidencia insuficiente, sin necesidad,
acción constitucionalmente prohibida con mayoría favorable y coste desproporcionado.
La interfaz distingue siempre fuente real y fixture controlado.

## Comparación preestablecida

Consejo y referencia convencional recibirán la misma observación, fuentes,
permisos, herramientas y topes. La referencia aplica un filtro/puntuación convencional
sin doce opiniones; comparte las reglas de veto y autorización. No es un competidor
de IA ni un benchmark general. Se medirán detecciones válidas, falsos positivos,
propuestas útiles, rechazos/abstenciones correctos, verificaciones, tiempo y unidades
de coordinación. Los identificadores/salidas de informe pueden diferir; el criterio
de éxito será el mismo informe local válido y cero generación de modelos.

Escalas enteras 0..5. Evidencia <3 o confianza <3 exige revisión; riesgo >3 rechaza;
coste >3 rechaza. Utilidad e impacto pesan 2, urgencia 1; riesgo/coste restan 2.
Empates: mayor evidencia, menor coste, identidad e identificador estables. Cada
consejero tiene aversión a riesgo/coste derivada de un perfil fijo documentado;
proponente se recusa y se conserva su conflicto. Mayoría favorable es solo evidencia
de deliberación: nunca prevalece sobre veto, incertidumbre o desproporción.

No se cambiarán criterios después de observar resultados. No se afirmará superioridad
si la referencia consigue los mismos resultados con menor coordinación.
