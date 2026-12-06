# CHX-007 · OPERACIÓN

La rama parte de `69088eca902e9f0c240d1f66a662a4d68097714b` (PR #6 fusionada). El cierre recuperó el trabajo local existente sin repetir OPERACION-0001.

| Comprobación | Resultado |
| --- | --- |
| Motor/API y persistencia con PostgreSQL aislado en 127.0.0.1:55492 | 98/98, sin omisiones |
| Playwright, incluida la ruta de operación desde la consola | 4/4 |
| OPERACION-0001, evidencia original verificada offline | 3/3 ciclos en 3,1504 s, 34 eventos, 0 tokens |
| Lectura real | Hashes de CONSTITUTION.md y package.json; archivos sin cambios |
| Interrupción, recuperación y cancelación | Nuevo fence, rechazo de publicación obsoleta, cancelación sin resultado |
| Caducidad y persistencia | Certificado y concesión vencidos rechazados; estado conservado al reabrir SQLite |

La evidencia original no se regeneró. Su SHA-256 es `a720ed82c80a65fa05f0e1f60dd418e26848890df2f0af179ca4a3126348e80c`. La huella Ed25519 SPKI SHA-256 de la raíz de prueba es `d670618e55698e2c5e11b83a5f9b67a19502241973db052d0868364ad84b7ccc`. La firma valida el informe contra esa raíz de demostración, no certifica independientemente lo ocurrido en el sistema operativo. Solo se versionan evidencia y llave pública; no bases, credenciales ni llaves privadas.

## Manual

1. En la raíz, `npm run build` y `npm run console`. Abrí `http://127.0.0.1:3186`. Entrá como supervisor con tu frase local; el observador no puede autorizar.
2. En **Operación**, abrí una ventana temporal de hasta 30 minutos. Proponé un trabajo, autorizalo y arrancá manualmente un trabajador independiente. Usá **Actualizar** para revisar la cola, el estado, el resultado y los procesos. Solo se admiten clasificación sintética e inventario de dos documentos permitidos.
3. Cancelá un trabajo o usá **Parada de emergencia** para detener la cola. Se requiere una decisión humana para reanudar. En **Diagnóstico**, la renovación de certificado conserva clave, rol y presupuesto; no prorroga concesiones emitidas.
4. Para verificar sin repetir la demostración: `npm run build` y `node scripts/verify-operation.mjs`. El verificador admite rutas explícitas a la evidencia y a una copia confiable de la raíz pública.
5. Para la suite integral en una PC con el clúster local de prueba ya preparado, desde la raíz ejecutá `powershell.exe -NoProfile -File scripts/verify-local.ps1` si no tenés `pwsh`. Comprobá antes que el puerto de pruebas 55492 esté libre; no adoptes bases existentes. Ejecutá luego `npm run test:ui` con Chrome instalado. No uses la instancia de datos de la consola real como entorno de pruebas.

El trabajador puede volver a ejecutar un cálculo tras una interrupción; la cola evita confirmar dos resultados y rechaza la confirmación de un trabajador con lease vencido. No implica una sola lectura física ni disponibilidad 24/7. No se conectaron modelos, servicios permanentes ni schedulers. La validación es local, no certifica CI remota.

## Operación 24/7: propuesta no activada

Antes de un piloto permanente, dedicar una cuenta de servicio sin privilegios, separar la base y llaves del entorno de demostración, fijar un único gestor de procesos, supervisar heartbeat/espacio/memoria y ensayar un apagado, una restauración y una rotación de credenciales. Mantener la consola en loopback, activación y renovación humanas, límites cero de inferencia por defecto y una parada independiente del proceso. No instalar ni habilitar nada de eso en CHX-007. No iniciar CHX-008 desde esta entrega.
