# Memoria colectiva — CHX-004

El núcleo sigue siendo infraestructura independiente de Codex, ECC o proveedores.
`src/memory/engine.ts` reutiliza DocumentStore: SQLite local y PostgreSQL aislado.
No se añadieron dependencias, vectores externos, servicios o cambios constitucionales.

## Identidad, permisos y confianza

La autoridad humana concede un Lease firmado con storeId, identidad canónica,
clave pública operativa separada, misión, ámbitos y caducidad. Propuestas, consultas
selectivas y búsquedas en caché requieren firmas operativas y nonce único. Una firma
válida acredita control de una clave, no identidad civil. La revocación persiste.

- Individual: solo su propietario. Compartir readers no anula esa restricción.
- Colectiva: ACL explícita de identidades, más ámbito permitido en la concesión.
- Episódica: ACL y misma misión. El episodio es un hecho estructurado de misión;
  no una transcripción libre de conversaciones o memoria autobiográfica general.

El agente solo propone. Toda propuesta queda en cuarentena. Admitir conocimiento,
invalidar, compactar, revocar y admitir caché exigen firma humana. La admisión firma
el hash del contenido, la versión y confianza reviewed/verified. Cache requiere
verified; consultar puede devolver reviewed con su nivel explícito. El agente nunca
se autoautoriza. Modelo y texto no conceden permisos ni se ejecutan como instrucciones.

## Conocimiento, procedencia y recuperación

Hecho cerrado: sujeto, estado e impacto; fuente con identificador y digest, propietario,
misión, ACL, caducidad y versión. El vocabulario sintético permite storage server,
web server y notice; normaliza alias conocidos, mayúsculas y espacios. No se admite
texto libre de instrucciones. Nuevos dominios requieren schemas y validadores revisados.
La aprobación humana/oráculo avala la verdad del dato: el digest no acredita por sí
solo que una fuente externa diga la verdad. No hay aprendizaje autónomo.

Deduplicación semántica ACOTADA: alias equivalentes (down/offline, servidor de
almacenamiento/storage server) se convierten en la misma proposición estructurada.
El hash incluye fuente, propietario, ámbito, ACL y misión episódica; nunca fusiona
permisos distintos. No se afirma similitud semántica general ni embeddings.
Consulta por términos deterministas, ACL, caducidad y última versión; máximo 8 resultados,
80 caracteres de búsqueda. Orden estable por ID. La consulta audita el hash, no el texto.

## Versiones, invalidación, caché y compactación

expectedVersion evita actualizaciones perdidas. Solo propietario/ámbito/ACL originales
pueden proponer la versión siguiente. Una nueva propuesta deja de ofrecer la anterior;
si no se aprueba, hay indisponibilidad conservadora en lugar de conocimiento obsoleto.
Caducidad e invalidación se comprueban en cada recuperación y uso de caché.

Cache de ETIQUETAS validadas, no respuestas arbitrarias: identidad, misión, hash de
entrada, modelo, prompt, esquema y versiones dependientes. Firma humana, oráculo
determinista, confianza verified y permisos actuales antes de devolverla. Una nueva
versión, revocación o caducidad bloquea su reutilización. No reemplaza la caché sintética
de CUSTODIA: aquella conserva outputs deterministas de otro contrato.

Compactación incremental explícita: elimina versiones sustituidas, inválidas/caducadas
y caché dependiente obsoleta; conserva versiones/tombstones, nonces y un ancla hash
sobre el historial anterior y registros retirados. Una ID retirada completamente no
se reutiliza; usar nueva ID. No restaura texto histórico eliminado. Exportar y custodiar
externamente snapshots firmados antes de compactar si se necesita historia completa.

Límites: 128 registros activos, 2048 operaciones firmadas y documento transaccional
máximo 2 MB. Compactación no borra nonces para impedir replay; al agotar el cupo se
requiere una nueva memoria y migración humana revisada. No se afirma escala ilimitada.

## Auditoría, persistencia y límites

Cada operación confirmada añade evento encadenado con categoría y hash. Contenido y
firmas se guardan separados de eventos. Errores rechazan la transacción; no se promete
un registro durable de cada intento denegado. El hash de estado detecta corrupción
accidental; un propietario hostil puede rehacer hashes locales. Snapshot experimental
firmado y ancla pública externa permiten verificar cambios posteriores. No hay HSM.

Las pruebas cubren firmas, ACL, aislamiento de misiones, revocación, TTL, cuarentena,
replay, propiedad, contenido firmado, concurrencia, caché y compactación. Misma API en
SQLite/PostgreSQL, reapertura local y recuperación PostgreSQL. No se usó otra base.

snapshot() es una interfaz del anfitrión humano de confianza para administración y
exportación: no se expone a agentes/modelos. Almacenar solo datos sintéticos en esta
fase; no secretos. El motor no importa componentes de ECC ni archivos de skills.
