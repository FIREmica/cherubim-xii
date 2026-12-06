# CHX-008 — Estado de inteligencia colectiva

**Estado: implementación avanzada y verificable; no se declara superioridad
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
- Conocimiento determinista adicional: una admisión humana creó el registro colectivo
  `CHX008-LIVE-KNOWLEDGE-0001`, con procedencia al recibo firmado y confianza
  `reviewed`, sin consumo de inferencia.

- `npm run verify`: compilación correcta; 101 pruebas aprobadas y 5 omitidas porque
  requieren PostgreSQL aislado.
- Pruebas focalizadas de colectivo y operación: 10 aprobadas; 1 omitida por requerir
  PostgreSQL aislado.
- Suite Playwright completa: 5 aprobadas. La prueba CHX-008 recorrió en navegador el
  rechazo de un objetivo no reconocido y las rutas deterministas de diagnóstico,
  conocimiento e ingeniería, cada una con autorización humana, trabajador
  independiente y generación de informe. También verificó ES/EN, móvil y parada. La
  propuesta de ingeniería sigue sin parche (`patch: null`); los informes temporales se
  eliminaron al finalizar.
- Esta ejecución fue determinista. Tokens de inferencia real: **0**. Estado del
  proveedor: **no conectado**. El resultado de diagnóstico desde consola no equivale
  a una demostración con Qwen.

## Criterios aún no satisfechos

1. Las rutas deterministas de diagnóstico, conocimiento e ingeniería se ejecutan
   desde la consola y generan informes. No está demostrada la ejecución completa con
   inteligencia local ni la admisión de conocimiento y verificación de parche
   requeridas por esas misiones.
2. Existe una demostración compartida de `Conscience`/llama.cpp firmada y el
   trabajador adjunta su recibo verificado a los resultados colectivos. No inicia ni
   mantiene el servidor en segundo plano.
3. Las doce identidades canónicas permanecen en el registro, pero el trabajo colectivo
   demostrado usa solo los agentes deterministas seleccionados por cada plan; no se
   ha demostrado inteligencia individualizada de los doce.
4. El límite de 3000 tokens está declarado en el plan, pero no hay reserva ni medición
   de inferencia porque no se realizaron llamadas.
5. La misión de conocimiento consulta memoria colectiva validada y dispone de una
   admisión humana separada y determinista con procedencia firmada. La incorporación
   automática desde el resultado de la misión al motor de memoria sigue pendiente.
6. La misión de ingeniería detecta una deficiencia estática y prepara un archivo de
   propuesta aislada con SHA256 sin aplicarlo al árbol. Falta validar ese parche en
   una copia aislada y recibir admisión humana antes de cualquier incorporación.
7. El panel no muestra progreso persistido por tarea: durante el trabajo no debe
   interpretarse como estado activo de cada agente.
8. No se generaron tres recibos firmados ni métricas reales de inferencia, latencia o
   exactitud. No se afirma superioridad colectiva.
9. No se ejecutó el contrato PostgreSQL aislado ni existe un recibo de inferencia real;
   las pruebas generales de seguridad del repositorio sí pasaron dentro de `npm run
   verify`.
10. Existe PR #8 en borrador y no se declara entrega remota completa hasta su revisión
    humana.

## Seguridad y límites

La evidencia comprobada corresponde al flujo de cola y herramientas deterministas.
El contrato de `Conscience` existente está orientado a clasificación sintética y aún
no integra respuestas de agentes para estas misiones. El runtime local Qwen/llama.cpp
no estaba presente al ejecutar las pruebas y no se inició. No se hicieron llamadas a
API ni se consumieron tokens de inferencia.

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
