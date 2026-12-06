# CHX-006 — Plan autorizado

PR #5: evidencia firmada y artefactos verificados; suite 83/83 con PostgreSQL aislado.
Al consolidar ya figuraba fusionada; base main b155c0469603bdfe497e8b7acb9d541d36b066fb.
Rama feat/chx-006-manifestacion. No repetir fases, ni incorporar candidatos adicionales.

1. TDD ampliado de alias, permisos y falsos positivos. Verificar hash exacto del parche
   e70aad3ed4c30d683ef53af112d893cefce8a40bd56ef5cecb12ef47cd3534ef; aplicar solo ese
   candidato. Recibo firmado de incorporación ligado a orden CHX-006 B y rollback disponible.
2. Consola Node HTTP + TypeScript/DOM, sin framework o dependencias runtime adicionales.
   Solo loopback; claves cifradas KeyVault, firma humana, sesiones cortas HttpOnly,
   CSRF/Origin/Host, roles supervisor/observador, tamaño y límites, CSP y datos escapados.
3. Reutilizar Custody, Memory, SQLite y verificadores de evolución; no nuevas identidades.
   Crear/autorizar/ejecutar paso sintético, cancelar, suspensión persistente de la consola,
   diagnóstico y recuperación explícita. Ninguna ruta acepta comandos o modelos arbitrarios.
4. Interfaz ES/EN adaptable: panel, doce contratos, misiones, memorias, evolución,
   aprobaciones, presupuesto, auditoría y diagnóstico. Vacíos honestos y origen de datos.
5. MANIFESTACION-0001 desde navegador real: misión creada, rechazo antes de autorización,
   firma humana, ejecución, resultado/auditoría, revisión de propuesta. Cero inferencia.
6. Pruebas HTTP/seguridad, navegador escritorio/móvil y suite completa PostgreSQL.
   Evidencia reproducible, checkpoint compacto y única PR draft, sin fusionar o CHX-007.

La consola es herramienta humana bajo demanda. No scheduler ni servicio instalado.
Autenticación local no acredita identidad civil; no exponer a LAN/Internet. No publicar claves.
