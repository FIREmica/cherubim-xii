# CHX-008-R — recuperación y aceptación final

> Cierre posterior autorizado: PR #9 fusionada mediante merge commit
> `798fc4c53a7f2db7a7a5b804dee750a02cfdadfb`, HEAD revisado
> `02a024aa44e2ff10d33aff4105fea1b1fdfb4211`; once commits conservados.
> Main actualizada por fast-forward. Inferencia adicional bloqueada y CHX-009
> no iniciada. El informe inferior conserva la aceptación anterior a la fusión;
> el estado vigente está en DEVELOPMENT_CHECKPOINT.json.

Fecha de la orden: 07/12/2026, America/Montevideo. Ejecución local Windows; sin
inferencia adicional. PR #9 permanece en borrador, sin fusión ni CHX-009.

## 1. Conservación y sincronización

Se conservó `AUDIT_20261207.md`, SHA-256
`f62efef5e58de784988eb1ee7d5c8b0d656451b3fb52ee6c5b59067ac0e76085`.
Era el único cambio local previo, sin seguimiento; se incluye en esta entrega.
`main` avanzó por fast-forward de `69088ec` a
`9e02c425bfec45516cf36630f80b5297b1361096`. No hubo reset, sobrescritura ni fusión.

## 2. Revisión aislada de PR #9

Base recuperada: `d0285ff5bf427f564c18f85a2b6ee37551a8f65e`, rama
`feat/chx-008-consolidacion`. Copia sin datos de operación en
`var/chx008r-acceptance`, creada mediante `git archive`, con instalación independiente
`npm ci --ignore-scripts`. No se duplicó la PR. El manifiesto
`evidence/CHX008R_VALIDATED_SOURCE.json` compara 93 archivos de código, pruebas y
configuración entre copia validada y entrega, normalizando únicamente LF.

## 3. Continuidad

AGENTS.md, README, checkpoint, guía de operación y conexión al modelo distinguen
estado vigente e historia. Los informes previos se conservan con referencias al
cierre actual. La constitución y las doce identidades no se modificaron.

## 4. PostgreSQL y suite

- Base original de PR #9: **107/107**, con PostgreSQL local aislado, cero omisiones.
- Entrega corregida: **110/110**, con PostgreSQL aislado, cero omisiones.
- Tres regresiones nuevas: bloqueo de concesiones IA al autorizar/recuperar;
  rechazo del proveedor real antes de reservar/contactar red; compatibilidad de la
  evidencia histórica de operación sin aceptar progreso colectivo ausente o nulo.
- Compilación TypeScript estricta aprobada. No hay linter configurado; no se añadió.
- `npm audit`: cero vulnerabilidades informadas. No cambiaron dependencias.
- Cobertura ECC ejecutada en la etapa de 109 casos, antes de añadir la regresión
  histórica final: GÉNESIS 97,44% líneas, 87,19% ramas y 98,04% funciones. El comando
  de cobertura limita su alcance a GÉNESIS; no representa cobertura de todo CHX-008.

Los logs completos de las suites y navegador se conservan en `evidence/` y están
referenciados por SHA-256 en `CHX008R_ACCEPTANCE.json`.

## 5. Navegador, herramientas, permisos, cancelación y recuperación

Chrome/Playwright: **5/5**, escritorio ES, móvil EN sin desbordamiento, observador
sin escritura, origen/CSRF, autorización separada, parada y recuperación humanas.
La misión colectiva del navegador ejecutó herramientas deterministas, sin modelo
ni tokens. Los tests del motor verificaron diez herramientas cerradas, rechazo por
identidad, entrada/salida acotadas, objetivos desconocidos, tres rutas de misión,
conocimiento revisado, propuestas aisladas, leases, fencing, cancelación y reapertura.
No se aplicó ningún candidato de ingeniería al motor.

## 6. Runtime Windows sin inferencia

`scripts/verify-windows-runtime.py` confirmó hashes de archivo/modelo contra el
recibo local, comparó **51 ejecutables/DLL** instalados con el ZIP y ejecutó solo
`llama-server.exe --version`: build **13024**, commit **2ed8d0971**, Windows x86_64.
Proceso terminado con código 0; sin cargar modelo, servidor ni generación.
No se revalidó remotamente el release: la procedencia se limita al recibo existente
y la concordancia del archivo. Evidencia: `CHX008R_WINDOWS_RUNTIME.json`.

## 7. Consumo histórico

Las dos evidencias firmadas validaron 514 + 563 = **1.077 tokens conocidos**, seis
llamadas. Se inspeccionaron doce bases SQLite locales en modo solo lectura, sin
exportar objetivos ni respuestas y sin cambiar sus hashes. Ninguna contenía el
ledger `chx008-inference`. No se encontró un recibo adicional recuperable dentro
del repositorio autorizado; no se presume acceso al almacenamiento efímero remoto.

Consumo de intentos fallidos: **desconocido**. Saldo efectivo: **desconocido y
bloqueado**, sin usar 1.923 como crédito disponible ni reiniciar el techo de 3.000.
La conciliación completa sigue sin poder demostrarse. El bloqueo está en el código,
sin interruptor de entorno: consola sin nuevos grants IA, trabajador sin arranque
de proveedor, motor Conscience bloqueando LocalProvider antes de reservar y demos
de inferencia detenidas antes de crear procesos/datos. Los adaptadores simulados
continúan comprobando el motor sin generar tokens.

## 8. Problemas reproducidos y corregidos

1. La autorización colectiva creaba un ledger/grant IA pese al bloqueo documental.
   Eliminado ese efecto; regresiones RED/GREEN registradas.
2. El navegador exigía inferencia nueva y fallaba en entorno sin modelo. Ahora
   comprueba la ruta determinista con cero tokens y mantiene separada la evidencia
   histórica. La consola suma las dos evidencias (1.077) y no marca agentes conectados.
3. `verify-operation.mjs` fallaba sobre OPERACION-0001 original al exigir progreso
   añadido después. Se admite su ausencia solo en tareas estáticas antiguas; para
   colectivas sigue siendo obligatorio. Hash y firma originales intactos.
4. Las pruebas de evidencias devolvían éxito si faltaban archivos obligatorios.
   Ahora exigen su presencia y validan sus firmas.

## 9. Evidencias y cierre remoto

Evidencia de aceptación: `evidence/CHX008R_ACCEPTANCE.json`; manifiesto de fuentes;
informes de runtime e historia; logs de 107/107, 110/110 y 5/5; verificadores offline
de OPERACIÓN, CONSCIENCIA, MEMORIA, EVOLUCIÓN y MANIFESTACIÓN. No se regeneraron
demostraciones ni se modificaron evidencias firmadas anteriores.

La entrega se publica exclusivamente en la rama de PR #9. El recibo final local
`.git/chx008r-delivery.json` registra SHA local/remoto, main, privacidad y estado de
la PR después del push, evitando una autorreferencia de SHA en este documento.

## 10. Límites y siguiente paso

Aceptación técnica local aprobada para la ruta determinista supervisada. Aceptación
de inferencia nueva: **bloqueada por presupuesto indeterminado**. No se demuestra
autonomía 24/7, superioridad colectiva ni inferencia real Windows. Los servicios
temporales de prueba quedaron detenidos; no se activó ningún servicio permanente.
Tokens adicionales del runtime del proyecto: **0**; consumo de esta sesión Codex
no medido. Próximo paso permitido: revisión humana de PR #9 y de la incertidumbre
presupuestaria. Sin fusión, CHX-009 o habilitación de inferencia por esta entrega.
