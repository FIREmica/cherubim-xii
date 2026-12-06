# Plan CHX-002 y CHX-POL-001

Base auditada: 28fe28f655347b0ca5376ddb62e64c4c515e249b, 27 pruebas reproducidas.
Revisión independiente confirmó tres defectos; pruebas RED y correcciones GREEN en
PR #1 llevan el candidato a 212e8f722abb141503f4bf6b0db64c9c16b69862 (29 pruebas).
feat/chx-002-custodia parte de ese candidato; PR propia dependiente, sin merge ni main.

1. Materializar nueve skills locales y política compacta, sin hooks o instalación global.
2. Extraer puerto transaccional asíncrono para estado versionado. SQLite y PostgreSQL
   implementan el mismo contrato; el coordinador CUSTODIA será independiente de SQL.
   GÉNESIS conserva compatibilidad histórica, se reutilizan registro, criptografía y
   adaptadores deterministas; no se vuelve a ejecutar su misión entregada.
3. Estado v2 serializable: concesiones, nonces, tareas, eventos, certificados, presupuestos
   y caché. Transacción de documento serializa cambios y resultado; límite explícito
   de tamaño. No se busca rendimiento de gran escala en esta fase.
4. Custodia: raíz de confianza externa, claves humanas cifradas, certificados rotables y
   revocables, concesiones ligadas a misión/plan/época, agentes sin firmantes.
5. Auditoría encadenada y checkpoints firmados verificables por programa independiente;
   restauración a almacenamiento vacío exige ancla externa y mínimo de revisión.
6. Economía implementable sin modelos: selección determinista (misión mínima o prueba
   de doce), unidades de trabajo globales/misión/agente, contexto mínimo, caché por
   versión/dependencias, deduplicación y cero reintentos automáticos. Medir bytes de
   contexto contra referencia reproducible; no convertir bytes a tokens inventados.
7. PostgreSQL 18 temporal aislado bajo var, puerto loopback 55492, credencial nueva.
   Sin servicios Windows ni bases existentes. Detenerlo al terminar pruebas.
8. TDD focalizado; suite completa al cerrar. Conformidad real entre almacenes, rollback,
   concurrencia, migraciones y restauración; CUSTODIA-0001 con ocho escenarios sintéticos.
9. Propuesta CI local reproducible sin facturación: no activar GitHub Actions alojado
   en repositorio privado sin presupuesto. Documentar plantilla manual no desplegable.
10. Entregar docs, checkpoint y PR única draft sobre rama GÉNESIS. Verificar privacidad,
    SHA y main; no IA real, despliegues, gastos, permisos nuevos ni CHX-003.
