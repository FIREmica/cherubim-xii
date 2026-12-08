# Custodia de autoridad — CHX-009-R

LIBERUM ARBITRIUM es iniciativa, deliberación y selección funcional de propuestas
bajo autoridad humana. El núcleo no es un agente. Se conservan las doce identidades,
contratos y propósitos canónicos; ninguna mayoría concede privilegios.

## Responsabilidades y controles

| Función | Autoridad | Control verificado |
| --- | --- | --- |
| Firma fundacional/certificados | Raíz Ed25519 | Supervisor/agente no pueden rotar o revocar certificados raíz |
| Autorización de misión y conciliación | Supervisor humano certificado | Raíz/agente no sustituyen la firma humana de concesión |
| Ejecución | Worker con concesión/cola/plan/identidad exactos | Revalidación antes de ejecutar y confirmar, leases y fences |
| Auditoría | Lector con raíz pública y mínimo confiable | Sin claves privadas; rechaza evidencia incompleta o alterada |
| Recuperación | Operador offline | Destino aislado en cuarentena; no implica autorización |

KeyVault cifra PKCS8 y rechaza sobrescritura. No se han tocado, exportado ni sustituido
claves operativas. Los tests generan claves efímeras aisladas y conservan solo las
públicas de evidencia. No publicar PEM privados, frases, SQL o respaldos operativos.

La consola desbloqueada reúne claves de raíz, supervisor y agentes en un proceso
local de confianza. La separación es criptográfica y de roles, no control de dos
personas ni HSM. Proteger sesión, permisos NTFS, máquina, frase y copias offline.
El modo observador carece de escritura; los workers no reciben autoridad raíz.

## Revocación y rotación

Ante sospecha: suspender físicamente la sesión y workers propios antes de reparar
auditoría; conservar evidencia y referencias, nunca intentar inferencias de diagnóstico.
La autoridad raíz firma `revoke-key` para supervisor comprometido o `rotate` con
certificado nuevo y epoch consecutivo. `Custody` revoca la clave previa y cancela
misiones vigentes; rechaza replay, rotación por supervisor y concesiones antiguas.
No borrar revocaciones ni restaurar una base antigua para recuperar disponibilidad.
Consejo, memoria y consola tienen concesiones vinculadas a sus propias políticas:
no asumir propagación automática entre todos los módulos. Tras revocación mantenerlos
suspendidos hasta renovar explícitamente sus políticas y verificar sus anclas.

Generar la nueva identidad offline con custodia independiente, registrar huella por
canal separado y aplicar solo bajo orden humana. No se ejecuta esta operación sobre
claves reales en CHX-009-R. Caducidad y revocación se revalidan antes de operar;
restaurar nunca amplía fechas ni resetea presupuesto.

## Conflicto de interés

El proponente se recusa según reglas existentes; se conservan disenso y minoría.
El supervisor puede firmar una declaración de conflicto por ciclo, persistente y
sin retirada unilateral. Bloquea autorización y ejecución de ese ciclo. No hay
designación automática de suplente ni transferencia de autoridad al Consejo.

## Recuperación y compromiso de raíz

Custodiar por separado último checkpoint firmado, raíz pública/huella, mínimos de
revisión, revocaciones y presupuesto bloqueado. Probar restauración únicamente en
destino nuevo conforme a [procedimiento](CHX009R_BACKUP_RESTORE.md). Referencia
ausente, dudosa o antigua mantiene bloqueo. El verificador no decide cuál copia
humana es la más reciente; esa selección es un acto de custodia.

**Compromiso de raíz: riesgo residual de impacto crítico.** Una raíz robada puede
firmar políticas y evidencia falsas; si además se reemplaza la referencia confiable,
estos controles locales no distinguen la falsificación. Suspender todas las
operaciones, aislar máquina, conservar evidencia por canal independiente y declarar
inválida la cadena desde el último punto externo confiable. La creación de una nueva
raíz, aceptación de historia y recertificación requieren decisión humana externa y
nueva orden; no hay auto recuperación ni certificación externa en esta entrega.
No afirmar cierre incondicional o seguridad absoluta ante este escenario.

## Evidencia reproducible

`tests/custody.test.ts`: firma inválida/replay, rotación, revocación, caducidad,
autoautorización y separación con claves de prueba. `vault.test.ts`: cifrado y no
sobrescritura. `council-adversarial.test.ts`: raíz y agente no autorizan; conflicto
humano bloquea. `resilience-backup.test.ts`: revocación y presupuesto sobreviven
restauración aislada; no se restauran claves privadas. Todos forman parte de la
suite completa con PostgreSQL; ver matriz e informe de consolidación.
