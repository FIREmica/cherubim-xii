# Estado vigente: CHX-003 local

Implementados Conscience y LocalProvider en src/conscience: firmas, reservas atomicas,
limites, respuestas cerradas y recuperacion sin reintentos. Conexion real llama.cpp/Qwen;
Ollama solo probado con mocks. Ver CONSCIENCIA_REPORT.md y MODEL_CONNECTION.md.
Lo siguiente conserva el diseno previo de CHX-002; sus referencias a ausencia de IA
son historicas, no describen la conexion local actual. Nube y herramientas pendientes.

# CONSCIENCIA — diseño sin activar

No hay adaptador IA real, clave API, SDK de modelos, llamada LLM o gasto autorizado.
La interfaz AIProvider fundacional es un punto de extensión, no un proveedor operativo.

Propuesta universal Request: missionId, taskId, agentId canónico, propósito/competencias,
referencias de evidencia validada, schemaVersion, input explícitamente no confiable,
budgetLeaseId, modelPolicyId, deadline y AbortSignal. Identidad y contexto son distintos
para cada agente; solo recibe dependencias necesarias, nunca firmas privadas.

Response: datos ajustados a esquema cerrado, referencias verificables, provider/model
versionados, usage de fuente confiable (input/output/cache tokens), stopReason y errores
tipados. Rechazar contenido fuera de esquema, IDs ajenos o solicitudes de ampliar permisos.
El texto de modelo no concede autorización ni se acepta como conocimiento validado.

Presupuestos futuros: reserva atómica global→misión→agente antes de llamar, conciliación
con uso real del proveedor después; techo monetario solo bajo nueva orden. Contadores
enteros, rechazo de valores desconocidos, límite de reintentos y deliberación, cancelación
por agotamiento y recuperación de reservas tras caída. No inferir tokens a partir de bytes.

Inyección: separar instrucciones de confianza, datos, memoria y resultados de herramientas;
marcar origen y no ejecutar texto. Las herramientas requieren concesión explícita por
misión/acción/recurso, schema cerrado y validación del núcleo. Denegar por defecto. No
permisos automáticos por nombre de agente, rol de modelo o afirmación de autoridad.

Selección: función determinista por complejidad/riesgo/latencia y presupuesto sobre
catálogo revisado; sin catálogo real habilitado hoy. Caché aislada por agente, modelo,
versión de prompt/esquema/política, misión cuando contenga datos privados y hashes de
dependencias. Memoria incremental con procedencia, invalidación y admisión validada.

Evaluación propuesta: mismo dataset sintético, mismo presupuesto global y criterios
de calidad para agente individual versus selección colectiva. Medir exactitud, fallos,
latencia, consumo real y reproducibilidad; usar referencia determinista. Doce agentes
solo cuando la prueba lo requiera. No activar CHX-003 por este diseño.
