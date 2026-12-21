# CHX-016 — Economía de misiones y medición

**Base:** `main` en `2936ce7cfc90ecc8a86cfa24c408f0416d7a205a` (posterior a la PR #47).
**Estado:** contrato de implementación y aceptación; este documento no modifica por sí mismo el comportamiento de ejecución ni la contabilidad.

## Objetivo

Entregar contabilidad determinista y auditable por misión reutilizando el ledger y el modelo de recibos existentes de CHERUBIM. Mantener separados cuatro conceptos:

1. **Estimación:** valor de planificación; nunca se contabiliza como uso real ni gasto.
2. **Reserva:** retención acotada registrada antes de un intento potencialmente facturable, mediante el protocolo de reservas existente.
3. **Consumo medido:** solo uso respaldado por un recibo válido, correctamente vinculado y aceptado por las verificaciones existentes.
4. **Consumo desconocido:** intento durable sin evidencia terminal suficiente, timeout, interrupción, recibo ausente o malformado, o estado histórico sin conciliar. El valor desconocido nunca se convierte en cero.

## Inspección obligatoria antes de implementar

- Leer `docs/CHX009R_LEDGER.md`, `docs/TOKEN_ECONOMY.md`, las rutas de ledger/reserva/conciliación en `src/conscience`, los tipos de recibos existentes y sus pruebas.
- Mapear los tipos actuales y las transiciones de estado antes de editar. Identificar la única fuente de verdad y reutilizarla; no introducir un ledger, contador, presupuesto ni mecanismo de grants paralelo.
- Confirmar el `main` actual y todas las PR abiertas antes de cada cambio material.

## Límites de implementación

- Añadir atribución a misión/agente solo cuando pueda vincularse con identidades verificadas, IDs de misión, hashes de solicitud, recibos y eventos de journal existentes.
- Preservar semántica append-only y cadena de hashes, idempotencia, nonce y vinculación de recursos, fencing y conciliación firmada por una persona.
- Un intento durable sin recibo válido permanece desconocido y suspendido/bloqueado según la política vigente. No inferir consumo cero.
- La conciliación solo puede sustituir la incertidumbre con evidencia aceptada por las verificaciones existentes de firma y correspondencia; no puede quitar suspensiones, reautorizar ni emitir grants.
- Exponer proyecciones de solo lectura para estimado, reservado, medido, desconocido y evidencia rechazada/inválida. Informar lo desconocido por separado; nunca mostrarlo como saldo disponible.
- Mantener unidades explícitas. No convertir bytes, CPU, milisegundos ni contadores sintéticos en tokens o moneda sin una fuente de medición versionada y verificada.
- Preferir funciones puras deterministas y fixtures offline. No llamar a proveedores ni modelos.

## Pruebas y evidencia de aceptación

Cubrir como mínimo:

- Recibo válido vinculado a la misión, agente, solicitud, identidad de modelo/proveedor cuando ya esté representada y reserva correctas.
- Recibos ausentes, malformados, no coincidentes, duplicados, reproducidos y superiores a la reserva.
- Intento durable seguido de timeout, interrupción o reinicio de proceso: el uso permanece desconocido, nunca cero.
- Ausencia de intento durable: consumo cero solo cuando la semántica existente del journal demuestra que el generador no pudo iniciarse.
- Contabilidad de reservas, reglas de liberación/retención, conciliación firmada y ausencia de reautorización implícita.
- Agregación por misión/agente con aislamiento entre misiones y reproducción determinista.
- Los informes de solo lectura nunca mutan ledger, SQL, grants ni estado de autorización.

Ejecutar pruebas focalizadas y luego el workflow de verificación requerido por el repositorio. Informar comandos exactos, SHA del commit, cantidades, pruebas omitidas y sus motivos. No afirmar que se ejecutó `npm audit` si no se ejecutó.

## Prohibiciones de esta fase

No crear presupuesto operativo ni autoridad de gasto; no crear ni modificar grants; no realizar llamadas reales a proveedores/inferencia; no usar credenciales ni secretos; no activar workers ni servicios persistentes; no modificar producción ni realizar despliegues manuales; no modificar `DEVELOPMENT_CHECKPOINT.json`; no añadir dependencias runtime sin justificación y aprobación separadas. Preservar todas las garantías de seguridad y gobernanza existentes.

## Entrega

Implementar únicamente CHX-016 en esta rama/PR. Mantener la PR en borrador hasta que el diff completo y la evidencia estén listos. Solicitar revisión independiente de Codex sobre el SHA final exacto. Resolver todos los hallazgos bloqueantes y volver a ejecutar CI sobre ese mismo SHA. No fusionar automáticamente.
