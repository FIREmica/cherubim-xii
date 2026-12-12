# CHX-012 Fase 2G — exclusión de vista de consola y recursos activos

## Auditoría

- Base: `main` en `3e493b00170c93b976d1661bc6ebe2ecf4d80876` (incluye PR #28).
- `ConsoleOperation.view()` primero llama `current()`, que usa `DocumentStore.read()` para consultar el puntero; luego llama `OperationQueue.snapshot()`, otra ruta basada en `read()`. Con `IntegrityStore` esas lecturas pueden invocar `recover()` y escribir una referencia preparada.
- El mismo resultado incluye procesos vivos (`pid`, `alive`, `failed`) y métricas de recursos de `os`/`process`. Por tanto la vista no es una API de métricas pasiva ni una fuente observacional acotada.
- `viewQueue()` también llama `read()` y después `snapshot()`. No debe usarse como adaptador CHX-012.

## Decisión y prueba

La fuente de consola se conserva fuera de la proyección. Se añadió una prueba con objeto adversarial que confirma `unknown/unsupported-store` y cero accesos a `view`, `current` y `workers`. No se crea una instancia de consola, no se inicia worker y no se abre almacenamiento operativo.

Para una integración futura se necesita una interfaz distinta que tome métricas de proceso sin tocar cola, puntero ni workers, y que etiquete claramente alcance y procedencia. Las consultas a estado persistente deben usar capacidades no mutantes dedicadas y reportar `unknown` ante recuperación pendiente.

## Límites

Esta prueba confirma únicamente la frontera de rechazo del adaptador. No certifica que las lecturas del filesystem, SQLite o API del sistema operativo carezcan de mutación bajo todos los entornos; tampoco propone snapshot multifuente. No hubo cambios a producción, despliegues manuales, EDEN-0001, workers, inferencia, permisos o configuración Vercel.
