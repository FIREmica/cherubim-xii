# Custodia de claves

Separación: raíz de confianza externa al ledger, clave de supervisor humano certificada
y doce identidades operativas sin firmantes. KeyVault genera claves Ed25519 nuevas,
guarda PKCS8 cifrado AES-256-CBC, exige passphrase de al menos 24 caracteres y usa
creación exclusiva. Rechaza contraseña incorrecta y claves sin cifrar. Los agentes
solo reciben contexto sintético; nunca el vault, passphrase o funciones de firma.

La raíz firma certificados human-supervisor con clave pública, época, vigencia y límite
global. El supervisor firma concesiones ligadas a misión/plan/época, vigencia, límites
y nonce. Las claves operativas CHX no son autoridades. No hay identidad civil verificada,
HSM, biometría, MFA ni protección frente al dueño del OS que controle el proceso.

La rotación exige firma raíz, certificado siguiente, nueva clave, misma política de
presupuesto y nonce sin replay. Retira la clave anterior y cancela atómicamente sus
misiones no terminales; no quedan ejecutando sin autoridad utilizable. La revocación
raíz de una clave también cancela esas misiones. No reanudar una misión cancelada:
crear otra con nueva autorización. Las firmas históricas conservan verificabilidad.

La clave raíz no se rota automáticamente: cambiar el ancla externa exige ceremonia
humana futura. Perder passphrase o raíz no habilita un reset inseguro. Conservar anclas,
copias cifradas y mínimo de revisión fuera del almacén operativo según política humana.
Los bits 0600 no reemplazan ACL Windows; no se modificaron permisos del sistema.

CUSTODIA-0001 usa claves nuevas desechables con passphrase aleatoria solo en memoria,
para no reutilizar credenciales del usuario. Las copias cifradas quedan en var, pero su
passphrase de demostración no se conserva. No son claves de producción recuperables.
El API de vault admite una passphrase custodiada por el operador en uso futuro autorizado.
claves.zip y supabase.txt se excluyen con .gitignore y .git/info/exclude, sin abrirlos,
eliminarlos o publicar su contenido. Claves privadas y bases permanecen bajo var/.
