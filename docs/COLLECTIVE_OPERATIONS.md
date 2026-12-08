# Operación de misiones colectivas (CHX-008)

> **Estado vigente CHX-008-R:** operación determinista supervisada. Evidencia
> histórica de IA verificada: 1.077 tokens conocidos. Nuevas inferencias bloqueadas
> por consumo fallido sin conciliar; no hay modelo conectado al trabajador actual.
> Véase [aceptación](./CHX008R_ACCEPTANCE_REPORT.md). No se demuestra autonomía
> permanente ni superioridad colectiva.

## Inicio local

1. Instalar/restaurar las dependencias del proyecto según el procedimiento aprobado.
2. Ejecutar `npm run build` y después `npm run console`.
3. Abrir la consola local y crear o desbloquear la autoridad humana. La frase de
   acceso debe tener al menos 24 caracteres; no se envía a proveedores.
4. Abrir **Operación** y seleccionar **Abrir ventana supervisada**. La ventana y la
   cola son locales y acotadas.

## Proponer y revisar un objetivo

1. Escribir un identificador `CHX008-...` y un objetivo de 10 a 2048 bytes UTF-8.
2. Seleccionar **Interpretar y proponer misión**.
3. Revisar la clase determinista, agentes, tareas, dependencias, herramientas y límites
   que presenta el plan.
4. Si el objetivo es ambiguo, desconocido o incluye términos reservados como
   `deploy`, `external`, `remote` o `shell`, queda como revisión no ejecutable. No se
   concede autorización desde la interfaz para ese plan.
5. Para un plan reconocido, la autorización humana es un paso separado. Autorizar el
   plan no otorga al modelo acceso adicional ni amplía la lista de herramientas.
6. Seleccionar **Iniciar trabajador independiente** para procesar la cola. Actualizar
   la consola para consultar el estado y los resultados persistidos.
7. El informe determinista, si se genera, queda bajo `var/console/reports/` y se
   identifica por su hash en el resultado.
8. Usar **Parada de emergencia** para detener los trabajadores; no dejar procesos
   iniciados por pruebas o demostraciones activos al cerrar.

## Rutas deterministas existentes

| Objetivo reconocido | Tareas y herramientas principales |
|---|---|
| Diagnóstico del equipo y repositorio | Diagnóstico local, cálculo acotado, lectura de archivos autorizados, análisis estático, validación y generación de informe. |
| Análisis de documentación y memoria | Análisis de documentos permitidos, búsqueda local, consulta de memoria colectiva validada, validación y generación de informe. |
| Análisis de código y propuesta | Análisis estático, propuesta revisable sin aplicar parches, validación de resultados y generación de informe. |

El plan selecciona solo las identidades requeridas por esa ruta. Las herramientas
verifican agente, permiso, entrada, tamaño y rutas dentro del registro. Se deniega una
herramienta no registrada o no autorizada. No se admiten comandos arbitrarios,
secretos ni rutas fuera de la lista permitida.

## Límites importantes

- Los resultados disponibles son deterministas; no son respuestas de un modelo.
- Una misión autorizada inicia el runtime local temporal y lo detiene al terminar.
  El presupuesto consolidado usa el ledger Conscience y el saldo real documentado.
- El recibo consolidado se conserva en `docs/evidence/CHX008-CONSOLIDATION-LIVE-0001.json`.
- La misión de conocimiento consulta memoria, pero no incorpora nuevos hechos por sí
  sola. La misión de ingeniería no aplica sus propuestas.
- No habilitar servicios permanentes, schedulers, APIs pagas, despliegues ni acceso a
  otros proyectos bajo esta versión.
