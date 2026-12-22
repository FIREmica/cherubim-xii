# CHX-015 — provider routing

**Estado:** selección de ruta solamente; ningún adaptador se crea ni se invoca.  
**Módulo:** `src/collective/provider-router.ts`.

## Política

El router aplica cuatro controles independientes: inferencia habilitada, presupuesto reconciliado, aprobación humana y autorización explícita de proveedores remotos. La política predeterminada mantiene la inferencia bloqueada, remoto deshabilitado y fallback automático deshabilitado.

- llama.cpp y Ollama solo admiten endpoints loopback HTTP; se reconoce todo IPv4 `127.0.0.0/8`, `localhost` e IPv6 `::1`.
- Los proveedores remotos rechazan todo `127.0.0.0/8`, además de `localhost` e IPv6 `::1`.
- OpenAI-compatible y Anthropic requieren HTTPS, sin credenciales en URL.
- Un proveedor remoto nunca se elige salvo que `allowRemote` sea explícito.
- El fallback solo ocurre durante selección y requiere `allowFallback`; no existe reintento automático después de un fallo.
- El router devuelve `selectionOnly: true` e `invocationStarted: false`.

## Límites

No se implementan adaptadores remotos, no se guardan claves, no se consultan endpoints, no se lanza llama.cpp, no se inicia inferencia y no se elimina `INFERENCE_HOLD`. La selección no constituye autorización para invocar un proveedor. La fase de integración de inferencia requiere conciliación del presupuesto y aprobación separada.
