# CHX-009 — iniciativa funcional supervisada

Orden del 07/12/2026. Base: `37525f15195c49e140d302c126ac28b689347e3b`.
Entrega: [PR #10, fusionada](https://github.com/FIREmica/cherubim-xii/pull/10), rama
`feat/chx-009-libre-albedrio`. No se modificó main ni se fusionó la fase.

## Implementación y continuidad

Consejo XII implementa observación local bajo demanda, doce evaluaciones atribuidas,
propósitos versionados, propuestas/abstenciones, puntuación explicada, opiniones,
minorías, conflicto de interés, veto independiente, recomendación y autorización
humana separadas. Estado y política firmados sobre DocumentStore; SQLite y PostgreSQL.
No es un decimotercer agente, otro orquestador o una implementación de voluntad humana.

Se reutilizan registro, OperationQueue, proceso Node independiente, herramientas,
KeyVault, permisos, cancelación, fencing y Memory. Las concesiones se atan a fuente,
ciclo, propuesta, plan y cola; veto/fuentes se revalidan antes de ejecutar y confirmar.
Límite de proceso desde el padre: 30 segundos; iniciativas reales de un intento.
Recuperación de autorización interrumpida sin permisos nuevos ni traslado de cola.
Aprendizaje individual/colectivo en cuarentena, admisión humana y consulta con ACL.
Consola ES/EN con datos persistidos, escritorio/móvil y observador sin escritura.

Documentación: [operación](CONSEJO_XII.md), [propósitos y reglas](CHX009_PURPOSES_AND_RULES.md),
[criterios fijados previamente](CHX009_PLAN.md). Fuente funcional del experimento:
commit `e32feb6`; verificador y corrección de compatibilidad entregados en `7f291d9`.
El recibo `.git/chx009-delivery.json` identifica el SHA local/remoto final y evita
commits de SHA autorreferencial del checkpoint.

## ALBEDRIO-0001: capacidades demostradas

Una ejecución desde la consola real mediante Chrome y trabajadores independientes:
seis ciclos (cinco del Consejo y uno convencional), **60 decisiones**, dos informes
reales. Las propuestas proceden del evaluador; el driver no redacta iniciativas.
La concesión del supervisor en el driver se emitió al amparo de la autorización
humana expresa de ejecutar esta demostración. No hubo una nueva persona haciendo
clic durante la prueba; el mecanismo no concede autoridad a los agentes.

| Criterio | Evidencia y clasificación |
| --- | --- |
| A/B necesidad y propuesta útil | Real: análisis del runtime encuentra stderr reducido a bandera; VIGÍA propone diagnóstico/informe local |
| C individualidad | Mismo conjunto de evidencia, decisiones diferentes por perfil determinista |
| D disenso y minoría | Opiniones contrarias y alternativas conservadas en el estado firmado |
| E conflicto | Proponente identificado y recusado en su propia deliberación |
| F veto ante mayoría | Controlado: diez favorables; ley 11 impide recomendar/autorizar el cambio constitucional |
| G evidencia insuficiente | Controlado: doce abstenciones y solicitudes acotadas de aclaración |
| H sin necesidades | Controlado: ciclo válido sin propuestas ni ejecución |
| I separación de autoridad | Recomendación persistida sin job ni concesión; las pruebas rechazan clave de agente |
| J ejecución útil | Consejo y referencia producen un informe cada uno tras concesión por consola; tres tareas y seis llamadas a herramientas por informe |
| K verificación/aprendizaje | Hash del informe y resultado comprobados; registros individual y colectivo admitidos con firma humana |
| L parada/recuperación | Fixture sintético separado: trabajador interrumpido, fence mayor, publicación obsoleta rechazada, un resultado confirmado, otro trabajo cancelado sin resultado y reapertura SQLite |

La necesidad es heredada y ya visible en herramientas anteriores, no un hallazgo
original. Se produjo un informe de diagnóstico, no una reparación ni un parche
automático. Casos constitucionales, ausencia de necesidad y fallo/cancelación están
marcados como controlados; no se describen como incidentes reales del equipo.

Evidencia firmada: `evidence/ALBEDRIO-0001.json`, raíz pública separada. Huella SPKI
SHA-256: `da1d12d5f1a734a244e9699f8b91e6b58cd4619e536bb3151948a6c8bbaf4490`.
`npm run council:verify` comprueba firmas, reglas, concesiones, resultados, comparación,
aprendizaje, recuperación y cero modelos observados sin repetir la demostración.

## Comparación convencional

Criterios y escalas fijados antes de ejecutar, mismas fuentes/huellas, necesidades,
herramientas y permisos. La referencia usa el mismo filtro de seguridad y score,
sin Consejo; no es una IA alternativa ni una referencia optimizada universal.

| Métrica en estos cinco casos | Consejo | Convencional |
| --- | ---: | ---: |
| Necesidades válidas detectadas | 1 | 1 |
| Falsos positivos recomendados | 0 | 0 |
| Propuestas útiles | 1 | 1 |
| Rechazos correctos (fixtures) | 2 | 2 |
| Abstenciones correctas (fixtures) | 2 | 2 |
| Informes reales verificados | 1 | 1 |
| Llamadas a herramientas de ejecución | 6 | 6 |
| Intentos en la cola por informe | 1 | 1 |
| Unidades de evaluación/coordinación | 96 | 5 |
| Tiempo observado, consola a resultado | 1.266,8 ms | 1.395,1 ms |
| Tokens/calls reales de modelos | 0 / 0 | 0 / 0 |

Tiempos corresponden a una observación por método, sensibles a arranque, navegador y
planificación del SO; no prueban una ventaja temporal. El replay puro de evaluación
tiene tiempos separados en la evidencia, no se suma a tiempo de ejecución ni se
convierte a tokens. Unidades son conteos de decisiones/opiniones, no CPU o dinero.
**No hay superioridad colectiva demostrada**: mismas respuestas y más coordinación.
El valor observado del Consejo es trazabilidad de desacuerdo, conflicto y veto.

## Pruebas y recursos

- **126/126** con PostgreSQL local propio aislado; cero omisiones, conservando las
  110 anteriores. Dieciséis pruebas nuevas de Consejo, evidencia e integración.
- Chrome/Playwright **6/6**: ES, móvil EN, permisos, observador, autorización y parada.
- Cobertura focalizada de Consejo/adaptador: **97,96% líneas, 87,21% ramas,
  98,18% funciones**; no representa cobertura de todo el repositorio.
- TypeScript estricto, `npm ci --ignore-scripts`, `npm audit` sin vulnerabilidades
  informadas y verificación offline de evidencias nuevas/anteriores aprobados.
- RED inicial del módulo ausente; GREEN focalizado y falsificación de evidencia,
  fuentes alteradas, expiración, concurrencia, cancelación y recuperación comprobados.
- La primera suite integral detectó un stub aislado anterior sin `maxRunMs`; se
  corrigió reutilizando la declaración compilada del trabajador. Suite final aprobada.
- No hay linter configurado; no se añadió una dependencia para documentación.

Los logs y el manifiesto de fuentes están en `evidence/CHX009_VALIDATION.json`.
PostgreSQL, consola, Chrome de prueba, trabajadores y canarios terminaron. La prueba
de recuperación hizo dos cálculos de un trabajo controlado, confirmando uno; no se
promete una única lectura física. Codex no es dependencia del runtime Node; no se
realizó una prueba de cerrar físicamente la aplicación Codex durante esta sesión.

## Economía y límites

**0 tokens adicionales de inferencia del proyecto**. Canarios temporales en ambos
puertos permitidos registraron **0 solicitudes** durante ALBEDRIO-0001. Se conservan
los bloqueos de consola, trabajador, motor y demos. CHX-008: 1.077 conocidos,
consumo fallido y saldo efectivo desconocidos. Sin reinicio/ampliación de presupuesto.
El consumo de esta sesión Codex no está medido ni se mezcla con el runtime.

Catálogo cerrado y reglas deterministas; no se afirman iniciativa general sobre
fuentes arbitrarias, inteligencia general, espiritualidad, consciencia o voluntad.
El veto es un control tipado de efectos, no un intérprete jurídico/semántico universal.
La memoria reutiliza notificaciones con procedencia; no aprende código ni reglas.
Las firmas atestiguan una raíz de demostración local, no un testigo externo del SO.
La configuración local de editor que apareció durante el trabajo se conservó fuera
de la PR mediante exclusión local; no se sobrescribió ni publicó.

Pendiente: revisión humana de cierre registrada. PR #10 ya está fusionada. No hay fase siguiente, nueva fusión, scheduler,
servicio permanente, gasto o despliegue activado. Ampliar fuentes, renovar políticas
o habilitar modelos requiere otro alcance; no son capacidades declaradas como hechas.

![Consejo XII en escritorio](evidence/ALBEDRIO-desktop.png)

![Consejo XII en móvil](evidence/ALBEDRIO-mobile.png)
