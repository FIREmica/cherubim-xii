# CHX-018 — Frontera operativa Vercel

## Alcance implementado

CHX-018 separa el portal público de la plataforma operativa. `public/index.html` sigue siendo informativo y `/admin/` contiene una interfaz mínima de acceso humano. Las funciones bajo `api/` no arrancan la consola local ni duplican su ledger: autentican una sesión firmada, exigen CSRF y consultan un gateway remoto opcional.

## Contrato de despliegue

- `CHX018_SESSION_SECRET`: secreto de al menos 32 bytes para firmar sesiones HttpOnly de 15 minutos.
- `CHX018_ADMIN_PASSWORD_HASH`: hash `scrypt$N$r$p$salt$hash`; nunca se entrega la contraseña al frontend.
- `CHX018_MOTOR_URL`: URL HTTPS de un gateway remoto compatible que exponga `GET /health`. Si falta o no responde, `/api/motor/snapshot` devuelve `503`; no se simula actividad.
- `CHX018_RATE_LIMIT_URL` y `CHX018_RATE_LIMIT_TOKEN`: servicio compartido HTTPS que realiza de forma atómica el incremento/ventana de intentos a partir del hash de identidad. Si no está configurado o no responde, el login devuelve `503` antes de ejecutar scrypt.

El gateway remoto todavía no forma parte de este repositorio. Su incorporación exige un plan separado de persistencia, autoridad humana, ledger, migración y revisión de seguridad. Supabase queda como candidato de almacenamiento/autenticación, no como dependencia activa ni como sustituto automático del motor.

## Roles y límites

La fase inicial expone solo `observer` y `supervisor`. El login crea una sesión firmada, `HttpOnly`, `Secure`, `SameSite=Strict`, con CSRF independiente. La admisión de login exige el limitador compartido; el mapa local heredado se conserva únicamente para pruebas deterministas y no se usa en el endpoint público. No hay endpoints de ejecución, inferencia, proveedores, memoria privada o autorización de misiones en esta superficie. La ampliación de funciones debe reutilizar los puertos existentes y conservar la separación lectura → propuesta → autorización → ejecución.

## Verificación pendiente

La aplicación no se declara terminada hasta configurar los secretos en el proyecto Vercel, conectar un gateway remoto verificable, probar login real, probar API autorizada/denegada y confirmar el despliegue HTTP de producción. READY de Vercel por sí solo no acredita esos controles.
