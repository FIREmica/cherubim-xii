# Interacciones verificables GENESIS-0001

Adaptadores sintéticos deterministas: cada fila representa un caso de ejecución de
`executeSynthetic`, con resultado individual, decisión, hash y dependencias registrados.
No son agentes conectados a modelos. La comunicación son sobres internos verificados
del coordinador, no emails, redes sociales o llamadas a servicios.

| Secuencia | Identidad / orden | Competencia | Aporte y dato consumido |
|---|---|---|---|
| 1 | CHX-01 CUSTODIO / I | registro.leer | Informa validación de las doce identidades y alcance firmado |
| 2 | CHX-02 ESCUDO / I | sistema.diagnosticar | Consume hash de CUSTODIO y declara contención local sin efectos externos |
| 3 | CHX-03 JUSTICIA / I | evento.leer | Revisa restricción de ESCUDO y registra versión constitucional |
| 4 | CHX-11 EXPLORADOR / IV | registro.leer | Recibe control previo y entrega cuatro solicitudes ficticias del fixture |
| 5 | CHX-07 SABIO / III | conocimiento.validar | Valida prioridades y elimina una solicitud repetida |
| 6 | CHX-08 ARQUITECTO / III | mision.planificar | Consume tres solicitudes únicas y ordena por prioridad |
| 7 | CHX-04 FORJADOR / II | mision.planificar | Construye artefacto de operación sintética y digest de la cola |
| 8 | CHX-05 EJECUTOR / II | mision.ejecutar | Verifica digest del artefacto y procesa SOL-02, SOL-03, SOL-01 sin efectos |
| 9 | CHX-06 SANADOR / II | sistema.diagnosticar | Comprueba resultado y documenta recuperación mediante recálculo puro |
| 10 | CHX-09 MENSAJERO / III | mensaje.enviar | Consolida estado saludable e informe interno |
| 11 | CHX-10 VIGÍA / IV | sistema.diagnosticar | Comprueba informe consolidado, cero anomalías observadas |
| 12 | CHX-12 EVOLUCIÓN / IV | evento.leer | Evalúa aceptación y propone pruebas con más fixtures |

El DAG es una cadena cerrada y deliberadamente simple; no demuestra planificación
dinámica. Cada resultado contiene inputDigests de su predecesor. Hay once mensajes
con missionId, sender, recipient, dependency y resultDigest; sus IDs dependen de la
arista y misión. Una tarea no puede consumir resultados de una dependencia pendiente.
Las competencias se seleccionan de los permisos originales y no se modifican.
