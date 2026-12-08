# CHX-009-T — Cierre experimental y continuidad

**Orden humana, 2026-12-08:** registrar todo y fusionar PR #11, continuar
en una próxima sesión. Se acepta la incorporación del motor experimental,
no la suficiencia de sus respuestas ni autonomía operativa.

## Estado de los experimentos reales

| Piloto | Modelo | Entrada | Salida | Total | Resultado |
|---|---|---:|---:|---:|---|
| 0001 | Qwen 0.5B | 914 | 48 | 962 | Respuesta insuficiente |
| 0002 | Qwen 0.5B | 716 | 51 | 767 | 1/4 secciones; citas incompletas; inglés |
| 0003 | Qwen 1.5B | 716 | 63 | 779 | 1/4 secciones; español y citas estructuralmente válidas |
| 0004 | Qwen 1.5B | 694 | 307 | 1001 | Rechazado; salida no conservada |
| Total | | 3040 | 469 | 3509 | 0 reservas pendientes |

Lectura independiente de SQLite y referencias de integridad confirmó
cuatro firmas, planes, cadenas contables, recibos, hashes de estado y
continuidad entre pilotos. Los estados de 0001-0003 coinciden con sus
evidencias archivadas. En 0004 el guard de recibo no dejó suspensión
activada; el rechazo es compatible con la validación posterior del
plan/respuesta. No se puede determinar el motivo concreto porque no se
conservaron el texto rechazado ni el error de validación. No inventar
cobertura de campos ni causa. Se preserva el resultado terminal sin repetir.
Los 3509 tokens corresponden solamente a los cuatro pilotos; el consumo
histórico anterior y sus intentos desconocidos permanecen separados.
No hay evidencia de superioridad colectiva o veracidad semántica.

## Alcance y evidencia

PR #11: CHX-009-T, rama feat/chx-009t-primum-colloquium.
Motor probado en bc0b1cb786834d53671c44977f68dcb2052cdf46:
166/166 pruebas con PostgreSQL aislado, 25/25 focalizadas, 7/7 navegador,
sin omisiones ni fallos. PostgreSQL y puerto 3190 de pruebas cerrados.
La entrega de cierre solo agrega documentación y registros observados.
No hay verificación CI remota reportada; no se presenta como certificación
de producción. Los archivos COLLOQUIUM-0001 a 0004-OBSERVED.json y
CHX009T_CLOSURE.json contienen las observaciones; no son recibos firmados
independientemente por el proveedor. Las claves privadas y las bases no
se publican en Git. Se conserva el registro local en
C:/CHERUBIM-XII.C/var/console-colloquium-live y el worktree de desarrollo
C:/CHX009T-review. No borrar ni reiniciar la base ni sus anclas.

## Próxima sesión (no iniciada)

COLLOQUIUM-0005 — Autocorrección supervisada, propuesta pendiente.
Primero añadir diagnóstico persistido y acotado de rechazos, distinguiendo
validación de recibo, fuente/plan, esquema, campos y citas; conservar
evidencia no confiable en cuarentena, sin herramientas ni ejecución.
SANADOR propone corrección y EVOLUCIÓN registra aprendizajes revisables.
Probar casos de error con mocks, no repetir el piloto 0004 ni declarar
que se conoce su causa. Una nueva prueba real requiere una nueva
concesión firmada específica, presupuesto independiente y criterio de
evaluación previamente definido. No activar reintentos automáticos,
autoaprobación, CHX-010 ni despliegue.
Integración GitHub App para terceros sigue siendo una propuesta futura.

La fusión autorizada se limita a PR #11; conservar rama y commits.
Mantener el bloqueo histórico de inferencia y operaciones sensibles, la
custodia física externa pendiente, y los riesgos de raíz/SO/ancla.
No se ejecutará trabajo adicional durante la pausa.
