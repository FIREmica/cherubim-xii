# CHX-014 — deterministic collective evaluation

**Estado:** benchmark de flujo determinista con oráculo fijo; sin inferencia ni baseline comparativo.  
**Módulo:** `src/collective/evaluation.ts`.

## Método

El benchmark cubre cinco casos fijos:

- Diagnóstico local reconocido.
- Análisis de conocimiento reconocido.
- Ingeniería/propuesta revisable reconocida.
- Objetivo ambiguo que debe abstenerse.
- Objetivo con despliegue remoto que debe quedar en revisión.

Los tres casos ejecutables pasan por el planificador y el motor colectivo existente con un `ToolRegistry` sintético en memoria. Los dos casos de abstención no ejecutan tareas. La evaluación vuelve a verificar cada resultado con `verifyCollectiveExecution`.

## Métricas

Registra corrección del plan, completitud, abstenciones correctas, falsos positivos, falsos negativos, fallos de ejecución, tareas, agentes, mensajes de coordinación, llamadas a herramientas, hashes de evidencia y uso de modelos/tokens.

## Límites de interpretación

- No mide razonamiento lingüístico, calidad semántica ni inteligencia general.
- No compara contra un baseline individual: `baseline: none`.
- `superiorityDemonstrated` permanece siempre `false`.
- No se usa modelo, proveedor, red, memoria real, archivos del repositorio ni worker.
- Los resultados son una medida de corrección del flujo y procedencia sobre fixtures; no demuestran superioridad de la inteligencia colectiva.
- Los tiempos de ejecución no se incluyen en el hash del informe porque no son deterministas.

Una futura comparación de modelos o agentes individuales requerirá un dataset humano-etiquetado, presupuesto separado y autorización explícita para inferencia.
