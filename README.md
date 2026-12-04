# CHERUBIM XII

Versión **0.1.0-alpha**. Motor de organizaciones artificiales en fase de fundación
CHX-000. Proyecto independiente de Victoriosas Autopilot y de proyectos anteriores.
Propiedad intelectual reservada. Sin licencia de distribución ni publicación npm.

Hay exactamente doce identidades canónicas y un núcleo de infraestructura. Los agentes
son **contratos verificables**, sin modelos de IA, autonomía ni operaciones externas.

## Requisitos y uso

Windows 11, Node.js 24.15.0 o superior de la rama 24, npm y PowerShell.

```powershell
npm ci --ignore-scripts
npm run verify
npm run diagnostico
npm run agentes
```

La instalación no requiere base de datos, servicios ni credenciales. `verify` compila
TypeScript estricto y ejecuta las pruebas mediante el runner de Node.js. Los comandos
terminan después de responder; no inician procesos residentes.

El diagnóstico escribe un evento en `var/events.jsonl`, excluido de Git. La CLI
crea un núcleo efímero por invocación y no permite despachar misiones.

## Estructura

```text
src/contracts/types.ts    Contratos de agentes, misiones, mensajes, IA y persistencia
src/core/registry.ts      Doce identidades canónicas inmutables
src/core/kernel.ts        Políticas, estados, misiones y suspensión local
src/adapters/audit.ts     Eventos JSONL locales
src/cli.ts               Diagnóstico y listado en español
tests/                   Pruebas de fundación
docs/                    Arquitectura, seguridad, contratos y decisiones
DEVELOPMENT_CHECKPOINT.json Estado real y evidencias
```

Leer [CONSTITUTION.md](CONSTITUTION.md), [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md)
y [ROADMAP.md](ROADMAP.md) antes de ampliar el sistema. CHX-001 requiere nueva autorización.
