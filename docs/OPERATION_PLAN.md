# CHX-007 — Plan operativo autorizado

Base main 69088eca902e9f0c240d1f66a662a4d68097714b, PR #6 fusionada.
Auditoría y evidencia firmada válidas; 92/92 pruebas base y UI reproducida por separado.
ECC TDD, nueve skills propias y CHX-POL-001 bajo demanda, sin subagentes redundantes.

1. Renovación explícita del mismo certificado/clave/rol/presupuesto; conservar historia
   por época sin extender concesiones ya emitidas. TDD y pruebas de no ampliación.
2. Cola DocumentStore transaccional: propuestas, grants humanos por misión, presupuesto
   por intento y global; identidades operativas sin autoautorización. SQLite y PG local.
3. Claims multiproceso, heartbeats, lease temporal, fencing monótono, publicación única,
   recuperación al vencer lease y rechazo del trabajador obsoleto. Ejecución de cálculo
   al menos una vez; no prometer exactamente una lectura física tras un fallo.
4. Ejecutor Node independiente de Codex. Sin shell de tareas, modelos o red. Dos tareas
   cerradas: clasificación sintética y hashes de CONSTITUTION.md/package.json reales,
   archivos permitidos de solo lectura. Rechazar enlaces, cambios de entrada o exceso.
5. Suspensión/parada persistentes, marcadores de emergencia independientes de SQL,
   reanudación humana explícita, ventana <=30 min y salida por inactividad. No servicio.
6. Consola existente: abrir ventana, proponer/autorizar, arrancar trabajador bajo demanda,
   cancelar, parar y renovar. Reutilizar autenticación/CSRF/roles sin permisos nuevos.
7. OPERACION-0001: tres ciclos, dos procesos contendientes, interrupción real y fencing,
   lectura real sin modificar objetivos, cancelación, grants vencidos, reapertura y firmas.
   Inicio de ventana solo al ejecutar la demo; finalizar antes de 30 min y detener todo.
8. Suite completa y UI/seguridad, evidencia firmada, manual y diseño 24/7 NO activado,
   checkpoint compacto, única PR draft sin fusionar. Objetivo 0 tokens, sin inferencia.
