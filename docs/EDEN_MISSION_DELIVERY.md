# EDEN mission-to-delivery — CHX-013 Fase 3

**Estado:** flujo vertical local y determinista; entrega en revisión.  
**Módulo:** `src/eden/delivery.ts`.

## Flujo reutilizado

1. `EdenOrganizations.create` genera el borrador firmado de organización.
2. `approve` exige firma humana para activar la organización.
3. `proposeMission` registra la misión y sus criterios; `approveMission` exige una segunda decisión humana.
4. `planObjective` produce un plan cerrado y determinista. Un objetivo ambiguo o fuera de catálogo no es ejecutable.
5. `makeCollectiveSpec` vincula el plan con organización, misión y guardián. `bindEngineExecution` registra el hash y la cola existente.
6. `executeCollectiveMission` ejecuta el plan determinista existente. La prueba usa un `ToolRegistry` sintético en memoria; no inicia un worker, cola, servidor ni herramienta de host.
7. `buildEdenDelivery` transforma el resultado verificado en metadatos de entregable y un recibo con hashes.
8. La entrega queda `pending-human-review`; aceptación y publicación son pasos posteriores y separados.

## Garantías

- La misión debe estar aprobada para revisión técnica y tener un vínculo de ejecución preparado que coincida con el plan y el hash de especificación.
- El grant de inferencia permanece `not-issued`, ID nulo y reserva cero. El grant firmado de la cola CHERUBIM es distinto y autoriza únicamente la ejecución determinista acotada.
- Solo se aceptan resultados `not-connected` con cero tokens. No hay inferencia ni proveedor.
- El entregable contiene metadatos y hash del informe; este módulo no guarda bytes ni rutas locales.
- El recibo es content-addressed y verificable recalculando SHA-256. No es una firma humana, ancla externa ni certificación independiente.
- La aceptación sigue pendiente de revisión humana. El recibo no habilita ejecución adicional.

## Fuera de alcance

No se modifica el servicio HTTP ni la consola, no se arranca `ConsoleOperation.startJob`, no se inicia worker, PostgreSQL, scheduler o servicio persistente. Tampoco se emite grant de inferencia; la autorización firmada de la cola es independiente. No se publica el artefacto, se escribe memoria organizacional o se alteran mandatos. La integración UI y persistencia del entregable queda para una fase posterior.
