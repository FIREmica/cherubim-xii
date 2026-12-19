# EDEN product contract — CHX-013 Fase 2

**Estado:** contrato determinista versionado; no conectado a persistencia ni a rutas de producto.  
**Versión:** `EDEN_PRODUCT_CONTRACT_VERSION = 1`.  
**Módulo:** `src/eden/product-contract.ts`.

## Reutilización del core existente

Esta fase no introduce otra organización, departamento, misión, mandato ni identidad. Proyecta los tipos ya persistidos por `EdenOrganizations`:

- `OrganizationRecord` es la fuente de perfil y ciclo de vida de la organización.
- `OrganizationDepartment` define departamentos y asignación de guardianes.
- `OrganizationMandate` define roles organizacionales heredados del contrato MANDATUM.
- `OrganizationMission` define propuestas y aprobación para revisión del motor.

## Contratos añadidos

- **Organization profile:** proyección de solo lectura para presentación del perfil organizacional. No representa una cuenta, usuario, sesión o nueva identidad.
- **Department profile:** conserva el ID, nombre y propósito del departamento y proyecta los guardianes asignados.
- **Organizational role profile:** se deriva de un mandato existente y queda ligado a un departamento y al hash del contrato. La autoridad es siempre `inherited-only`; `executionAuthority` siempre es `false`. No añade herramientas ni permisos.
- **Mission contract:** conserva el ciclo de vida y el techo declarado de tokens como metadato, separado de la reserva real. Exige ejecución manual, grant de inferencia `not-issued`, ID nulo y reserva cero. El grant firmado de la cola de operaciones es un control separado y no reserva tokens de modelo.
- **Deliverable contract:** contiene solo metadatos acotados, hash, tipo MIME, tamaño, organización, misión y guardián responsable. No contiene bytes, rutas locales, URLs ni acceso a almacenamiento.
- **Acceptance record:** vincula una decisión del supervisor humano con el entregable y criterios. `signatureStatus: not-represented` deja claro que el contrato no es una firma ni prueba criptográfica de aceptación.
- **Lifecycle policy:** define transiciones deterministas de entregables; no persiste eventos ni cambia estados por sí sola.

## Validación

Los validadores son puros, rechazan claves desconocidas, límites inválidos, guardianes ajenos, asignaciones duplicadas, hashes mal formados, grants o permisos añadidos y vínculos inconsistentes. La suite nueva usa fixtures sintéticos y el runner nativo de Node; no abre SQLite, IntegrityStore, PostgreSQL, workers, servicios ni proveedores.

## Fuera de alcance

No hay migración, escritura, endpoints, UI, ejecución de misiones, emisión de grants, firma de aceptaciones, almacenamiento de artefactos, proveedor de IA, consumo de inferencia ni cambios en los doce contratos canónicos. La siguiente fase puede integrar un flujo vertical reutilizando estos contratos después de revisión independiente.
