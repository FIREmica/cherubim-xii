# CHX-005 — Plan autorizado

Base main b8159a883e6953fbd39e695f222668f36a1ebaec. PR #4 ya fusionada
antes de esta orden; auditoría actual y suite 71/71 con PostgreSQL aislado aprobadas.
Sin bloqueantes encontrados. Deficiencia no bloqueante: alias canónicos de escritura
no normalizados al consultar memoria; medir con fixtures congelados bilingües.

1. TDD de propuestas priorizadas, concesiones humanas firmadas y coordinación
   persistente de experimentos: sin autoautorización ni comandos arbitrarios.
2. Separar proposer CHX-12, evaluador CHX-10 y autoridad humana. Presupuestos y
   primitivas existentes (DocumentStore, firmas, KeyVault, Memory), techo 3000 tokens.
   Este dominio es determinista: plan de inferencia real 0 tokens.
3. Worktree propio bajo .codex/worktrees/chx005-experiment/cherubim-xii. Candidato
   mínimo en query de Memory; congelar oráculo, comparar antes/después y correr suite.
   Restaurar solo archivos propios declarados; comprobar hash y estado limpio.
4. Regresión solo en fixture de prueba, nunca en controles o código principal.
   Rechazar candidato fallido y conservar evidencia de restauración.
5. Aprendizaje: referencias a hechos ya validados en Memory y conclusión estructurada
   firmada por humano en el ledger de evolución. Recomendación no incorpora parches;
   aprobación de incorporación requiere firma distinta ligada a hash de candidato.
6. Evidencia firmada, verificador offline, pruebas completas SQLite/PostgreSQL,
   checkpoint compacto y PR única draft contra main. No CHX-006 ni servicios.

Garantías: replay, expiración/revocación, presupuesto de intentos/tokens, estados,
idempotencia/recovery, regresión, ligadura de patch/base y rechazo de autoaprobación.
No se promete sandbox del SO o resistencia al propietario hostil. Los worktrees son
un aislamiento Git de experimentos deterministas revisados, no ejecución de código no confiable.
