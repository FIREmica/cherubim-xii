# Respaldo cifrado y restauración aislada

Procedimiento implementado en `src/resilience/backup.ts`; demostración con datos y
claves de prueba, sin copiar instalación ni claves operativas. No añade servicio,
scheduler o dependencia. Solo SQLite propio; PostgreSQL se valida como almacenamiento
transaccional en la suite, sin declarar respaldo de un servidor PostgreSQL.

## Preparación y contenido

1. Suspender operaciones sensibles y comprobar propiedad de la instalación.
2. Obtener snapshot transaccional mediante `encryptedBackup(IntegrityStore, config,
   frase, firmante, raizPublica, evidencias)`. El snapshot valida filas/referencias
   bajo bloqueo SQL. No copiar archivos SQLite abiertos con su WAL por separado.
3. Incluir documentos persistentes (estado, memoria, ledger, revocaciones),
   configuración pública permitida y evidencias JSON expresamente seleccionadas.
   Se incluye manifiesto SHA-256 y checkpoints firmados. Selección limitada a ocho
   evidencias y tamaño acotado; otras evidencias deberán conservarse por custodia.
4. Excluir claves privadas, frases, secretos externos, node_modules, modelos,
   ejecutables, referencias confiables y archivos ajenos. El vault operativo requiere
   custodia separada humana; **este respaldo no recupera claves perdidas**.
5. Guardar únicamente `encrypted` como respaldo local y custodiar `checkpoint`
   firmado en otro medio protegido, con raíz pública y huella previamente conocidas.
   Referencia, archivo cifrado y frase no deben depender de una sola copia restaurable.

AES-256-GCM autentica contenido y cabecera fija; scrypt N16384/r8/p1 deriva la clave
con sal aleatoria de 32 bytes, IV aleatorio de 12 y tag de 16. Frase entre 24 y 256
caracteres. No hay temporales de respaldo en texto plano. Los buffers de clave y
plaintext se borran después del uso; JavaScript no garantiza borrar todas las copias
de strings u objetos en memoria. Proteger proceso y destino con ACL del sistema.

## Restaurar sin activar

1. Leer archivo cifrado, frase y checkpoint **externo más reciente**; verificar huella
   de raíz fuera del respaldo. No aceptar el checkpoint contenido en una copia antigua
   como prueba de actualidad. Si no hay referencia confiable, no restaurar para operar.
2. Ejecutar `isolatedRestore(encrypted, frase, destino, raizPublica, checkpoint)`.
   Destino nuevo bajo `C:\CHERUBIM-XII.C\var`; rechaza sobrescritura.
3. Se autentica AES-GCM y se verifican firmas/manifiesto/revisiones antes de importar.
   Se crea SQLite aislado, configuración pública y evidencias seleccionadas. Se abren
   documentos y comparan hashes/revisiones contra mínimos. Error parcial deja destino
   aislado en cuarentena para investigación, nunca instalación original.
4. La restauración mantiene marcadores de cuarentena: `IntegrityStore` niega escritura
   y la consola no desbloquea. No restaura PEM privados. El SQLite recuperado es
   plaintext local para inspección offline: protegerlo con ACL; no publicarlo.
5. Revalidar certificados, revocaciones, concesiones vencidas, modelo constitucional y
   presupuesto con referencia externa. No extender permisos ni liberar reservas.
   La entrega **no proporciona una acción de activación**. Reanudar operación exige
   nueva revisión humana; una restauración exitosa no la concede.

## Reproducir la demostración

```powershell
npm run build
node --test dist/tests/resilience-backup.test.js
node scripts/verify-chx009r-evidence.mjs
```

La prueba usa directorios nuevos y claves efímeras, abre datos restaurados y recalcula
un ciclo determinista independiente de ALBEDRIO-0001. Rechaza contraseña, tag, hash y
checkpoint incompatibles; conserva revocación de memoria, suspensión y reserva
simulada de 40 unidades. `RESTORE-0001.json` es un recibo firmado del test, **no un
respaldo operativo ni una certificación independiente**. No se ha demostrado recuperación
ante pérdida de disco, corrupción de firmware, compromiso total del SO o pérdida de
la raíz. No reenviar ni publicar respaldos operativos.
