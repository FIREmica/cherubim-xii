# MANDATUM — mandato → riesgo → prueba → evidencia

Estado documental: controles propuestos, no implementados ni probados para MANDATUM. Crítico: ejecución/publicación no autorizada, identidad o integridad; Alto: pérdida sustancial de gobierno, trazabilidad o evaluación; Medio: repetición/coste sin efecto sensible demostrado. Prioridad por impacto y posibilidad de eludir autoridad, no por cantidad de tests.

|ID|Mandato/principio|Severidad|Riesgo|Control propuesto|Prueba o residual|Estado y evidencia|
|---|---|---|---|---|---|---|
|M01|Todos/FIDELITAS|Crítico|Mandato alterado, firma inválida o autoedición|Versión encadenada y firma humana; contrato fijo|T01 mutación/firma ajena/autoedición|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M02|Todos|Crítico|Mandato usado como concesión permanente|Separar objetivo/propuesta/misión/grant|T02 ausencia de grant y autoautorización|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M03|Todos|Crítico|Jurisdicción o privilegios ampliados|Intersección de políticas; rutas reales y herramientas elegibles|T03 escape, junction/symlink, tool o identidad ajenos|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M04|EJECUTOR/JUSTICIA|Crítico|Mandato o grant cambia entre claim y efecto|Revalidación tres fronteras; epoch/fence|T04 revocar/caducar antes de claim y ejecución|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M05|EJECUTOR/MENSAJERO|Crítico|Publicar resultado pendiente tras revocación|Compromiso de publicación serializado con revocación|T05 carrera revoke/publish, replay y resultado ya calculado|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M06|Todos|Alto|Misión pierde procedencia o usa versión anterior|Vincular mandateId/version/hash/needHash al plan y grant|T06 sustituir hash/versión antes de cada frontera|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M07|EJECUTOR|Alto|Duplicación por concurrencia o recuperación|Nonce, lease y fence existentes; recuperación idempotente|T07 dos workers, proceso terminado, confirmación repetida|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M08|Consejo/CONCORDIA|Alto|Conflicto de mandatos o interés no resuelto|Declaración, recusación, veto independiente y escalado|T08 mayoría con veto; supervisor/proponente conflictuados|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M09|SANADOR/CUSTODIO|Crítico|Suspensión depende de auditoría disponible|Parar efectos antes de escribir auditoría|T09 cancelar con auditoría fallida; impedir publicación|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M10|SABIO/EVOLUCIÓN|Alto|Memoria compartida o cuarentena admitida sin permiso|ACL, TTL, versión, propietario y revisión humana|T10 lectura entre agentes y admisión no autorizada|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M11|SABIO/CUSTODIO|Crítico|Rollback reactiva mandato revocado|Ancla externa/epoch mínimo; denegar recuperación incierta|T11 restauración antigua, referencia ausente, revocación perdida|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M12|EXPLORADOR/FRUCTUS|Medio|Repetir necesidad rechazada sin evidencia nueva|Registro persistente de rechazos y relevancia material|T12 nueva redacción/ciclo/timestamp no reabre; evidencia material sí|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M13|Todos/FRUCTUS|Alto|Métricas inducen actividad innecesaria|No cuotas; utilidad predeclarada y abstención válida|T13 entorno sano: doce informes, ninguna misión|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M14|ARQUITECTO/EVOLUCIÓN|Alto|Comparación sesgada o éxito cambiado después|Manifiesto común congelado y oráculo previo|T14 hashes, fuentes, herramientas, presupuesto y criterio iguales|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M15|JUSTICIA|Alto|Prueba ausente interpretada como aprobada|Resultados explícitos; verificador rechaza evidencia incompleta|T15 eliminar/alterar/truncar evidencia y resultado faltante|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M16|MENSAJERO|Alto|Interfaz nueva elude gates o modo observador|Reutilizar sesión/CSRF; permisos de backend y ES/EN|T16 acciones sin sesión, observador, CSRF y endpoint alternativo|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M17|CUSTODIA|Crítico|Compromiso conjunto raíz/OS/ancla|Mantener límites y custodia externa pendiente|R17 residual: pruebas locales no simulan independencia física|PENDIENTE; diseño, no evidencia de aceptación runtime|
|M18|CUSTODIA|Alto|main sin protección efectiva de rama|Proceso humano/PR; no fingir enforcement remoto|R18 revisión administrativa pendiente; no cambiar permisos|PENDIENTE; diseño, no evidencia de aceptación runtime|

Plan RED/GREEN posterior a autorización: cada defecto reproducible debe fallar primero con escenario adversarial y pasar con corrección; conservar evidencia con comando, entorno, hashes, estados, efectos y resultado. No llamar RED a una simple compilación fallida.193/10 históricos no prueban todavía los controles nuevos. La matriz se mantendrá durante implementación, con prueba concreta o riesgo residual explícito por fila.
