# Propuesta de skills CHERUBIM XII

Diseño inicial realizado con Skill Creator. CHX-002 autorizó y materializó estas ocho
skills más cherubim-token-economy en `.agents/skills/`. Formato y criterios de activación
validados; no se instala nada global ni se afirma autodetección probada en otra sesión.
No son agentes del producto; el runtime no las importa. No crean hooks, servicios o
permisos y ninguna skill sustituye una orden humana.

| Skill | Responsabilidad | Activación | Límites |
|---|---|---|---|
| cherubim-director | Recuperar orden, alcance, criterios y dependencias; mantener plan y decisiones | Al iniciar o reanudar una orden CHX autorizada | No iniciar fases nuevas, delegar automáticamente, firmar permisos por cuenta de agentes ni activar autonomía |
| cherubim-constitution | Comparar cambios con las doce leyes y contratos canónicos | Al modificar gobernanza, identidades, políticas o estados | No editar leyes sin revisión/versionado humano; no añadir un decimotercer agente |
| cherubim-mission-engine | Diseñar y validar estados, DAG, comunicación, concesiones e idempotencia | Al modificar flujo de misión o contrato de tarea | Cada efecto debe estar autorizado; no ampliar competencias ni conectar modelos |
| cherubim-security | Revisar fronteras de confianza, firmas, revocación, secretos y persistencia | Al cambiar autenticación, almacenamiento, interfaces o efectos | Denegar por defecto; no probar infraestructura ajena ni alterar permisos globales |
| cherubim-verification | Convertir aceptación en pruebas; conservar RED/GREEN y evidencias reproducibles | En desarrollo y antes de una entrega | No inventar cobertura, resultados, IA ni éxito remoto; no ocultar fallos |
| cherubim-memory | Validar y organizar conocimiento del proyecto con procedencia y estado | Al incorporar evidencia o consultar decisiones validadas | No mezclar proyectos, secretos, memoria global ni aprendizaje automático; no tratar inferencias como hechos |
| cherubim-continuity | Mantener checkpoint, SHA, órdenes pendientes y procedimiento de recuperación | Al reanudar, interrumpir o cerrar trabajo autorizado | No crear schedulers ni ejecutar automáticamente la siguiente orden; no confundir checkpoint con ejecución real |
| cherubim-evolution | Evaluar resultados y proponer mejoras con pruebas y riesgo explícito | Después de una misión o evaluación solicitada | Propuestas revisables; no autoeditar permisos, constitución, código desplegado ni presupuesto |

ECC aporta guías generales de TDD/seguridad; estas propuestas conservarían solamente
las invariantes específicas de CHERUBIM. Codex aporta edición, terminal y coordinación;
no se duplicaría su orquestación con ECC o Superpowers. El núcleo no depende de la
presencia, proveedor o formato de ninguna de estas skills.
