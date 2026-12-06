# CHERUBIM XII

Versión **0.1.0-alpha**. Motor de organizaciones artificiales con fundación CHX-000
y GÉNESIS CHX-001 sintética supervisada. Independiente de Victoriosas Autopilot.
Propiedad intelectual reservada. Sin licencia de distribución ni publicación npm.

Hay exactamente doce identidades canónicas y un núcleo de infraestructura. Los agentes
conservan sus **contratos verificables** y tienen doce adaptadores sintéticos
deterministas para GENESIS-0001, sin modelos de IA, autonomía permanente ni operaciones externas.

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
y [ROADMAP.md](ROADMAP.md) antes de ampliar el sistema.

## GÉNESIS supervisada

El nuevo coordinador usa concesiones Ed25519 por misión, cancelación/revocación,
dependencias, comunicación interna y transacciones SQLite locales. CHX-000 conserva
su CLI de diagnóstico efímero; no habilita el ejecutor GÉNESIS.

- [Informe y reproducción](docs/GENESIS_REPORT.md).
- [Arquitectura y límites](docs/GENESIS_ARCHITECTURE.md).
- [Pruebas](docs/TEST_EVIDENCE.md).
- [Diagnóstico del entorno](docs/DEVELOPMENT_ENVIRONMENT.md).
- [Propuestas de skills](docs/PROJECT_SKILLS_PROPOSAL.md), sin instalación.

CHX-002 necesita nueva autorización. La rama se entrega mediante PR draft, sin modificar main.
