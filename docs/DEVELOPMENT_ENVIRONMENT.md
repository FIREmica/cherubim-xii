# CHX-001-PRE — Entorno inteligente de desarrollo

Inspección local 2026-12-04. Se distingue descubrimiento, carga de instrucciones y
ejecución: una herramienta anunciada no demuestra que su servicio esté conectado.

## Capacidades verificadas

| Componente | Evidencia | Alcance real |
|---|---|---|
| Codex CLI | `codex --version`: 0.167.0 | CLI instalada; no inferir versión de la app |
| ECC | config `[plugins."ecc@ecc"] enabled=true`; manifiesto local 2.2.3 | Instalado, habilitado y skills anunciadas en esta sesión |
| ECC TDD / seguridad | SKILL.md leídos del caché instalado | Operativo como instrucciones de desarrollo; no prueba todos los componentes |
| ECC fuente | metadata revision 3def2b612f82dc2ce6eabdda8a755a7a861e8853 | Caché existente de https://github.com/affaan-m/ECC |
| Skill Creator | catálogo y `.codex/skills/.system/skill-creator/SKILL.md` leído | Disponible; propuestas locales, sin instalar skills globales |
| GitHub | `gh api user`: FIREmica; remoto privado y SHA comprobados | Conexión CLI probada para este repositorio |
| Node / TypeScript / npm | 24.15.0 / 7.0.2 / 11.12.1, pruebas base 10/10 | Compilador estricto y runner Node funcionales |
| Persistencia nativa | import node:sqlite y consulta SQLite 3.51.3 en memoria | Disponible sin npm ni servicio; solo pruebas de GÉNESIS validan recuperación |
| Herramientas nativas | exec, apply_patch, coordinación de agentes, navegador y herramientas MCP anunciadas | Disponibilidad; no se invocaron agentes adicionales |
| Superpowers | no figura en catálogo ni plugins/cache o skills inspeccionados | No detectado; no afirmar ausencia fuera de las rutas examinadas |

## Inventario y permisos

El catálogo de herramientas se resume en `docs/evidence/development-tools.json`.
Incluye GitHub, archivos/documentos, navegador, Vercel, Supabase, tiendas, redes y otros
servicios. Ninguno se usa como dependencia del motor. Las conexiones distintas de
GitHub no se probaron: no aportan capacidad necesaria a una misión sintética local.
Los agentes ECC explorer, reviewer y docs-researcher existen como archivos TOML en
`.codex/agents`; no se iniciaron ni se comprobó su registro efectivo en esta sesión.
Los doce CHX son identidades del producto, independientes de estos agentes de desarrollo.

El entorno de ejecución declara filesystem sin sandbox y aprobación never. Es una
capacidad del host existente, no autorización para otras acciones. No se ampliaron
permisos, credenciales, configuración global ni acceso a proyectos ajenos.

El manifiesto ECC declara un MCP chrome-devtools por `npx -y chrome-devtools-mcp@1.10.1`
y un hook SessionStart. Se leyó `hooks/codex-hooks.json` y sus entradas de bootstrap;
config contiene hashes de confianza para ese hook. Esto demuestra configuración,
no ejecución correcta en todos los arranques ni revisión completa de todo su código.
El bootstrap puede cargar contexto y detectar gestor de paquetes. No se invocaron manualmente instaladores, scripts ni hooks ECC durante esta orden;
no se comprobó su ejecución automática ni se activó nada adicional.
No copiar perfiles yolo ni configuraciones completas del plugin al proyecto.

## Selección mínima sin duplicidades

| Necesidad | Capacidad elegida | Evitar duplicar |
|---|---|---|
| Arquitectura / multiagente | plan versionado, contratos y revisión del coordinador | Sin segundo orquestador ECC/Superpowers en el producto |
| TDD | ecc:tdd-workflow + node:test | Un solo runner; sin Jest/Vitest/Playwright para CLI |
| TypeScript / Node | compilador local estricto y API nativa | Sin framework de agentes ni SDK |
| Revisión / seguridad | diff manual + ecc:security-review + pruebas adversarias | No escáner externo, instalación ni delegación automática |
| Persistencia / recuperación | transacciones SQLite y pruebas entre procesos | Sin MCP de bases de otros proyectos |
| Documentación / continuidad | checkpoint, evidencia y Git | Sin memoria global, hooks de aprendizaje ni schedulers |
| Diseño de skills | Skill Creator | Proponer, sin instalar ocho paquetes nuevos |

No hace falta instalar ECC: ya está instalado y sus instrucciones seleccionadas se
pueden leer. El repositorio oficial confirma soporte Codex; no se ejecuta instalación
porque sería redundante y está fuera del alcance. Las instrucciones para comenzar
son leer GENESIS_PLAN.md, usar la rama autorizada y ejecutar npm ci --ignore-scripts,
npm run verify y los comandos de reproducción documentados en GENESIS_REPORT.md.
