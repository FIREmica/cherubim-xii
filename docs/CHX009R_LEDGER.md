# Ledger de inferencia y reconciliación — CHX-009-R

El proveedor real sigue bloqueado incondicionalmente por `inference-hold.ts`.
Este mecanismo prepara contabilidad futura; no concede presupuesto. CHX-008 conserva
1.077 tokens conocidos, intentos fallidos indeterminados y saldo efectivo desconocido.
CHX-009-R autoriza **cero** llamadas reales. Contadores de mocks no son consumo real.

## Transacción y estados

`Conscience` registra reserva antes de contactar al generador, fuera de la transacción
SQL. El intento también se confirma antes de `generate`. SQLite usa WAL/FULL y
exclusión por archivo; PostgreSQL, bloqueo transaccional por documento. La reserva
incluye máximos de entrada y salida y cuenta para los límites global/misión/agente.
Identificador repetido en vuelo o con contenido distinto se deniega; un resultado
terminal puede consultarse idempotentemente sin repetir la llamada.

El journal encadena SHA-256, secuencia, hash de solicitud, reserva, tipo, uso conocido,
motivo tipado y hash de evidencia. No guarda prompts, objetivos privados ni respuestas
en eventos. El recibo operacional conserva el resultado tipado ya previsto por CHX-003.

| Evento | Efecto contable |
| --- | --- |
| reservation | Retiene el máximo antes de cualquier generación |
| attempt | Indica que el contacto podría haber ocurrido; una caída exige prudencia |
| receipt | Registra uso informado, incluso si la salida se rechaza |
| error / timeout | Después de intento mantiene consumo desconocido y suspensión |
| interruption | Recuperación humana conserva reserva y suspende |
| reconciliation | Sustituye incertidumbre por evidencia firmada; nunca reautoriza |

Sin intento durable puede probarse que el generador no inició: uso cero y misión
cancelada. Con intento durable, incluso si la caída precedió inmediatamente al
contacto, se retiene todo el cupo. No se deduce consumo cero de la ausencia de recibo.
La tokenización no generativa también tiene cancelación acotada; si el adaptador
ignora AbortSignal el motor deja de esperarlo, sin poder garantizar que dicho
adaptador detenga su propia actividad. Aquí todos los adaptadores son simulados.

## Reconciliación supervisada

1. Mantener bloqueados proveedor y operaciones sensibles; conservar SQL y referencias.
2. Obtener recibo verificable del proveedor o prueba suficiente de no inicio. Guardar
   esa evidencia bajo custodia humana; en el journal solo su SHA-256.
3. El supervisor firma `usage-evidence`: llamada, hash de solicitud, modelo, tipo,
   contadores y hash del recibo. Firma después `reconcile` con esa evidencia,
   justificación SHA-256 y nonce único.
4. `Conscience.reconcile` verifica ambas firmas, identidad, correspondencia y transición.
   No acepta cero tras intento ni recibos positivos superiores a la reserva: ese
   caso queda bloqueado para revisión, sin ocultar consumo fuera del límite.
5. Exportar checkpoint firmado; verificar contra el mínimo externo custodiado. La
   conciliación no retira suspensión, no reactiva concesiones y no levanta el bloqueo
   histórico. No hay ruta de desbloqueo presupuestario en esta entrega.

El supervisor es responsable de la verdad del recibo que certifica; la firma prueba
autoría, no veracidad del proveedor. No se ha conciliado ningún consumo histórico.

## Integridad y referencia externa

`IntegrityStore` combina revisión/hash de documento con una referencia fuera de SQL.
Antes del COMMIT fsync de un registro preparado; después confirma el punto. Una
interrupción concilia únicamente SQL anterior o posterior exactos bajo el bloqueo;
nunca repite la mutación. Diferencias, referencias ausentes o revisiones antiguas
bloquean. Los snapshots contrastan también documentos anclados eliminados de SQL.
Las referencias no forman parte del respaldo restaurable. El log HTTP auxiliar
`console-security` no es prueba firmada ni ancla de autoridad.

Las referencias locales tienen checksum y requieren protección del SO. No son un
servicio externo inmutable. Los checkpoints firmados de evidencia y respaldo se
entregan junto con el procedimiento para custodiar una copia independiente. Un
checkpoint antiguo con su propia referencia antigua no demuestra actualidad.
Si un atacante controla raíz, SQL y referencias puede sustituirlos conjuntamente:
ver [custodia](ROOT_CUSTODY.md). Fsync/rename no prueba resistencia a cualquier
fallo eléctrico o de firmware; se demostraron fallos de proceso y fronteras SQL.

Los ledgers históricos sin journal detallado siguen verificándose offline. No se
autorizan llamadas nuevas ni se inventan eventos retrospectivos. Las instalaciones
sin referencias no se adoptan automáticamente: conservar copia, contrastar checkpoint
externo y efectuar una migración offline revisada con autorización específica.

## Verificador de lectura

```powershell
npm run build
node dist/src/resilience/verify-cli.js accounting docs/evidence/ACCOUNTING-0001.json docs/evidence/ACCOUNTING_ROOT.public.pem docs/evidence/ACCOUNTING_REFERENCE.json
node scripts/verify-chx009r-evidence.mjs
```

El verificador no importa motores, SQL, vault ni proveedores. Reconstruye eventos y
contabilidad, firmas humanas y correspondencia con el punto esperado. Exige archivos
y referencia explícitos; un resultado ausente devuelve error. Comparte serialización,
primitivas Ed25519/SHA-256 y autoridad raíz con el generador: independencia de flujo
y lectura, **no independencia absoluta de implementación o confianza**. Las claves
públicas del repositorio son fixtures de auditoría; confirmar su huella por otro canal
es responsabilidad del auditor cuando se use este patrón con datos operativos.

## CHX-016 — atribución de misión/agente (schema 2)

Los ledgers nuevos de Conscience usan schema 2. Cada evento encadena missionId y agentId tomados del recibo persistido de la llamada; el verificador compara ambos campos en cada transición y el verificador independiente exige schema 2. Un evento con atribución cruzada, ausente o alterada no es evidencia válida.

Los ledgers schema 1 se conservan únicamente para verificación histórica/offline. No se reconstruye atribución retrospectiva, no se migran automáticamente y no pueden autorizar misiones nuevas, inferencia, conciliación, informes ni exportación de evidencia de Conscience. Deben permanecer en cuarentena hasta disponer de un procedimiento de migración explícito, revisado y autorizado.

Los informes y la exportación de evidencia de Conscience sobre IntegrityStore usan la capacidad registrada de inspección no mutante. Requieren estado consistente y validan firma raíz, hash de estado y schema 2. La inspección local sigue declarada structural-only/unverified; una firma posterior no eleva por sí sola la confianza de la referencia. Las referencias preparadas, ausentes, alteradas, concurrentes o en cuarentena producen bloqueo/unknown. La recuperación requiere un control humano firmado separado.
