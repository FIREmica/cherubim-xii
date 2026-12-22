# CHX-017A — Contrato del ciclo operativo supervisado

**Estado:** implementación determinista aislada en `src/operation/cycle.ts`.

Esta entrega define el contrato de estados y transiciones de CHX-017A. No crea un
worker, scheduler, ledger, proveedor, presupuesto ni autoridad paralela. La
persistencia y la integración con Consejo XII, EDEN, EVOLUCIÓN y OPERACIÓN quedan
para entregas posteriores y deben reutilizar sus mecanismos existentes.

## Garantías

- Cada apertura y transición requiere una firma Ed25519 de la autoridad humana
  vinculada al ciclo.
- El ciclo solo puede avanzar por la tabla determinista de transiciones; las
  transiciones fuera de orden, terminales o repetidas son rechazadas.
- Los objetivos y referencias de evidencia se representan por hashes; medir exige
  al menos una referencia.
- Cada evento conserva comando firmado, nonce, secuencia, estado anterior y hash
  encadenado. `verifyCycle` recalcula la cadena y el estado completo.
- `suspend` conserva el estado anterior y `recover` solo vuelve a ese estado; no
  puede reabrir un ciclo terminal.
- Las operaciones devuelven una copia nueva y no mutan el registro de entrada.

La evidencia hash no demuestra por sí sola el contenido ni la calidad de una
fuente. La incorporación de lectores autorizados y la validación de evidencia
corresponden a fases posteriores.

## Verificación

`tests/operation-cycle.test.ts` cubre ciclo válido, orden inválido, replay,
mutación de terminal, suspensión/recuperación, ausencia de evidencia y alteración
de la cadena de auditoría.
