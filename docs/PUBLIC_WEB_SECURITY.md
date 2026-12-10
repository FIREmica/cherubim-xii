# Frontera de seguridad del portal público

## Alcance
Este despliegue publica únicamente una página estática informativa desde `public/`. No sirve la consola local ni importa módulos del motor.

## Exclusiones deliberadas
- No exponer `src/console/server.ts`, `ConsoleService`, SQLite, `var/`, sesiones ni endpoints `/api/*`.
- No configurar secretos, claves, bases de datos o proveedores de modelos en Vercel.
- No habilitar inferencia, ejecución de misiones, cambios de permisos ni acceso a memoria.
- No presentar datos sintéticos como actividad real o estado en tiempo real.

## Motivo
La consola CHX-006 enlaza exclusivamente a `127.0.0.1`, aplica controles de Host/Origin, CSRF y cookies no Secure porque opera solo en loopback. Su arquitectura documenta que no debe publicarse detrás de un proxy ni habilitar LAN sin una revisión adicional. El portal estático mantiene esa frontera.

## Verificación
El build conserva `npm run build` (TypeScript) y Vercel sirve `public/` como salida estática. La publicación del portal no altera el motor ni el checkpoint de continuidad.
