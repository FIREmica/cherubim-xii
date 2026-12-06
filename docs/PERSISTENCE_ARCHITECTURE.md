# Persistencia CUSTODIA

`DocumentStore` es el puerto asíncrono independiente de SQL. El coordinador CUSTODIA
no importa drivers ni Node sqlite. `SQLiteStore` y `PostgresStore` implementan lectura
versionada, transacción de documento, rollback y cierre. GÉNESIS conserva su API SQL
histórica para compatibilidad; las 29 pruebas previas siguen ejecutándose.

Estado de custodia v2 serializable, máximo 2 MB por documento. La migración de almacén
v0→v1 crea id, revisión y body. Reapertura es idempotente y versión futura se rechaza.
No equivale a un esquema de tablas de misión optimizado para gran escala. La revisión
de almacén controla persistencia; la revisión lógica de ledger conserva continuidad
después de restauración entre backends.

SQLite: WAL, synchronous=FULL, BEGIN IMMEDIATE, cola compartida por archivo dentro de
un proceso. Los callbacks no deben esperar efectos que dependan de otra transacción
del mismo archivo (no reentrantes). Procesos distintos usan el bloqueo de SQLite y
busy_timeout limitado. PostgreSQL: un mismo cliente por transacción, advisory lock de
documento antes de creación y SELECT FOR UPDATE; sin pool.query durante transacción.
Referencia: https://node-postgres.com/features/transactions.

Se clona el resultado antes de COMMIT: un resultado no serializable no puede producir
un rechazo después de haber confirmado estado. Los rechazos de dominio dejan evento
de denegación; fallos de almacenamiento revierten toda la operación.

## PostgreSQL local autorizado

Se creó un clúster nuevo PostgreSQL 18 en `var/custodia-postgres/data`, solo loopback
127.0.0.1:55492, usuario/base chx_custodia, SCRAM y credencial nueva generada para esta
orden. No se usaron servicios Windows, Supabase, bases ajenas o credenciales existentes.
El adaptador rechaza otros hosts/puertos/bases/usuarios antes de conectar.

`scripts/verify-local.ps1` exige ownership.json local, arranca solo ese clúster, carga
la credencial de prueba excluida de Git y lo detiene en finally. `npm run verify:postgres`
ejecuta toda la suite sin omitir conformidad PostgreSQL. Sin CHX_TEST_PG_URL, dos pruebas
PostgreSQL se omiten explícitamente; eso no prueba conformidad. El cierre registra la
ejecución real con PostgreSQL y el servidor detenido.

Para otra máquina, preparar bajo nueva orden un clúster vacío en esa ruta con initdb
SCRAM, puerto indicado y base exclusiva; generar credencial nueva y ownership.json con
project=CHERUBIM XII, directory=ruta absoluta de var/custodia-postgres y port=55492.
No adoptar servicios o contraseñas existentes. La evidencia no contiene esa contraseña.

Conformidad ensayada: migración inicial/reapertura, concurrencia, rollback, límites de
tamaño, resultados no clonables, misión completa en ambos backends y restauración
SQLite→PostgreSQL. Un proceso PostgreSQL termina en plena transacción y su inserción
no aparece después. La demostración termina otro proceso SQLite con transacción abierta
y recupera las tareas confirmadas. No se probó fallo físico de disco/corte eléctrico.
