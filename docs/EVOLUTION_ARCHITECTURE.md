# Autodesarrollo supervisado — CHX-005

El ciclo es infraestructura determinista, independiente de Codex/ECC. No representa
una IA que se reprograma sola. Dos identidades existentes intervienen mediante
adaptadores de firma: CHX-12 propone y CHX-10 evalúa; no hubo inferencia IA.

## Flujo y fronteras

Mandato humano firmado → propuesta priorizada → aprobación humana del experimento →
reserva persistente → ejecución aislada → evaluación firmada → recomendación/rechazo →
aprendizaje validado. Incorporación requiere otra aprobación humana ligada al hash;
no existe método que aplique automáticamente el parche al motor principal.

Evolution reutiliza DocumentStore (SQLite/PostgreSQL), firmas/canonicalización,
KeyVault y Memory. Los coordinadores anteriores tienen contratos cerrados por fase;
no se debilitan para aceptar mejoras arbitrarias. El nuevo coordinador aplica los
mismos controles de firma, nonce, alcance, reserva, estados e integridad al dominio
específico de evolución. No duplica proveedores, almacenamiento o memoria general.

Mandato: base SHA, claves operativas distintas de la autoridad y entre sí, identidades
canónicas, lista cerrada de rutas, caducidad, intentos y tokens. Máximo implementado:
4 experimentos y 3000 tokens; demo limita a 2 y 0. No reiniciar ledger. Prioridad =
impacto*(6-riesgo)/esfuerzo, valores 1..5. Es una regla explícita, no evaluación semántica.

Estados: proposed → approved → running → recommended/rejected. start reserva de forma
atómica el intento y presupuesto restante. Un recibo firmado concilia consumo; al
recuperar un intento incierto se rechaza y retiene reserva. No reintentos automáticos.
Suspender/rechazar/recuperar son controles humanos; recuperación restrictiva se permite
incluso tras caducidad. La suspensión local prevalece si falla escribir auditoría.
No garantiza persistencia de una suspensión cuando el almacenamiento está roto.

El evaluador no puede proponer, ampliar permisos o aprobar incorporación. Solo se
recomienda si mejora exactitud con mismo total, sin nuevas regresiones ni más errores,
suite aprobada, restauración y worktree limpio. La latencia es descriptiva, no criterio
que compense una regresión. Cambiar constitución, identidades o permisos está fuera
de la lista autorizada de experimentos.

## Ejecución y restauración

El runner de demostración usa rutas y comandos fijos; no ejecuta texto de modelos ni
comandos de propuestas. Comprueba repositorio común y worktree limpio antes de operar.
Prueba el parche calculado, conserva la diferencia observada, ejecuta benchmark y suite,
y restaura exclusivamente src/memory/engine.ts y el fixture declarado mediante Git.
No hace reset --hard, ni borra worktrees o cambios ajenos. El worktree propio permanece
registrado y limpio; node_modules y evidencias temporales locales están excluidos.

verify-local.ps1 permite opcionalmente el worktree CHX-005 exacto y comprueba que
comparte .git con este proyecto antes de iniciar el PostgreSQL dedicado existente.
No acepta otras rutas/proyectos. El clúster se detiene al terminar.

Aislamiento Git no es sandbox del sistema operativo. Solo código determinista revisado.
Las firmas del evaluador acreditan una declaración bajo su clave, no atestación de
hardware. Un propietario hostil o evaluador coludido quedan fuera de la garantía.
No hay preempción atómica de un proceso de prueba ya iniciado; una cancelación impide
aceptarlo/recomendarlo y la restauración se ejecuta al devolver el control al runner.

## Aprendizaje y verificación

La conclusión estructurada vive en el ledger episódico de evolución, firmada por la
autoridad y ligada al hash exacto de la evaluación. Referencia un hecho de contexto
verificado en Memory: firma de admisión, contenido, versión, confianza, fuente y TTL.
El hecho mantiene el dominio de memoria existente; la conclusión de mejora NO se
presenta como un nuevo estado ficticio del servidor. No se amplía Fact para introducir
instrucciones o código. learn verifica la memoria real y su autoridad, no una referencia
aportada libremente por el proponente. El contexto puede caducar; la conclusión conserva
su valor histórico y no concede permisos ni se reutiliza como autorización.

Los eventos registran categorías y hashes, sin secretos, objetivos privados o texto
libre. El snapshot firmado y el verificador independiente comprueban firmas, oráculo,
contadores, regresiones, referencias y hashes de artefactos sin abrir SQL o modelos.
Ancla pública requiere custodia humana externa; hashes locales no frenan a un host hostil.
