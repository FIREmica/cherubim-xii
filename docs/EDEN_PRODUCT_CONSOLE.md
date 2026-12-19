# EDEN supervisor console — CHX-013 Fase 4

**Estado:** vista de entregas derivada y de solo lectura; no añade una nueva ruta de ejecución.

## Vista de entrega

Cuando una misión EDEN aparece completada en la cola CHERUBIM, el servicio de consola:

1. Vuelve a leer el snapshot firmado de la cola existente.
2. Comprueba que todas las tareas estén completadas y que sus hashes de progreso coincidan con el resultado firmado.
3. Recupera el instante de finalización del progreso firmado.
4. Reconstruye el perfil y contrato de misión existentes.
5. Verifica el plan, la especificación, el resultado, los metadatos y el hash de informe declarados por el resultado firmado, y el vínculo con el mandato mediante `buildEdenDelivery`. No abre ni lee los bytes del archivo.
6. Expone el entregable, la ruta relativa del informe, sus hashes y el recibo local en `/api/state`.

La vista muestra el hash de la concesión de la cola por separado del recibo de entrega. El hash del informe es el valor declarado por el resultado firmado; esta vista no demuestra que el archivo exista ni que sus bytes actuales coincidan. La concesión de cola autoriza ejecución determinista acotada; el contrato `inferenceGrant` sigue `not-issued`, con reserva de tokens cero. Son controles distintos.

## Estados

- `not-ready`: la cola todavía no tiene un resultado completado.
- `pending-human-review`: resultado y recibo verificables; no equivale a aceptación.
- `unverifiable`: falta evidencia de progreso, vínculo o resultado. La consola no presenta el entregable como aceptable.

El panel es visible también en modo observador. No permite aceptar, publicar, reintentar, modificar memoria ni emitir grants. No se crean nuevas firmas, archivos, tablas ni registros persistentes: el recibo se reconstruye a partir de la evidencia firmada de la cola.

## Límites de alojamiento

La consola sigue siendo una aplicación local servida por `ConsoleService`; no se expone por este cambio. `vercel.json` configura `outputDirectory: public`, que contiene el portal informativo de solo lectura. Los despliegues automáticos de `main` en Vercel tienen destino `production`, pero este cambio no modifica `public/`, `vercel.json` ni habilita la consola remota.

La prueba completa la cola en el mismo proceso con un `ToolRegistry` sintético; no lanza `launchWorker`, procesos hijos, servicios persistentes, PostgreSQL, inferencia ni proveedores externos.
