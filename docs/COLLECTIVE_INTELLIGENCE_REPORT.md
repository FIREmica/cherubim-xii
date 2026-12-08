> Continuidad vigente: [aceptación CHX-008-R](./CHX008R_ACCEPTANCE_REPORT.md).
> Este informe conserva la entrega previa; nuevas inferencias bloqueadas,
> trabajador actual determinista y PR #9 sin fusión.

# CHX-008 — Estado de inteligencia colectiva

**Estado CHX-008-R: consolidación implementada y auditada; no se declara superioridad
colectiva ni entrega remota hasta revisión.** Este informe registra evidencia obtenida en la rama
`feat/chx-008-consolidacion`.

## Continuidad verificada

- `main` remoto quedó actualizado en `9e02c425bfec45516cf36630f80b5297b1361096`;
  la rama consolidada partió de ese SHA.
- PR #8 fue fusionada en `main`.
- PR #9 existe como borrador abierto contra `main`; no se fusionará.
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

- `npm test`: 107 totales, 102 aprobadas y 5 omitidas sin PostgreSQL.
- PostgreSQL local aislado: una ejecución anterior pasó 106/106 antes de la prueba
  consolidada CHX-008-R. El conjunto actual totaliza 107; las cinco omisiones pasan
  al ejecutarse aislado. El contenedor fue detenido y eliminado.
- Suite Playwright completa: 5 aprobadas. La prueba consolida una misión real de
  diagnóstico desde consola, autorización humana, trabajador, inferencia, progreso,
  ES/EN, móvil y parada. No repite inferencias fallidas.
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
9. Existe únicamente PR #9 en borrador; no se fusionará ni se iniciará
   CHX-009.

## Seguridad y límites

La evidencia comprobada incluye flujo determinista y un recibo real firmado. El
runtime local Qwen/llama.cpp se inició bajo autorización de misión y se detuvo al
finalizar. No se hicieron llamadas a API de pago ni se dejó un servicio permanente.

No usar este estado como autorización para ampliar rutas, herramientas, memoria,
presupuesto o permisos. La integración pendiente debe preservar concesión humana
explícita, suspensión, límites por agente/misión/fase, rechazo por defecto, cancelación
y recuperación sin reintento automático de llamadas inciertas.

## Auditoría y próximos límites

La auditoría detallada está en [CHX008_AUDIT_REPORT.md](./CHX008_AUDIT_REPORT.md).
No se atribuye consumo exacto a intentos sin recibo. No se ampliará presupuesto,
permisos ni inferencia para completar este cierre. No fusionar PR #9 ni iniciar
CHX-009.
