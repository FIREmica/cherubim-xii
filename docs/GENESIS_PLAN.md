# Plan técnico CHX-001 (previo al código)

Base confirmada: 25428bcc9208a9d39a3c1984421a86f808d9e46b. Rama
feat/chx-001-genesis. Autoridad GitHub FIREmica; remoto privado; 10/10 pruebas base.
La orden humana de este chat autoriza ejecución sintética local y una PR en borrador.

1. CHX-001-PRE: inventariar fuentes disponibles sin instalar ni activar componentes.
   Seleccionar guías de TDD/seguridad y Skill Creator; proponer ocho skills sin registro global.
2. RED: pruebas de aceptación de un coordinador aún inexistente; registrar fallo y commit.
3. GREEN: añadir tipos, autoridad Ed25519 local, concesiones por misión y plan, revocación,
   cancelación firmada y persistente, SQLite transaccional con Node nativo y auditoría encadenada.
4. Mantener contratos fundacionales intactos. Añadir doce adaptadores puros deterministas
   con un problema fijo sintético (priorizar y deduplicar solicitudes ficticias). Cada
   tarea usa una competencia de su contrato y resultados verificables de sus dependencias.
5. Cada paso guarda resultado, mensajes y auditoría en una única transacción. Claves
   únicas y serialización evitan doble resultado confirmado. Sin efectos externos;
   después de caída antes de commit puede recalcularse el adaptador puro.
6. Autoridad: clave pública fijada por el supervisor fuera de la DB. Firmar concesión
   limitada por misión, hash del plan, expiración y máximo de pasos. La clave privada
   no llega a los adaptadores ni se versiona. Confianza limitada al usuario local/OS.
7. Cancelación/revocación se comprueban dentro de cada transacción; se cede el control
   entre pasos. La operación sintética en curso es breve y atómica; ninguna tarea posterior
   puede confirmarse después de una cancelación ya confirmada.
8. Probar recuperación en otro proceso, rollback por terminación abrupta, concurrencia,
   firmas falsas, permisos ajenos, caducidad, límites, alteración de auditoría y replay.
9. Ejecutar GENESIS-0001 con autorización firmada local basada en esta orden, exportar
   evidencia sintética pública sin clave privada. Reproducir resultados y verificar hashes.
10. Documentar arquitectura, interacciones, pruebas, limitaciones y checkpoint. Publicar
    solo la rama y una única PR draft; verificar que main conserva el SHA base.

No proveedores IA, red del motor, schedulers, servicios, gasto, bases externas ni CHX-002.
PostgreSQL queda como diseño de transacciones y esquema portable, sin conexión real.
