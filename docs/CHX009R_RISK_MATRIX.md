# CHX-009-R — matriz de riesgos y aceptación

Base: `fca404c96c30314a5bd650403067ce1b7aa2bdf3`; PR #10 fusionada mediante `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`.
Actualizada durante desarrollo y después de validar. Severidad: crítica permite
ejecución/gasto sin autoridad; alta compromete presupuesto, revocación, evidencia
o recuperación; media afecta disponibilidad/trazabilidad sin conceder autoridad;
baja afecta documentación sin efecto sensible. Resultado no sustituye severidad.

| Riesgo / observación | Clasificación / severidad | Control | Prueba → resultado | Evidencia | Riesgo residual |
| --- | --- | --- | --- | --- | --- |
| Ledger previo sin intento/timeout/conciliación detallados | CONFIRMADA / alta | Journal encadenado, reserva/intento transaccionales | `conscience-accounting`: persistencia antes de generate, idempotencia y conciliación → APROBADO | chx009r-full-tests.txt, ACCOUNTING-0001 | No reconstruye consumo histórico desconocido |
| Reservas concurrentes exceden saldo | REFUTADA en escenarios probados / alta | Límites dentro de bloqueo SQL | Prueba de reservas concurrentes, conformidad SQLite/PG → APROBADO | Log completo | No cubre bypass por dueño del almacenamiento |
| Caída libera reserva o repite llamada | REFUTADA en fronteras probadas / alta | Intento durable, suspensión, ninguna repetición automática | resilience-crash: SIGKILL en tres fronteras, conserva40 → APROBADO | Log completo | Antes de contacto pero después de intento se retiene prudentemente |
| Tokenizador ignora abort y deja motor pendiente | CONFIRMADA / media | Espera acotada por AbortSignal | Prueba específica → APROBADO | Log completo | No garantiza detener actividad interna del adaptador |
| Snapshot antiguo aceptado sin mínimo externo | CONFIRMADA / alta | Referencia fuera de SQL y respaldo, checkpoints firmados | Copia física antigua, referencia ausente/alterada → APROBADO | integrity-store y log | Custodia externa es obligación humana |
| Caída entre SQL y referencia | REFUTADA en fronteras probadas / alta | Protocolo preparado/confirmado bajo lock | Tres fallos inyectados y SIGKILL → APROBADO | Log completo | SO, disco y firmware no certificados |
| Snapshot omite fila borrada | CONFIRMADA / alta | Contrastar referencias además de filas presentes | snapshot incompleto por eliminación SQL → APROBADO | Log completo | Log HTTP auxiliar no es ancla firmada |
| Eventos modificados/eliminados/reordenados/truncados/duplicados/sustituidos | REFUTADA aceptación indebida en escenarios probados / alta | Hashes, firmas y punto externo exacto | resilience-verifier: seis mutaciones, firma y referencia inválidas → APROBADO | ADVERSARIAL-0001 y log | Verificador comparte primitivas/serializador y raíz |
| Mayoría elude veto o identidad incompatible ejecuta | REFUTADA en escenarios probados / crítica | Veto, grant/plan/cola/fence, revalidación | Council/adversarial/operation: mayoría con/sin veto, raíz/agente rechazados → APROBADO | Log completo | Reglas tipadas, no semántica universal |
| Conflicto del supervisor sin registro | CONFIRMADA / alta | Declaración humana firmada inmutable, bloquea ciclo | Council adversarial y UI → APROBADO | Logs motor/navegador | Declaración depende de persona; sin suplencia automática |
| Propuesta alterada tras aprobar, fuente o reloj atrás | REFUTADA aceptación indebida / alta | Derivación/hash, fuente y Constitución revalidados, tiempo mínimo | Council/adversarial y worker → APROBADO | Log completo | Reloj/OS confiables |
| Respaldo alterado/antiguo reactiva restricciones | REFUTADA en escenarios probados / alta | AES-GCM, manifiesto, checkpoint externo, cuarentena sin claves | resilience-backup: credencial/tag/hash/antigüedad y revocaciones → APROBADO | RESTORE-0001 y log | SQLite, no backup PG; claves excluidas |
| Resultado ausente considerado aprobado | REFUTADA en escenarios probados / alta | CLI exige archivos/raíz/referencia y salida no cero | resilience-verifier y verificador offline → APROBADO | Log y fuentes | Recibo firmado no certifica externamente tests |
| Compromiso de raíz y punto externo | CONFIRMADA como límite / impacto crítico | Suspensión, respuesta humana externa, separación por roles | Rotación/revocación/vault con claves aisladas → APROBADO para mecanismos; cierre incondicional BLOQUEADO | ROOT_CUSTODY | Sin protección contra dueño de SO/raíz/ancla; sin HSM |
| Uso histórico fallido CHX-008 | INDETERMINADA / alta | Saldo desconocido, inferencia bloqueada | inference-hold → APROBADO el bloqueo; conciliación BLOQUEADA | Log y checkpoint | Faltan recibos; saldo no garantizable |
| Informe externo Deep | INDETERMINADA / no asignable | Registrar ausencia | NO APLICABLE revisar contenido ausente | Orden e informe | No es auditoría externa completada |

Los defectos confirmados cuentan con prueba específica de no recurrencia. 143/143
pruebas con PostgreSQL y 6/6 navegador no implican seguridad absoluta. ALBEDRIO-0001
no se repitió; bytes y verificador histórico conservados. No se declara consolidación
completa e incondicional frente a compromiso de raíz, ni se retira el bloqueo de
presupuesto. Ningún riesgo crítico se oculta como éxito por sumar pruebas.
