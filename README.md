# Estado actual verificado — CHX-013 / CHERUBIM-XII, 19 de diciembre de 2026

`main` está en `64902ae505991a2ef7b673a91b4b5faab33b2a3f`, commit firmado y verificado por GitHub. Estado de entregas:
- PR #34 — contratos supervisados EDEN (merge `fdaa1b04a32abdcaef7c61411a76b7b8f1cc6589`).
- PR #35 — conexión de misiones con entregas verificables (merge `c1b68e5537532daf6b09cd7c99fb2895a19b2278`).
- PR #36 — entrega EDEN (merge `5dd5dd15a9ef4ae73bdc7674ac2deb46156a5db7`).
- PR #37 — consola supervisora EDEN (merge `eb068eb6b8a036b107fc7ac181954ed58ef040cd`).
- PR #38 — evaluación colectiva determinista CHX-014 (merge `736d7008467ce090105bbb0cf99f157efd4c2ab5`).
- PR #40 — corrección JSDoc de entrega (merge `3c7a4cdb532c5d13e373ef4f98b153d25bf91da8`).
- PR #41 — actualización documental de continuidad (merge `ecadc9534be137f92d8cc7d6bbe036c85b1ff20c`).
- PR #39 — CHX-015 provider routing (merge `64902ae505991a2ef7b673a91b4b5faab33b2a3f`); la auditoría posterior detectó que la validación remota todavía acepta direcciones dentro de `127.0.0.0/8`. La corrección está aislada en PR #42 y no debe considerarse integrada.

**PRs abiertas:** #42 (corrección de loopback IPv4) y #43 (autoridad normativa y continuidad actualizada). PR #41 quedó fusionada sin actualizar `AGENTS.md`; PR #43 corrige la fuente normativa y reconcilia los documentos de estado. No hay otras PR abiertas al momento de esta actualización.

Los workflows históricos se deben atribuir únicamente a los heads en los que se ejecutaron. No se afirma que toda la suite se haya repetido sobre el main actual. Node requerido: `>=24.15.0 <25`.

CHX-015 está integrado funcionalmente, pero su endurecimiento de seguridad sigue pendiente de PR #42. CHX-016 Mission Economy no comenzará hasta integrar la corrección de CHX-015 y la reconciliación de continuidad; usará recibos existentes válidos, separando estimación, reserva, consumo medido y desconocido, sin crear presupuesto operativo. `DEVELOPMENT_CHECKPOINT.json` permanece congelado.

La continuidad histórica y las decisiones de fase se conservan en [CHX-013 baseline continuity](docs/CHX013_BASELINE_CONTINUITY.md). La autoridad aplicable a esta entrega se documenta al inicio de `AGENTS.md`.

