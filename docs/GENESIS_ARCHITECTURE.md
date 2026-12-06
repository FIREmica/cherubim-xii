# Arquitectura GÉNESIS

CHX-001 amplía el prototipo fundacional sin cambiar las doce identidades ni la
constitución. `src/genesis/engine.ts` es el coordinador operativo central; Kernel de
CHX-000 conserva compatibilidad para sus pruebas y no puede autorizar este ejecutor.

```mermaid
flowchart LR
  H[Supervisor humano local] -->|concesión o control Ed25519| C[Coordinador]
  C --> P[Registro y plan canónicos]
  C --> T[Transacción SQLite]
  T --> A[Adaptador puro de la identidad asignada]
  A --> T
  T --> R[Resultado + mensajes + evento + estado]
  R --> V[Verificador offline]
```

## Autoridad y permisos

`preparar` genera una clave Ed25519 en el directorio local de la ejecución. Su clave
pública se fija fuera de la DB y su huella se conserva dentro de ella. Un segundo
coordinador con otra autoridad no puede abrir esa DB. `autorizar --confirmar GENESIS-0001`
firma una concesión de una hora, doce pasos, hash exacto del plan y misión concreta.
La orden humana del chat es la autorización de esta ejecución supervisada.

Es una identidad criptográfica del supervisor local: prueba posesión de la clave,
no identidad civil, presencia humana por paso ni autenticación remota. El vínculo con
el titular se establece por la preparación y custodia local bajo su orden. Los
adaptadores reciben solo tarea/dependencias, sin clave privada, DB o interfaz para
firmar, conceder permisos o cambiar la constitución. No hay código de terceros cargado.
El usuario del OS que pueda leer la clave puede actuar como supervisor; proteger su
directorio mediante ACL Windows. `mode: 0600` por sí solo no configura una ACL Windows.

El plan cerrado exige exactamente doce tareas con identidad, competencia y DAG
canónicos. No acepta proveedores, rutas, comandos o datos arbitrarios. Hay una única
concesión por misión; identificadores y nonces únicos impiden replay. Revocar impide
seguir y no permite reautorizar la misma misión. Crear otra misión exige nueva firma.
Solo el supervisor firma cancelación/revocación. Los controles confirmados sobreviven
al reinicio. La caducidad y el máximo de pasos terminan en `limitada`.

## Máquina de estados

`creada → autorizada → ejecutando → completada`. Desde autorizada/ejecutando, una
cancelación firmada lleva a cancelada. Alcanzar el límite lleva a limitada. Estados
terminales no se reabren. Una revocación deja el estado histórico y bloquea nuevos pasos.
La coherencia del estado se comprueba contra los eventos. Los estados operativos de
agentes de CHX-000 siguen siendo contratos; no se afirma actividad de doce modelos.

## Transacción, cancelación y recuperación

SQLite nativo (sin paquetes de producción), WAL, synchronous=FULL, claves únicas y
BEGIN IMMEDIATE serializan escritores. Cada paso comprueba plan, auditoría, estado,
resultados previos, mensajes, concesión, revocación y dependencias. Calcula el adaptador
síncrono puro y confirma resultado, mensajes, eventos y estado conjuntamente.
Una caída antes del commit revierte todo el paso; tras commit se omite la tarea.
Se garantiza un resultado confirmado por tarea, no una sola invocación física ante
caídas: el cálculo puro puede repetirse. No extrapolar esto a pagos o efectos externos.

La CLI cede control entre pasos. Una cancelación confirmada impide los pasos posteriores;
un paso que ya adquirió el bloqueo puede terminar antes de que se confirme cancelar.
No hay preempción dentro del cálculo atómico ni cancelación distribuida. Los ensayos
incluyen ejecutor vivo con cancelación desde supervisor y rollback por salida abrupta.

## Auditoría e integridad

Eventos secuenciales con hash SHA-256 previo y cabecera en metadata. Los resultados y
mensajes se contrastan con eventos; firmas de concesiones se verifican antes de operar.
Los errores no guardan entradas arbitrarias, claves ni objetivos privados. Los artefactos
de esta fase son exclusivamente sintéticos. No hay reloj confiable ni sellado externo.
La cadena detecta corrupción y alteraciones parciales; el propietario con control total
de archivos puede reescribir cadena y cabecera. No se presenta como log inviolable.

El verificador offline comprueba firma, plan, cadena y mensajes y recalcula los doce
resultados. La evidencia acredita consistencia reproducible y autorización firmada;
no es una atestación externa de ejecución ni prueba de inteligencia real.

## Diseño para PostgreSQL

Las entidades missions, tasks, grants, controls, events, messages y metadata usan claves
relacionales y datos JSON serializados. Una adaptación PostgreSQL deberá reemplazar
BEGIN IMMEDIATE por bloqueo de misión `SELECT ... FOR UPDATE` y transacción; usar JSONB,
constraints y secuencias/bloqueo para auditoría. Preservar unicidad (mission, task), nonces,
atomicidad y revocación bajo el mismo bloqueo. Reemplazar rowid por ordinal explícito.
No hay migración ni cliente PostgreSQL habilitado: compatibilidad de diseño, no backend
probado. No se usó ninguna base de datos externa.
