# CHX-009-R — aceptación humana condicionada y fusión

Registro de la orden humana expresa recibida el 07/12/2026, America/Montevideo:
«Autorizo expresamente la aceptación técnica condicionada de LIBERUM ARBITRIUM para
desarrollo y operación determinista local supervisada». Este registro no simula una
firma criptográfica humana ni una certificación externa.

- Repositorio privado: FIREmica/cherubim-xii; PR #10.
- HEAD autorizado: `ec63b03c8d07ff1eb093f2b5cc14c285b2faf929`.
- Main anterior: `37525f15195c49e140d302c126ac28b689347e3b`.
- Merge commit: `859a43056e3a8dfe820d0c36e3d7c6725de0a74f`.
- Padres del merge: main anterior y HEAD autorizado, en ese orden.
- Árbol del merge idéntico al HEAD autorizado, sin cambios posteriores no revisados.
- Fusión GitHub mediante método merge y guarda expected_head_sha. No squash/rebase.
- Main local actualizada por fast-forward. La reconciliación posterior añade
  continuidad, comprobación offline de manifiestos y corrige el import ESM del CLI;
  no cambia el motor de misiones, pruebas ni dependencias.

## Alcance aceptado y límites

Aceptación **CONDICIONADA**, exclusivamente desarrollo y operación determinista local
supervisada ya autorizados. Propuestas no conceden permisos. Cada ciclo/plan/cola
requiere concesión humana vigente; caducidad, cancelación y suspensión permanecen.
La autorización de fusionar PR #10 quedó consumida; no inicia otra fase ni trabajo.

| Condición / riesgo | Estado tras aceptación |
| --- | --- |
| Custodia física externa | PENDIENTE; procedimiento preparado, no aprovisionado |
| USB defectuoso | PROHIBIDO utilizarlo; no montado, probado, reparado ni formateado |
| Compromiso conjunto raíz/OS/ancla | Riesgo residual crítico fuera de garantías locales; suspender ante sospecha |
| Referencia ausente/antigua o restauración | Operaciones sensibles bloqueadas, restauración en cuarentena |
| Consumo histórico | 1.077 tokens conocidos, intentos fallidos y saldo efectivo indeterminados |
| Inferencia nueva | BLOQUEADA, presupuesto nuevo: 0; no activar proveedores |
| Claves operativas / secretos | Sin modificación/exportación; requieren orden específica |
| Deep / revisión mediante servicios pagos | Retirados como requisitos; historia conservada |
| CHX-010 y CHX-009-T | NO AUTORIZADAS, no iniciadas |

No servicios permanentes, schedulers, despliegues, gastos o ampliación de privilegios.
La custodia pendiente y los riesgos no desaparecen por aceptar o fusionar. No hay
seguridad absoluta, superioridad colectiva ni independencia de confianza demostradas.

## Conservación y comprobación del cierre

Las 146 pruebas, las evidencias y los seis commits de la rama desde main anterior se
conservan como ancestros del merge. Rama histórica `feat/chx-009-libre-albedrio`
retenida local/remota en el HEAD autorizado; no se borran otras ramas.
ALBEDRIO-0001 y ambos manifiestos anteriores se conservan sin reescribir ni repetir.
146/146 con PostgreSQL y seis pruebas previas de navegador son resultados históricos
verificados durante desarrollo, no una ejecución nueva en esta fusión.

Durante la fusión no se repitieron build, suite, audit ni ALBEDRIO: el árbol del merge
es idéntico al HEAD aprobado. En la reconciliación posterior se modificó únicamente
el import ESM del entrypoint CLI, además de documentación y scripts de evidencia; no
se alteraron el motor de misiones, los tests ni las dependencias. Se verifican
documentación, integridad de manifiestos y SHA local/remoto; no implica aceptación de
producción. `node scripts/verify-chx009r-evidence.mjs` admite el nuevo
manifiesto de continuidad y contrasta también los dos históricos contra sus commits
de referencia. El fallo por inventario incompleto continúa cerrado.

En la reconciliación del 08/12/2026, `npm run build`, el verificador offline y
`npm run council:verify` pasaron; el verificador confirmó 287 fuentes y ambos
manifiestos históricos. Tras corregir la resolución del CLI, `npm run verify` pasó
con 139 pruebas, 0 fallos y 7 pruebas PostgreSQL omitidas por sus guardas. La evidencia
anterior de 146/146 con PostgreSQL aislado se conserva; ALBEDRIO-0001 no se repitió.
El CLI JavaScript `src/console/cli.js` usa el módulo ESM del servidor compilado en
`dist/src/console/server.js`; requiere `npm run build`, que evita colisión con el CLI
TypeScript compilado en `dist`. Conserva el límite de directorio bajo `var/`, los
puertos 3186/3187 y el cierre en SIGINT/SIGTERM. Un arranque desde `src` detectó y
corrigió el import inexistente `./server.js`; se revalidó con almacenamiento aislado
en Linux. Esta sesión corre en Linux: no se ejecutó el CLI en Windows y no se afirma
una validación de runtime allí.

Evidencia de aceptación: `docs/evidence/CHX009R_MERGE_ACCEPTANCE.json`.
Nuevo manifiesto: `docs/evidence/CHX009R_MERGE_SOURCE_MANIFEST.json`; los anteriores
siguen intactos. El SHA del commit documental final, cotejo local/remoto, privacidad,
estado Git y ausencia de procesos temporales se conservan en
`.git/chx009r-merge-delivery.json`, evitando autorreferencia en el commit.

Continuidad: recuperar checkpoint y este acta ante una nueva orden. No usar el USB
defectuoso, levantar bloqueo o iniciar CHX-010/CHX-009-T por inferencia de esta aceptación.
