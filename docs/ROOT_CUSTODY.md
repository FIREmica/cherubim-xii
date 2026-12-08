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

## Custodia offline mediante USB desconectable — procedimiento preparado

Estado: **PREPARADO / NO APROVISIONADO**. Esta orden no identifica, monta, formatea,
escribe ni comprueba ningún dispositivo físico; tampoco firma con claves operativas.
La aceptación humana condicionada y fusión de PR #10 no aprovisionan esta custodia.
El **USB defectuoso queda expresamente excluido**: no utilizarlo, montarlo, repararlo,
formatearlo ni ensayar recuperación con él. No se comprobó ni tocó ningún dispositivo.
Usar un USB ya disponible y controlado por el propietario. Si no existe, mantener
pendiente sin comprar, instalar dependencias o recurrir a servicios pagos. Deep y
cualquier revisión mediante servicios pagos no son requisitos presentes ni futuros;
sus registros históricos se conservan sin convertirlos en una tarea pendiente.

### Aprovisionamiento futuro con autorización específica

1. El custodio humano identifica físicamente el USB propio (marca/identificador y
   capacidad) y su ubicación de guarda. No seleccionar una unidad solo por su letra;
   no adoptar medios desconocidos, formatearlos ni borrar datos. Toda preparación
   física queda pendiente de orden específica. No se presupone cifrado del USB.
2. Definir paquete **de referencia pública**: raíz pública y huella previamente
   contrastada por canal humano independiente, último checkpoint firmado ya válido,
   revisiones/hashes mínimos, hashes del estado vigente de revocaciones y del bloqueo
   presupuestario, y manifiesto SHA-256. No incluir estado completo, memoria privada,
   objetivos, SQL, PEM privados, frases, tokens ni archivos de configuración secretos.
   Un hash del archivo de revocaciones no sustituye conservar sus datos recuperables
   en el respaldo cifrado bajo custodia separada.
3. Obtener un corte consistente con el sistema supervisado suspendido. El checkpoint
   externo debe corresponder al snapshot; si no existe uno firmado confiable, detener
   aprovisionamiento. Generar nuevas firmas con claves operativas, exportar secretos
   o transferir respaldos operativos cifrados requiere autorización específica y queda
   fuera de esta preparación. No usar claves públicas de fixtures como raíz operativa.
4. Con autorización física posterior, copiar únicamente el paquete público aprobado al
   dispositivo identificado, con directorio nuevo por checkpoint (sin sobreescribir el
   anterior). Calcular SHA-256 en origen y destino mediante `Get-FileHash -Algorithm
   SHA256` y verificar firmas con las herramientas locales. SHA-256 detecta cambios,
   pero no prueba autoría sin firma y huella raíz confiables. No abrir ejecutables del USB.
5. El custodio registra fecha, huella del checkpoint/raíz, revisiones, hashes y resultado
   de lectura posterior en un recibo separado. Conservar también en papel u otro medio
   ya disponible el identificador/hash del **último** checkpoint aceptado. Esa anotación
   permite advertir que alguien sustituyó el USB por una versión antigua válida.
6. Expulsar mediante Windows y desconectar físicamente. Guardar fuera del equipo y
   del conjunto restaurable, separado de la frase del respaldo y las claves privadas.
   La copia conectada permanentemente no cumple custodia offline. No crear un watcher,
   tarea programada, sincronización en nube o servicio de actualización del USB.

### Comprobación y actualización manual

Ante recuperación sensible, el humano identifica el medio, contrasta su último hash
con la anotación externa, verifica firma/raíz y revisiones, y comprueba que no se
reactiven revocaciones, permisos vencidos o saldo consumido. Abrir exclusivamente los
archivos de referencia; mantener restauración en cuarentena. USB ausente, ilegible,
antiguo, firma inválida, estado no conciliable o custodia dudosa **bloquean operaciones
sensibles**. No convertir una revisión antigua en mínimo actual para hacerla pasar.

Cada nuevo checkpoint requiere el mismo ciclo manual bajo autorización vigente;
registrar cuál sustituye al anterior y desconectar después. Una copia offline antigua
solo acredita el estado en su fecha: no demuestra que no hubo cambios posteriores.
Si no puede demostrarse actualidad, no operar sensiblemente. El riesgo de sustitución
de USB y anotación, manipulación previa en máquina comprometida, pérdida/robo del
medio o compromiso de raíz permanece. No se afirma doble custodia ni inmutabilidad.

El recibo de aprovisionamiento efectivo deberá indicar identificador físico aprobado,
checkpoint, raíz/huella contrastada, cotejo origen/destino, fecha, custodio y confirmación
de expulsión/desconexión. **Hoy esos datos no existen**; el procedimiento preparado
no satisface ese recibo ni levanta bloqueos. No se exportaron secretos.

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
