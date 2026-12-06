# Consola de mando local — CHX-006

Interfaz DOM/TypeScript y CSS propios, sin framework, CDN, fuentes remotas o servicios
externos. Servidor HTTP de Node enlazado exclusivamente a 127.0.0.1. Runtime sin nuevas
dependencias; Playwright 1.65.2 es dependencia de desarrollo para pruebas de navegador.

```mermaid
flowchart LR
  U[Humano ES / EN] --> S[Sesión local + CSRF]
  S --> C[Comandos cerrados de consola]
  C --> K[Custody: permisos, misiones y auditoría]
  C --> M[Memory: propuestas y admisión]
  C --> E[Verificadores: evolución e incorporación]
  K --> D[DocumentStore / SQLite]
  M --> D
  C --> D
```

## Datos y módulos

Panel: misiones/contadores del ledger actual. Oficina: las doce identidades canónicas,
propósitos y resultados sintéticos realmente registrados; nunca actividad inventada.
Misiones: plantillas Custody cerradas, doce adaptadores o identidad única, sin prompts
libres, shell, proveedores o efectos externos. Crear no autoriza: grant humano firmado,
alcance, caducidad de diez minutos y presupuesto; ejecución manual limitada a 12 pasos.
El ID visible MANIFESTACION-0001 corresponde a CUSTODIA-MANIFESTACION-0001 en el motor.

Memoria: individual/colectiva actuales, propuesta con clave operativa y concesión
humana explícita derivada de la acción del supervisor; queda en cuarentena. Admisión
requiere otro clic humano y firma independiente. Compartir con los doce es una casilla
explícita. El supervisor es administrador; el observador solo ve memoria colectiva.
La memoria episódica sigue disponible en el motor; no se añadió un editor libre.

Evolución: evidencia histórica EVOLUCION-0001 verificada criptográficamente; revisión
humana persistida. No ejecuta nuevos candidatos ni aplica parches. Aprobaciones:
concesiones de misión, revisiones y recibo de incorporación autorizado por CHX-006 B.
Presupuesto: tokens actuales 0, ruta IA deshabilitada; unidades deterministas reales
se muestran aparte. El techo de fase 1000 no es una autorización genérica del navegador.
Auditoría: eventos Custody, decisiones de consola firmadas y registro HTTP suplementario
sin firma por evento. Al exportar, la firma exterior sella también ese registro HTTP.

Diagnóstico: comprueba ledger y Memory; suspensión humana de consola persistente y
fail closed local, incluso si falla escribir metadatos. Recuperar exige sesión humana,
verifica integridad y habilita pasos MANUALES; no reanuda trabajos ni reescribe bases.
No restaura bases dañadas desde archivos arbitrarios ni instala servicios.

## Identidad y seguridad

En primer acceso, una frase elegida por el titular (24..128 caracteres) cifra claves
NUEVAS KeyVault: raíz, supervisor humano y las doce claves operativas. Los certificados
y anclas públicas se guardan aparte. La frase no se guarda, registra o envía a terceros.
Las claves privadas nunca salen por HTTP; los únicos assets tienen rutas estáticas.
Si el setup se interrumpe, no se sobrescriben claves: investigar/recuperar manualmente.

Login prueba la frase al abrir las claves existentes y cotejar anclas; cada sesión
supervisora conserva objetos de clave solo en memoria del proceso. Cookie aleatoria
HttpOnly, SameSite=Strict, caducidad 15 minutos; CSRF por sesión, Host y Origin exactos.
Sin CORS. HTTP solo loopback: cookie no usa Secure porque no hay TLS. No publicar detrás
de proxy ni habilitar LAN sin otra revisión. CSP sin scripts/styles inline, nosniff,
no iframe, no-store; datos se renderizan mediante textContent.

Observador es un MODO de sesión, no una cuenta humana independiente: quien conoce la
frase de supervisor puede abrir sesión supervisora. La sesión observadora no contiene
claves, no puede mutar estado ni exportar evidencia completa. No hay autenticación de
agentes por navegador ni endpoint que cambie roles o permisos. No acredita identidad civil.

Límites: 5 fallos de autenticación/minuto, 16 sesiones, 256 solicitudes/sesión, cuerpo
8192 bytes, 16 misiones y 256 eventos de consola. Certificado operativo inicial dura
24 horas, sin renovación automática; al caducar, nuevas autorizaciones fallan. Revisar
una rotación explícita con Custody; la UI no amplía permisos ni reemplaza claves sola.

Cada operación del motor conserva su transacción y auditoría existentes. Registro
suplementario y motor no forman una transacción SQL única; ante fallo de respuesta,
consultar estado antes de reintentar. No hay reintentos automáticos en el cliente.
Cancelación/suspensión se revisa entre pasos; no se promete preempción atómica de un
paso que ya empezó, ni suspensión durable si el disco no acepta escrituras. El host
local de confianza sigue siendo frontera; sin HSM, protección contra administrador
hostil o IAM multiusuario. Las claves de tests son sintéticas, nunca de producción.

## Persistencia y recuperación

CLI usa var/console por defecto, limitada a un directorio bajo var de este repositorio.
SQLite WAL, claves cifradas y anclas sobreviven al reinicio. Sesiones no sobreviven:
volver a desbloquear. Las misiones y suspensión sí sobreviven. No conectar bases externas.
PostgreSQL existente se valida en la suite completa; la consola inicial utiliza SQLite.

GET /api/status no revela datos privados. GET /api/state requiere sesión. POST
/api/action requiere supervisor + CSRF + Origin y esquemas cerrados. Exportar evidencia
requiere supervisor; contiene solo claves públicas, firmas, resultados y auditoría.
No hay endpoint de ejecución de código, subida de archivos, instalación o inferencia.
