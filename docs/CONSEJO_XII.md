# Consejo XII — operación y límites

Consejo XII añade gobernanza determinista al motor existente. No es un agente ni
otro orquestador. Opera solo al invocarlo: no hay observación periódica, scheduler,
modelo conectado, consciencia, voluntad humana ni autoridad superior al supervisor.

## Inicio y observación

1. `npm ci --ignore-scripts`, `npm run build` y `npm run console`.
2. Abrir la dirección loopback informada, configurar/desbloquear una frase propia y
   entrar como supervisor. El observador no puede abrir ciclos ni autorizar.
3. Entrar en **CONSEJO XII**, abrir Consejo y ventana local (hasta 30 minutos).
4. Elegir **Real · código local autorizado**, un identificador `ALBEDRIO-...` y
   **Observar y evaluar**. No se escribe manualmente una propuesta ni un objetivo.
5. Revisar doce decisiones, evidencia, puntuación explicada, opiniones, minorías,
   conflicto de interés, veto y recomendación. Se admite un ciclo sin propuestas.

Fuente real de esta versión: `analyze-source` sobre `src/operation/runtime.ts`,
con hash del archivo y procedencia. Constitución y package.json están dentro del
conjunto cerrado de fuentes; la política ancla la Constitución. No se aceptan rutas
arbitrarias ni documentos externos. El hallazgo real utilizado es diagnóstico de
stderr reducido a una bandera; es una necesidad heredada, no un descubrimiento
original ni una reparación. Escenarios **controlados** están rotulados y no pueden
recibir autorización de ejecución, aunque una puntuación o mayoría sea favorable.

## Autorización y ejecución

La recomendación no contiene permisos ejecutivos. **Autorizar iniciativa** emite
una concesión humana ligada a ciclo, propuesta, observación, plan, vencimiento y
cola. Se reutiliza OperationQueue. **Iniciar trabajador independiente** arranca el
proceso Node existente; valida la concesión del Consejo, veto y fuentes tanto antes
de trabajar como antes de confirmar. No puede quitarse la referencia del Consejo
de una misión del espacio `CHX008-ALBEDRIO-...`.

El trabajo permitido es diagnóstico/informe local: tres tareas, herramientas
existentes y un intento. El límite de 30 segundos se aplica desde el proceso padre.
No se instala ni aplica el parche que pueda sugerir la herramienta histórica de
ingeniería. Una autorización interrumpida antes de despachar puede recuperarse con
la misma concesión; no se transfiere a otra cola ni revive trabajos cancelados.

## Cancelación, parada y recuperación

**Cancelar iniciativa** cancela en la cola y el registro del Consejo. **Parada de
emergencia** utiliza los marcadores y parada del motor previo. La recuperación
humana de consola no emite una concesión nueva; reanudar la cola es otro paso humano.
Un resultado con fence o lease obsoleto se rechaza. La recuperación de cálculo puede
repetir lecturas; la garantía es no confirmar dos resultados, no una única lectura
física. La demostración de reintento usa una cola sintética con `testMode`, separada
de las iniciativas reales de un solo intento.

## Memoria

Después de un resultado completo, **Verificar y proponer aprendizaje** verifica el
resultado de la cola y el hash del informe. Reutiliza Memory: un registro colectivo
de SABIO y uno individual del proponente, ambos inicialmente en cuarentena.
**Admitir aprendizaje revisado** exige otra decisión humana y firma. Se conserva el
vocabulario anterior (`notice`), con fuente vinculada a resultado e informe; no se
presenta esa notificación como comprensión semántica general. La experiencia
individual se consulta con una concesión y ACL del agente; la colectiva revisada
contribuye a evitar propuestas repetidas. No modifica identidades, reglas, permisos,
presupuestos, código ni propósitos. Invalidez/caducidad siguen las reglas de Memory.

## Persistencia y evidencia

DocumentStore conserva política y propósitos versionados, ciclos, concesiones,
cancelaciones y referencias de aprendizaje. Las firmas raíz protegen el estado y
las firmas humanas protegen las concesiones. Las identidades son atribuciones del
evaluador determinista, no doce modelos ni doce autoridades remotas. Eventos guardan
categorías y hashes, no objetivos privados o respuestas. La resistencia a un dueño
hostil que controla llaves y equipo no está demostrada.

Máximos: ocho ciclos por registro, cuatro observaciones, tres propuestas por ciclo,
una ronda, dos solicitudes de aclaración y cero reintentos de deliberación. Las
aclaraciones piden evidencia suficiente; no generan conversaciones autónomas. Un
nuevo ciclo con fuentes permitidas puede aportar esa evidencia. No hay renovación
automática de la política. No reiniciar presupuesto ni borrar registros para eludir
límites. La interfaz ES/EN conserva los datos firmados originales en sus detalles.

## Reproducción y comprobaciones

### Iniciativa repetida entre ciclos

El identificador `INI-…` deriva del efecto/objetivo tipado y SHA-256 de la fuente,
no del ciclo. Puede reaparecer al alternar Consejo/referencia convencional o después
de cinco minutos de vigencia. Con la misma estrategia y un ciclo vigente, el efecto
ya registrado se deduplica. Una aparición histórica repetida no es una ejecución.

Cada concesión humana vincula ciclo, iniciativa, observación, cola, plan y caducidad;
la misión deriva además del ciclo y tiene identificador distinto. No se hereda una
autorización entre ciclos. Repetir autorización del mismo ciclo reutiliza su job;
otro ciclo exige una nueva decisión humana explícita. Prueba específica:
`tests/council-cycle-isolation.test.ts`, incluidos link reciclado, grant alterado,
caducidad y propuesta en cola que no puede autorizarse/reclamarse. Dos decisiones
humanas válidas pueden autorizar dos diagnósticos: no se prohíbe esa revisión legítima.

- `npm run council:verify`: verifica ALBEDRIO-0001 sin repetirlo ni llamar modelos.
- `powershell.exe -NoProfile -File scripts/verify-local.ps1 -CouncilCoverage`:
  PostgreSQL propio aislado, suite integral y cobertura focalizada; se detiene al salir.
- `npm run test:ui`: Chrome, consola local de pruebas y cierre automático.
- `npm run council:demo`: una sola demostración, en una copia limpia con Chrome y
  puertos 3187, 11434 y 11435 libres. Crea `var/albedrio-0001/run.lock`; si existe,
  recuperar/verificar evidencia, no borrar ni repetir. Los puertos de modelos son
  canarios de prueba que rechazan y cuentan solicitudes, nunca servidores de IA.

La inferencia permanece bloqueada en consola, trabajador, motor y demostraciones
anteriores. Presupuesto adicional CHX-009: cero. CHX-008: 1.077 tokens conocidos,
consumo fallido y saldo efectivo indeterminados. No fusionar esta fase ni iniciar
CHX-010 sin nueva orden.
