# CHX-008 — Estado de inteligencia colectiva

**Estado CHX-008-R: consolidación implementada y verificable; no se declara superioridad
colectiva ni entrega remota hasta commit/PR.** Este informe registra evidencia obtenida en la rama
`feat/chx-008-inteligencia-colectiva`; no acredita inteligencia local ni superioridad
colectiva.

## Continuidad verificada

- `origin/main` y el ancla local coinciden en
  `9119b0ba00afdbd23f9c0fbb6927118f64751484`; el trabajo parte de esa base.
- PR #7 consta fusionada en el historial consultado.
- PR #8 existe como borrador, no fusionada. La rama remota coincide con el commit
  local `8eead5f8d39150e078fc692a7d62465c1aea1361`.
- La ventana de operación sigue bajo autoridad humana; el trabajador no depende de
  Codex y no hay scheduler ni servicio permanente.

## Implementado en esta fase

- Enrutamiento determinista para diagnóstico, conocimiento e ingeniería. Un objetivo
  ambiguo o no reconocido queda en revisión y la cola rechaza su autorización.
- Registro local de diez herramientas con permisos por identidad, esquemas, límites,
  rutas fijas y auditoría con hashes. No hay ejecución de comandos arbitrarios.
- Las herramientas cubren lectura y búsqueda local, análisis documental y estático,
  diagnóstico de recursos, cálculo limitado, informes dentro de `var/`, consulta de
  memoria, validación y propuestas de mejora.
- El trabajador independiente procesa planes autorizados en un DAG acotado y guarda
  resultados deterministas verificables. El formulario y la vista de operación
  muestran objetivos, plan, agentes seleccionados, herramientas y dependencias.
- Objetivos desconocidos no muestran una acción de autorización.
- La interfaz mantiene textos ES/EN y conserva su ancho en una prueba móvil de 390 px.

## Evidencia de validación disponible

- Inferencia real local completada el 2026-12-06: llama.cpp b13024 + Qwen
  2.5-0.5B-Instruct Q4_K_M en loopback. La evidencia firmada es
  [CHX008-LIVE-0001.json](./evidence/CHX008-LIVE-0001.json) con clave separada
  [CHX008_LIVE_ROOT.public.pem](./evidence/CHX008_LIVE_ROOT.public.pem).
- Tres llamadas completadas para CHX-10, CHX-11 y CHX-04; 514 tokens conocidos dentro
  del techo global firmado de 3000; servidor detenido al finalizar.
- El recibo fue verificado independientemente con el verificador existente. No
  demuestra superioridad colectiva ni aptitud general.
- Consolidación real desde consola: [CHX008-CONSOLIDATION-LIVE-0001.json](./evidence/CHX008-CONSOLIDATION-LIVE-0001.json).
  Tres llamadas completadas con CHX-10, CHX-11 y CHX-03; 563 tokens nuevos medidos.
  El servidor se detuvo al terminar y el progreso quedó persistido por tarea.
- Conocimiento determinista adicional: una admisión humana creó el registro colectivo
  `CHX008-LIVE-KNOWLEDGE-0001`, con procedencia al recibo firmado y confianza
  `reviewed`, sin consumo de inferencia.

- `npm run verify`: compilación correcta; 102 aprobadas y 5 omitidas en la ejecución
  sin el contenedor aislado.
- PostgreSQL local aislado: 106/106 aprobadas con contenedor Docker temporal.
  El contenedor fue detenido y eliminado.
- Suite Playwright completa: 5 aprobadas. La prueba CHX-008 recorrió en navegador el
  rechazo de un objetivo no reconocido y las rutas deterministas de diagnóstico,
  conocimiento e ingeniería, cada una con autorización humana, trabajador
  independiente y generación de informe. También verificó ES/EN, móvil y parada. La
  propuesta de ingeniería sigue sin parche (`patch: null`); los informes temporales se
  eliminaron al finalizar.
- Se conservan dos clases de resultado: inferencia real firmada y flujo determinista.
  Solo el recibo consolidado acredita llamadas reales; el resto de pruebas no inventa
  tokens ni demuestra superioridad.

## Criterios aún no satisfechos

1. Una misión real de diagnóstico se ejecutó desde consola con concesión humana,
   proveedor local compartido, tres llamadas y progreso persistido.
2. El límite acumulado se concilia como 514 tokens previos + 563 nuevos = 1077,
   por debajo del techo original de 3000.
3. El trabajador inicia el proveedor solo bajo ejecución autorizada y lo detiene al
   terminar; no hay servicio permanente.
4. Las doce identidades siguen siendo contratos canónicos; el modelo compartido no
   crea doce instancias ni demuestra superioridad colectiva.
5. El conocimiento validado dispone de cuarentena y admisión humana; su incorporación
   automática sin revisión no está habilitada.
6. La propuesta de ingeniería genera un parche aislado, se valida con TypeScript fuera
   del worktree y no se aplica automáticamente.
7. Los cinco contratos PostgreSQL ejecutaron sobre contenedor temporal aislado en el
   puerto 55492 y el contenedor fue detenido/eliminado.
8. La evidencia consolidada conserva latencia, consumo y servidor detenido dentro del
   recibo firmado; no se infiere exactitud general.
9. Existe una única PR nueva por crear en borrador; no se fusionará ni se iniciará
   CHX-009.

## Seguridad y límites

La evidencia comprobada incluye flujo determinista y un recibo real firmado. El
runtime local Qwen/llama.cpp se inició bajo autorización de misión y se detuvo al
finalizar. No se hicieron llamadas a API de pago ni se dejó un servicio permanente.

No usar este estado como autorización para ampliar rutas, herramientas, memoria,
presupuesto o permisos. La integración pendiente debe preservar concesión humana
explícita, suspensión, límites por agente/misión/fase, rechazo por defecto, cancelación
y recuperación sin reintento automático de llamadas inciertas.

## Próximos pasos autorizados de CHX-008

1. Conectar un único proveedor local compartido mediante `Conscience`, con concesiones
   humanas y reserva/conciliación antes y después de cada llamada.
2. Limitar el consumo acumulado real a 3000 tokens, tokenizar antes de inferir y dejar
   la inferencia desactivada si el runtime no valida o excede límites.
3. Completar propuesta y admisión humana del conocimiento; preparar la mejora de
   ingeniería en aislamiento y probarla sin incorporarla al proyecto.
4. Persistir estados reales de tareas y ejecutar A, B y C desde la consola, registrando
   evidencias firmadas y métricas medibles.
5. Ejecutar validación completa, detener procesos, actualizar este informe y el
   checkpoint, comparar SHAs y crear una sola PR borrador. No fusionar ni iniciar
   CHX-009.
