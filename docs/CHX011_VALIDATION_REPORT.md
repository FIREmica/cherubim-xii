# CHX-011 — informe de validación WSL2

Fecha: 2026-12-11. Ejecución en clone Linux aislado de la rama CHX-011, HEAD fdf55b25287380b7e924cc805958f25cd89d3d31.

## Resultados

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Node y npm Linux | COMPLETADO | Node v24.15.0, npm 11.12.1, bajo $HOME/.local/opt; el requisito package.json >=24.15.0 <25 se satisface. SHA-256 del archive verificado. |
| npm ci | COMPLETADO | 22 paquetes instalados desde package-lock.json v3; --ignore-scripts, sin paquetes globales. |
| TypeScript | COMPLETADO | npm run build pasó como etapa de npm run verify. |
| Suite completa | COMPLETADO CON OMISIONES | npm run verify: 276 pruebas, 266 aprobadas, 0 fallidas, 10 omitidas; duración 24.1 s. |
| PostgreSQL aislado | NO REALIZADO | Las 10 pruebas condicionadas a CHX_TEST_PG_URL quedaron omitidas. No se inventan resultados. |
| Pruebas navegador | NO REALIZADO | No había cache de Playwright en Ubuntu; no se descargó un navegador. |
| Auditoría dependencias | COMPLETADO | npm audit --audit-level=low: cero vulnerabilidades; npm audit --omit=dev: cero vulnerabilidades. |
| CLI CHX-011 | COMPLETADO | npm run chx011 -- diagnose src/selfrepair/trial.ts typescript terminó y no modificó archivos. |
| Git diff/check | COMPLETADO | Git Linux verificó clone limpio después de build, pruebas y auditoría. |
| Worktree Windows original | COMPLETADO | El build y las pruebas se ejecutaron en el clone Linux. El worktree Windows no tenía cambios de código antes de guardar estos informes. Los cuatro documentos se añadieron después como archivos no versionados para integrarlos en una PR documental. No se ejecutó build ni prueba sobre ese worktree. |

## Diagnóstico CHX-011

El análisis estático produjo status requiere_atencion. Marcó la regla procesos con severidad alto, 2 ocurrencias (líneas 5 y 54 de src/selfrepair/trial.ts). Requiere revisión humana y señaló executable=false. No se generó ni ejecutó un parche. El resultado no es un fallo de pruebas ni autorización para ejecutar candidatos.

La suite completa incluyó las pruebas selfrepair y selfrepair-trial, que verifican la aprobación ligada al SHA exacto, rechazo de rutas inseguras, rechazo de candidato obsoleto y el runner fijo en copia temporal preservando su fixture original. El detalle de cada prueba quedó en stdout del runner de Node; no se fabricó un informe de runner independiente.

## Comparación y alcance de main

El informe existente docs/CHX011_SELF_REPAIR.md también registra 276 pruebas, 266 aprobadas, 0 fallidas y 10 omitidas. El resultado Linux coincide con ese registro de Windows; esta sesión no repitió pruebas en Windows.

PR #15 está fusionada. GitHub reporta merge commit 0b38acea5cfabcf5d0bd3aafe222260a7e1a4122 y main apuntando a ese SHA. Se comprobó que el código CHX-011, sus pruebas y los manifiestos de dependencias son idénticos entre el HEAD probado fdf55b2 y ese commit. El árbol de main además contiene tres cambios web/documentales no relacionados, que no se alteraron ni se validaron en esta tarea.

## Límites y pendientes

- La validación se hizo en la rama/commit de PR; se estableció igualdad exacta de los componentes CHX-011 y sus manifiestos con main fusionado, sin repetir la suite sobre el mismo código.
- Diez pruebas PostgreSQL y test:ui no se ejecutaron en Ubuntu.
- La copia temporal no equivale a aislamiento de SO; no ejecutar candidatos desconocidos.
- El código del worktree Windows no se modificó durante la validación; los cuatro informes se añadieron después. El clone de validación y el runtime Linux quedan bajo $HOME.
- No hubo commits, pushes, merges, resets, rebases, inferencias, misiones, servicios nuevos ni cambios directos en main.
