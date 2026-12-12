# CHX-012 Fase 2C — auditoría GÉNESIS de solo lectura

## Alcance y base

- Base `main`: `cd806c0edba7d330a0326bdb3d07518b582c20774`.
- Rama: `feat/chx-012-phase2c-genesis-events-readonly`.
- Fuente: ledger de eventos SQLite de una instancia `Engine` GÉNESIS ya abierta.
- No se construye `Engine` durante la observación. Su constructor crea directorios,
  tablas y metadatos, por lo que queda fuera de la ruta observacional.

## Contrato de lectura

- `readGenesisAuditReadonly()` solo acepta instancias registradas en un `WeakMap`;
  proxies y objetos falsos fallan cerrados.
- La capacidad capturada abre una transacción SQLite `DEFERRED` de lectura y ejecuta
  únicamente `SELECT` sobre `events` y `metadata.auditHead`. Lee ambos dentro de la
  misma versión confirmada. Si `BEGIN` falla por una transacción pendiente, devuelve
  `read-failed` sin intentar `ROLLBACK` de la transacción ajena.
- La validación de la cadena reutiliza `verifyGenesisEventChain()`, compartida con
  `Engine.verifyAudit()`. No duplica ledger ni llama a métodos operativos.
- Eventos `mission.created`, `mission.authorized`, `mission.cancelled`,
  `grant.revoked` y `task.completed` se proyectan mediante categorías existentes.
  `mission.created` se mapea a `mission.proposed`: `Engine.create()` deja la misión
  en estado `creada`, sin concesión ni ejecución.
- Cualquier tipo de evento no mapeado, ledger vacío, instancia cerrada, dato inválido
  o error de SQLite queda como `unknown`; no se descartan eventos para construir una
  proyección parcial.
- La fuente permanece `integrity: unverified` incluso cuando la cadena local coincide:
  el hash no está firmado ni anclado externamente. Una discrepancia produce fuente
  `failed` y proyección bloqueada. `trustBoundary` sigue `structural-only`.
- El ledger no contiene timestamps por evento; `occurredAt` queda `null` y la
  proyección es incompleta. No se infiere hora a partir de secuencia.

## Rutas operativas excluidas

`Engine.create`, `authorize`, `control`, `step`, `report`, `guarded`, `transaction`,
`event` y el constructor no se llaman. `report()` usa `transaction()` con
`BEGIN IMMEDIATE`; las rutas de error de `guarded()` pueden escribir `decision.denied`.
La observación usa la capacidad capturada de lectura, no dispatch público reemplazable.

## Pruebas y límites

Las pruebas usan exclusivamente SQLite temporal y comprueban hash del archivo antes
y después, cadena alterada, tipo de evento desconocido, ledger vacío, instancia
cerrada, proxy/objeto falso, transacción pendiente preservada, spies de escritura y
un escritor concurrente con cambios no confirmados. La prueba concurrente observó la
versión confirmada anterior y luego la versión nueva tras `COMMIT`; nunca una pareja
mezclada de eventos y `auditHead`.

La cadena es local y no resiste a un propietario que reescriba eventos, hash y
`auditHead`. El snapshot cubre el ledger de eventos y su cabeza dentro de una sola
base SQLite; no afirma consistencia con mandatos, cola, referencias de integridad u
otras fuentes. La semántica de tipos no soportados queda fuera hasta ampliar el
contrato CHX-012 de forma explícita.

## Validación local

- `npm run verify`: compilación TypeScript correcta y suite completa, 309 pruebas
  totales, 299 aprobadas, 10 omitidas, 0 fallidas, 0 canceladas. Las diez omisiones
  corresponden a contratos PostgreSQL aislados; PostgreSQL no se instaló ni conectó.
- Pruebas nuevas `observability-genesis-audit-adapter.test.ts`: 7/7 aprobadas,
  incluyendo hash del archivo, cadena alterada, evento futuro, transacción pendiente,
  escritor concurrente, spies de métodos operativos, instancia cerrada y proxy.
- `git diff --check`: correcto.
- Las pruebas usan directorios SQLite temporales. No se conectó Vercel para desplegar;
  una regla exacta en `vercel.json` excluye esta rama de deployments automáticos.
- No se ejecutó auditoría de dependencias: no hubo cambios de dependencias y no se
  instalaron paquetes.

## Evidencia y límites pendientes

Para reproducir: `npm run verify` y `git diff --check` desde esta rama. La suite no
afirma consistencia entre SQLite y fuentes externas; únicamente prueba que el ledger
y su `auditHead` se leen desde una misma transacción confirmada. La lectura de una
instancia cuyo constructor no fue ejecutado en este proceso o un objeto de otra
implementación se clasifica `unknown`. No hay firma ni ancla externa para la cadena
local, por lo que la integridad criptográfica permanece sin verificar.

CI remota de GitHub Actions: workflow `CHX-012 SQLite and observability validation`,
run 3 para el SHA `7dc8e13e20a1401dbc65a18a40db86317eb987bc`, conclusión `success`.
La PR #23 se fusionó mediante `aa4e152ebfc24701c538470bf7131c1886c59988`.
La fusión no cambia la limitación de anclaje ni habilita integración operativa.
