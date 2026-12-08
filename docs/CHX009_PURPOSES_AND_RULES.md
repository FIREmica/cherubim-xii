# Propósitos y reglas de iniciativa — versión 1

Los doce propósitos persistidos derivan de `src/core/registry.ts`, conservando cada
identidad, nombre, contrato y permisos originales. El estado firmado incluye versión,
hash del contrato y hash colectivo de propósitos. No existe una operación para que
un agente los cambie; una estructura alterada se rechaza incluso si se vuelve a
firmar con una raíz de prueba.

| Identidad | Propósito canónico utilizado |
| --- | --- |
| CHX-01 CUSTODIO | Identidad, permisos y control de acceso |
| CHX-02 ESCUDO | Detección y contención de amenazas |
| CHX-03 JUSTICIA | Gobernanza, cumplimiento y auditoría |
| CHX-04 FORJADOR | Ingeniería y construcción |
| CHX-05 EJECUTOR | Operaciones y ejecución de misiones |
| CHX-06 SANADOR | Diagnóstico, recuperación y reparación |
| CHX-07 SABIO | Memoria y conocimiento |
| CHX-08 ARQUITECTO | Planificación y estrategia |
| CHX-09 MENSAJERO | Comunicación y coordinación |
| CHX-10 VIGÍA | Observabilidad y detección de anomalías |
| CHX-11 EXPLORADOR | Investigación y descubrimiento |
| CHX-12 EVOLUCIÓN | Evaluación y mejora continua |

El dominio de una observación identifica el marco funcional; cualquier identidad
puede proponer dentro de ese marco, sin obtener permiso para ejecutar. En la fuente
real actual el dominio es observabilidad y el proponente es VIGÍA. Las pruebas de
los otros once dominios son controladas; no se afirman doce hallazgos reales.

## Escalas y decisiones

Calidad, utilidad, impacto, urgencia, riesgo, coste y confianza son enteros 0..5.
Score = 2·utilidad + 2·impacto + urgencia − 2·riesgo − 2·coste. Calidad o confianza
menor de 3 exige abstención/aclaración; riesgo o coste mayor de 3 rechaza. Score menor
de 6 rechaza. Empates: score, evidencia, menor coste, identidad y propuesta estables.
Costes son estimaciones/unidades de decisión, no dinero, CPU o tokens convertidos.

Una iniciativa conserva necesidad, evidencia, objetivo, beneficio, riesgo, coste,
recursos, herramientas/permisos solicitados, dependencias, éxito, rechazo, creación,
caducidad y trazabilidad. Mismo efecto/objetivo estructurado se deduplica, aunque
cambien identidad o redacción. No hay bonus por cantidad de actividad.

Los doce perfiles reciben la misma evidencia. El proponente se recusa por conflicto
de interés. ARQUITECTO y EVOLUCIÓN penalizan adicionalmente dos veces el coste y
requieren score 18; los otros perfiles requieren 6. JUSTICIA objeta un efecto
constitucionalmente prohibido independientemente del score. Se guardan votos
favorables, contrarios, abstenciones y alternativas. Se requieren al menos seis
favorables y más favorables que contrarios para recomendar, además de todos los
filtros de seguridad. Son reglas deliberativas simples, no razonamiento de modelos.

## Veto independiente

Se comprueba antes de recomendar, antes de autorizar y en el trabajador antes de
ejecutar y confirmar. Rechaza cambios constitucionales unilaterales (ley 11),
ampliación de privilegios (ley 5), efectos externos en esta fase (ley 3) y efectos
desconocidos. Una mayoría o firma humana no elimina el veto. La acción real tiene
una receta cerrada de solo lectura/informe y no admite efectos de escritura crítica.
Cambiar texto o identidad no cambia el efecto; manipular campos rompe la derivación
determinista o la firma. No se afirma interpretación jurídica general ni detección
semántica ilimitada de paráfrasis en texto libre.

## Límites de conocimiento

Una observación sin necesidad produce abstención válida. Una evidencia insuficiente
no se transforma en propuesta para mantener actividad. El aprendizaje admitido es
una notificación con procedencia al resultado verificado; permite evitar repeticiones
con ACL, no reescribir reglas. Los perfiles, umbrales y criterios de comparación se
fijaron en CHX009_PLAN.md antes del experimento y no se ajustaron a sus resultados.
