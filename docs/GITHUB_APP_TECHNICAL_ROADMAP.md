# Hoja de ruta técnica: futura integración GitHub App

Estado: **DISEÑO, NO IMPLEMENTADO NI AUTORIZADO PARA CONEXIÓN**. No instalación,
credenciales, webhook, repositorio de terceros, despliegue, facturación o servicio.
Esta propuesta conserva autoridad humana y no cambia el experimento0006.

## Contratos de arquitectura propuestos

Flujo: autorización humana por repositorio → snapshot inmutable de fuentes → inventario
de arquitectura → diagnóstico con evidencia → plan → propuesta aislada → pruebas →
revisión humana → PR borrador. La ejecución y publicación quedan separadas del texto
generado. El modelo no recibe claves ni cliente de escritura. Un cambio de repositorio,
ref, archivos, presupuesto o plan invalida la autorización aplicable.

Puertos futuros, aún sin implementar:

- `RepositorySnapshot`: identidad del repositorio, commit/ref, rutas permitidas,
  manifiesto/hash y restricciones de datos. Nunca contexto global entre clientes.
- `DiagnosticFinding`: código, evidencia/rango, severidad justificada, confianza y
  estado confirmado/hipótesis. Reutilizar cuarentena; una alerta no es verdad validada.
- `WorkProposal`: objetivo, alcance de archivos, planHash, recursos, prohibiciones,
  pruebas/oracle, rollback y revisión requerida. Sin aplicar nada por generar texto.
- `ExecutionReceipt`: autoridad, snapshot/plan, lease/fence, cambio aislado, resultados,
  consumo conocido/indeterminado y verificación. Reutilizar invariantes del ledger.
- `ReviewDecision`: firma humana vinculada a snapshot/plan/candidato. No confundir
  recomendación de JUSTICIA o SANADOR con un permiso.
- `LearningReference`: episodio con procedencia/ACL y decisión de admisión separada.
  No memorizar secretos, código ajeno sin alcance ni conclusiones no verificadas.

La App sería un adaptador acotado a estos puertos; el núcleo seguiría independiente
de plataforma. Los detalles de permisos/API/retención requieren revisión al autorizar
su implementación; este diseño no presupone acceso o condiciones del proveedor.

## Etapas y puertas de aceptación

| Etapa | Entregable propuesto | Prueba / condición de avance | Autoridad todavía necesaria |
| --- | --- | --- | --- |
| 0 Local actual | Cerrar gate de aprendizaje y evaluar0006 | Nueva firma, una llamada, evaluación por campo, recibo y reservas verificables | Registro EVOLUCIÓN y concesión humana específica |
| 1 Comprensión local | Grafo de archivos/dependencias y hallazgos sustentados | Corpus fijo con arquitectura conocida; precisión y fallos medidos | Nuevo alcance de lectura; no cambiar fuentes congeladas |
| 2 Aislamiento | Fixtures de varios repositorios sin conexión externa | Cero cruces de memoria/credenciales y rechazo de ref/ruta alterada | Diseño de tenant/ACL y retención aprobado |
| 3 Adaptador simulado | Entrada/salida tipo App con clientes falsos | Replays, expiración, permisos y revocación fallan cerrados | Nueva orden de implementación; sin instalación real |
| 4 Candidato aislado | Parche y pruebas deterministas antes/después | Mejoría en oracle, sin regresiones, restauración comprobada | Permiso por archivos/experimento; nunca autoaplicar |
| 5 PR borrador | Preparación revisable de título/diff/evidencias | Firma liga contenido exacto y repositorio; rechazo si cambian | Autorización explícita de publicación remota |
| 6 Piloto real limitado | Un repositorio del propietario autorizado | Calidad, consumo, privacidad, cancelación y recibos revisados | Instalación/acceso/presupuesto específicos; sin despliegue implícito |

No activar todas las etapas como misión vigente ni crear otro scheduler/orquestador.
Los doce contratos sirven para especializar tareas, no para multiplicar inferencias.
La actuación supervisada solo se amplía al superar cada puerta con evidencia.

## Oportunidades ordenadas por impacto, riesgo y esfuerzo

Estimaciones cualitativas previas; no son mejoras medidas ni una autorización.

| Prioridad | Mejora | Impacto / riesgo / esfuerzo estimados | Estado |
| --- | --- | --- | --- |
| P0 | Vincular diagnóstico, aprobación y episodio antes de0006 | Alto / bajo con firma / bajo | Gate implementado; acción humana pendiente |
| P0 | Preflight de cinco ledgers y fuentes sin escribir estado | Alto / bajo / bajo | Implementado en esta continuidad, cero proveedor |
| P1 | Diagnóstico por campo sin exportar cuarentena | Alto / bajo / bajo | Recomputado0005 con validador existente; no cambia criterios |
| P1 | Rúbrica semántica por afirmación/fuente | Alto / medio / medio | Propuesta para revisión humana del resultado, no otro modelo juez |
| P1 | Medir memoria/RSS/tiempo y tamaño del prompt | Medio / bajo / bajo | Reutilizar métricas; no tocar threads/contexto/temperatura de0006 |
| P2 | Recuperación/uso de conocimiento revisado por tarea | Alto / medio / medio | Propuesta: comparar calidad igual antes de afirmar ahorro |
| P2 | Mejor protección de texto retenido | Alto / medio por custodia / medio | Cifrado/retención requieren diseño de claves y autorización; no secretos exportados |
| P2 | Comprensión más rica de arquitectura | Alto / medio / alto | Fuera del detector actual basado en conteos/una regla; requiere corpus |
| P3 | Integración App y PRs supervisadas | Potencial alto / alto / alto | Solo arquitectura; sin implementación ni terceros |

Para hardware limitado: mantener modelo existente, una generación y contexto acotado;
medir tiempos/uso antes de proponer cambios. No descargar modelos ni reducir fuentes
silenciosamente. Si no cabe en1400 tokens, cancelar antes de generación y proponer
otro experimento, sin reutilizar una firma consumida. No inventar ahorro o capacidad
comercial general a partir de una sola respuesta estructuralmente válida.
