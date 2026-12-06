# CHX-004 — Plan y garantías

Base consolidada con autorización humana: main 5f793b50773e512417b220b1cbac468b129c9756.
PR #1 en main; #2/#3 estaban fusionadas en ramas apiladas y se integraron sin duplicar.
Rama feat/chx-004-memoria. Constitución e identidades sin cambios.

1. TDD de Memory: DocumentStore existente, SQLite y PostgreSQL aislado.
   Concesiones humanas firmadas ligadas a claves operativas; todos los accesos se
   autentican. Individual, colectiva con ACL y episodios limitados a misión.
2. Propuestas en cuarentena; aprobación humana firmada, procedencia estructurada,
   versiones, confianza, caducidad e invalidación. Hechos sintéticos de esquema cerrado,
   nunca instrucciones. Deduplicación semántica por vocabulario controlado y hash,
   sin afirmar embeddings generales. Compactación con ancla y tombstones.
3. Caché validada aislada por identidad/modelo/prompt/esquema/misión/dependencias.
   Recuperación selectiva con límites. Código determinista primero; escalamiento
   explícito solo para el experimento, no para tareas ordinarias resolubles con código.
4. Comparar A/B/C con mismos fixtures y oráculo congelado. Llama.cpp/Qwen existente;
   tokenización local previa si disponible y presupuestos Conscience existentes.
   Un único ledger de fase con techo 5000, reservas conservadoras y cero reintentos.
   Medir tokens reales, latencia y RSS muestreado; no confundir muestra con pico exacto.
5. Tests focalizados RED/GREEN, conformidad SQLite/PG, cobertura >=80% agregada y
   suite completa al cierre. Evidencia firmada/verificación offline, informe compacto,
   única PR draft contra main, sin merge, servicios permanentes o CHX-005.

Riesgos: verdad depende de validación humana/oráculo; no identidad civil; host local
no hostil; compactación conserva anclas y no sustituye backups firmados externos.
