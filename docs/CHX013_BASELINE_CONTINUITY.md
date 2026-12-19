# CHX-013 — continuidad verificable del baseline

**Actualización:** 19 de diciembre de 2026  
**Repositorio:** `FIREmica/cherubim-xii`  
**Main verificada:** `64902ae505991a2ef7b673a91b4b5faab33b2a3f`  
**Fases integradas:** EDEN product contract (#34), mission delivery (#35/#36), supervisor console (#37), CHX-014 (#38), CHX-015 routing (#39), corrección JSDoc (#40) y continuidad documental (#41).  
**Correcciones abiertas:** PR #42 (loopback IPv4) y PR #43 (autoridad normativa y reconciliación documental).  
**Checkpoint raíz:** `DEVELOPMENT_CHECKPOINT.json`, congelado y no modificable.

## Estado actual y precedencia

El SHA real de `main` y el estado de PR fusionadas son la fuente para determinar qué código está integrado. La secuencia de fases y las garantías se rigen por la Constitución, los contratos canónicos, MANDATUM, las políticas de seguridad y las autorizaciones humanas aplicables.

- PR #34 se fusionó en `fdaa1b04a32abdcaef7c61411a76b7b8f1cc6589`.
- PR #35 se fusionó en `c1b68e5537532daf6b09cd7c99fb2895a19b2278`.
- PR #36 se fusionó en `5dd5dd15a9ef4ae73bdc7674ac2deb46156a5db7`.
- PR #37 se fusionó en `eb068eb6b8a036b107fc7ac181954ed58ef040cd`.
- PR #38 se fusionó en `736d7008467ce090105bbb0cf99f157efd4c2ab5`.
- PR #40 se fusionó en `3c7a4cdb532c5d13e373ef4f98b153d25bf91da8`.
- PR #41 se fusionó en `ecadc9534be137f92d8cc7d6bbe036c85b1ff20c`, pero no actualizó `AGENTS.md`; la corrección normativa se tramita en PR #43.
- PR #39 se fusionó en `64902ae505991a2ef7b673a91b4b5faab33b2a3f`. La auditoría posterior comprobó que `isLoopback()` aún no rechazaba el rango IPv4 completo `127.0.0.0/8` en endpoints remotos. PR #42 corrige ese defecto; hasta su integración, CHX-015 no se considera endurecida.
- PR #42 y #43 son las únicas PR abiertas conocidas en este corte. #42 requiere CI y revisión de seguridad; #43 requiere validación documental y revisión de autoridad.

Node requerido: `>=24.15.0 <25`. Los resultados de workflows y pruebas solo se atribuyen al SHA exacto donde fueron ejecutados; no se afirma una suite completa sobre el main actual.

## Límites operativos vigentes

CHX-015 continúa siendo selección de ruta, no invocación de proveedor. No iniciar inferencia, adaptadores, llamadas HTTP, procesos, workers ni servicios persistentes; no emitir grants, acceder a secretos ni alterar producción. Los despliegues automáticos asociados a fusiones aprobadas están autorizados; no realizar despliegues manuales.

CHX-016 Mission Economy queda condicionada a la corrección e integración de CHX-015 (#42) y a la reconciliación de continuidad (#43). Debe usar recibos existentes válidos, mantener estimación, reserva, consumo medido y desconocido como estados distintos, y reutilizar el ledger existente sin crear presupuesto operativo. CHX-017 y Hybrid Readiness continúan pendientes.

**Nota histórica:** el contenido que sigue conserva los cortes, resultados, hashes y límites de fases anteriores como evidencia histórica; sus referencias de main no describen el estado actual.

---

## 1. Autoridad y precedencia documental

Este documento es la referencia de continuidad técnica desde la fecha de corte indicada. Para resolver contradicciones:

1. La Constitución, los contratos canónicos, MANDATUM y las políticas de seguridad vigentes conservan precedencia para identidad, autoridad, custodia y límites.
2. Las instrucciones humanas más recientes determinan el alcance autorizado, siempre dentro de esas garantías.
3. El estado de código se determina por el SHA real de `main` y por PRs fusionadas; una rama o PR abierta no se considera integrada.
4. Este documento y el plan CHX-013 describen el estado y la secuencia aprobada. README y ROADMAP son resúmenes.
5. Los informes de fases y documentos anteriores son evidencia histórica de su alcance, fecha y entorno; no son órdenes para repetir experimentos ni reactivar autorizaciones consumidas.
6. `DEVELOPMENT_CHECKPOINT.json` es un checkpoint raíz histórico congelado: no editarlo ni regenerarlo.
7. `CONTINUITY_CURRENT.json` conserva los datos estructurados históricos; sus campos superiores se actualizan para apuntar a la continuidad vigente. Los registros de pilotos y evidencia históricos no se reescriben.
8. `AGENTS.md` aporta convenciones del repositorio. Las instrucciones históricas específicas de fases anteriores no prevalecen sobre la Constitución, las autorizaciones actuales ni esta continuidad.

No se deduce autorización por el mero hecho de que una capacidad exista en el código, figure en un informe o aparezca en una rama.

## 2. Línea base Git verificada

| Hito | Estado | SHA |
|---|---|---|
| PR #30 — CHX-012 Fase 2H | Fusionada en `main` | `085df3bd9139876edfe69f5a175dedecf685128f` |
| PR #31 — plan CHX-013 | Fusionada mediante squash | `70948f9fc6e8cc12236cd145402e2d183d8a44a6` |
| `main` al corte | Confirmada en GitHub | `70948f9fc6e8cc12236cd145402e2d183d8a44a6` |

PR #31 incorporó únicamente `docs/CHX013_PRODUCT_EXPANSION_PLAN.md`. No añadió código de runtime. GitHub reportó la firma del commit de fusión como verificada.

La rama `main` aparece sin protección y sin checks obligatorios configurados en la consulta realizada. Por tanto, el proceso de PR y revisión humana sigue siendo un control de trabajo, no una barrera técnica impuesta por branch protection. No se cambió esa configuración en esta fase.

## 3. CHX-012: capacidad y límites vigentes

La observabilidad integrada sigue siendo parcial y específica por fuente:

- inspección estructural de SQLite/IntegrityStore;
- eventos de auditoría GÉNESIS;
- lectura de auditoría MANDATUM bajo las claves suministradas;
- muestra explícita, puntual y bajo demanda de CPU acumulada y RSS del proceso Node.

La muestra de recursos tiene alcance `process`, integridad `unverified` y frontera `structural-only`. CPU son contadores acumulados desde el inicio del proceso; no son porcentaje ni coste de una misión. CPU y RSS no forman una medición atómica.

Continúan excluidos y deben representarse como `unknown` desde los adaptadores observacionales actuales:

- `OperationQueue.snapshot()`;
- `Conscience.report()` y `Conscience.evidence()`;
- `ConsoleOperation.view()`.

No existe snapshot multifuente consistente, ancla criptográfica externa demostrada, autenticación independiente de la raíz local, telemetría continua ni coste por misión derivado de esta muestra. `structural-only` no equivale a certificación externa.

CHX-011 tampoco equivale a un sandbox de sistema operativo. No ejecutar código no confiable en el host.

## 4. Evidencia de validación

La evidencia versionada de PR #30 informa:

- `npm run verify`: 318 pruebas; 308 aprobadas, 10 omitidas y 0 fallidas.
- Las 10 omisiones requieren PostgreSQL aislado, que no se inició.
- GitHub Actions: workflow **CHX-012 SQLite and observability validation**, ejecución 10, resultado `success`, probado sobre el head `5c9bb999110b4ab0d4265e0ebb6ec05b55d2d58d` de PR #30.
- Vercel reportó estado `success` para el commit de fusión de PR #30.

Estos resultados pertenecen al candidato de PR #30 y su commit probado. No se repitió la suite sobre el nuevo `main` tras fusionar PR #31 ni durante esta actualización documental. PR #31 obtuvo un Preview de Vercel `READY`; no tuvo una ejecución de GitHub Actions reportada en la consulta. No se inició manualmente un despliegue de producción.

No atribuir las 318 pruebas a una ejecución de esta rama ni afirmar que PostgreSQL fue validado.

## 5. EDEN y estado operativo

EDEN ya contiene componentes nativos locales: organizaciones firmadas, catálogo, ciclo de aprobación, misiones deterministas, memoria estructurada aislada por organización y scanner estático acotado. Reutilizar esas capacidades; no crear un runtime, memoria, cola o scheduler paralelo.

Los límites documentados permanecen: un supervisor local, sin aislamiento multiusuario/tenant, sin billing, sin planificación general ni modificación autónoma de software. La aprobación de una misión no equivale a concesión técnica ni inicia por sí sola un worker.

La última evidencia versionada mantiene EDEN-0001, workers persistentes e inferencia inactivos. Esta actualización no inicia servicios, PostgreSQL, workers, modelos, inferencia ni procesos locales; tampoco inspecciona el estado vivo de una máquina Windows.

## 6. Autorización del programa CHX-013

El titular aprobó el plan CHX-013 y autorizó lectura, escritura y ejecución de las fases siguientes dentro del alcance documentado, con entregas independientes.

- **Fase 0 — plan:** aprobada e integrada por PR #31.
- **Fase 1 — continuidad:** autorizada; se entrega mediante esta rama y su PR documental.
- **Fases 2–9:** autorizadas como línea de trabajo del plan; cada una conserva su propia rama, PR, criterios de aceptación y revisión. No se encadenan ramas dependientes de PR no fusionadas.

La autorización general de desarrollo no convierte en autorizados automáticamente el gasto de inferencia, llamadas a proveedores reales, creación/uso de secretos, despliegue o promoción de producción, activación de servicios persistentes, ejecución de código no confiable ni cambios de Constitución/mandatos. Esos actos conservan sus controles técnicos y requieren la autorización específica correspondiente. No hay auto-merge ni autoaprobación por agentes.

## 7. Secuencia vigente

La secuencia canónica, los criterios de salida y los riesgos de cada entrega están en [CHX013_PRODUCT_EXPANSION_PLAN.md](CHX013_PRODUCT_EXPANSION_PLAN.md):

1. Continuidad verificable — esta Fase 1.
2. EDEN product contract.
3. Mission-to-delivery vertical slice.
4. Product console.
5. Evaluación de inteligencia colectiva.
6. Abstracción y enrutamiento de proveedores, inicialmente con mocks.
7. Economía y medición por misión.
8. Autodesarrollo supervisado, sin autoaplicación ni auto-merge.
9. Preparación híbrida, sin habilitar cloud runtime.

Cada PR se crea desde el último `main` aprobado, limita su alcance, reporta pruebas reales y no afirma capacidades que no se hayan implementado y verificado.

## 8. Fuentes primarias

- [PR #30 — captura puntual de recursos](https://github.com/FIREmica/cherubim-xii/pull/30)
- [Informe Fase 2H](CHX012_PHASE2H_RESOURCE_REPORT.md)
- [PR #31 — plan CHX-013](https://github.com/FIREmica/cherubim-xii/pull/31)
- [Commit de continuidad integrada](https://github.com/FIREmica/cherubim-xii/commit/70948f9fc6e8cc12236cd145402e2d183d8a44a6)
- [Integración nativa EDEN](EDEN_NATIVE_INTEGRATION.md)
- [Constitución](../CONSTITUTION.md)
- [Arquitectura](ARCHITECTURE.md)
- [Checkpoint histórico congelado](../DEVELOPMENT_CHECKPOINT.json)
