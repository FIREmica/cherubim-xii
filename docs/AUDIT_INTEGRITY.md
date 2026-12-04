# Integridad y continuidad

Cada mutación del ledger añade evento con secuencia, hash anterior y hash de proyección
de estado. La última proyección se compara con certificados, presupuestos, concesiones,
misiones y caché. Firmas de certificados/concesiones y resultados deterministas se
verifican; resultados duplicados o que no corresponden a tareas no se admiten.
Las denegaciones se registran sin entradas secretas. Esto detecta corrupción parcial,
no impide que un propietario con control total reescriba todo un ledger sin ancla.

El checkpoint exportable incluye todo el estado y revisión lógica, firmado por la
raíz. `src/custody/verify.ts` no importa el motor, drivers, vault o proveedores. La CLI
independiente requiere una clave pública confiable separada y mínimo de revisión:

```powershell
node dist/src/custody/verify-cli.js docs/evidence/CUSTODIA-0001.json docs/evidence/CUSTODIA_ROOT.public.pem 152
```

Huella raíz de esta demostración:
8a614c41778b543fc9b4621d7b33efe386f5d2ab8453c5728e16f53541dd37c9.
La clave pública/versionado Git y el mínimo 152 deben fijarse en el canal confiable
del operador. No confiar en una raíz o mínimo suministrados únicamente por el propio
archivo que se intenta verificar. Un checkpoint antiguo con firma válida se rechaza
si está por debajo del mínimo externo. No existe un servicio de anclaje remoto activo.

La restauración solo escribe un documento inexistente, después de validar firma,
ledger, ancla y revisión mínima. Conserva nonces, revocaciones, presupuestos y resultados;
añade evento de restauración. No restaura claves privadas ni elimina datos existentes.
Se probó restauración SQLite y PostgreSQL con mismo digest consolidado. Esto no prueba
recuperación distribuida, reloj confiable ni antirollback sin custodia externa del mínimo.
