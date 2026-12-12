# CHX-011 — límites de seguridad del entorno

Fecha: 2026-12-11.

## Aislamiento de validación

El clone $HOME/CHX011-validation-20261211 es una copia de validación en el filesystem Linux. Permite usar Git y ejecutar pruebas bajo Ubuntu; no es un sandbox de seguridad del sistema operativo. El proceso tiene los permisos del usuario Linux de la sesión. No ejecutar candidatos no confiables en este entorno.

El flujo CHX-011 probado crea una copia temporal desechable para su comando de prueba fijo. Esa copia tampoco aísla procesos del sistema operativo. La prueba automatizada verifica que el flujo no modifica el archivo original de su fixture; no constituye una demostración de confinamiento ante código malicioso.

## Secretos y autoridad

- No se copiaron credenciales, claves privadas, certificados, bases de datos operativas ni archivos .env reales.
- El clone recibió los archivos versionados *.public.pem de claves públicas de verificación y .env.example. Solo se inspeccionaron las primeras líneas, que indican BEGIN PUBLIC KEY; no se leyeron valores de clave.
- La autenticación GitHub se mantuvo en los mecanismos existentes de Windows; no se guardó token en el clone ni en el helper Linux.
- No se leyó ni modificó claves, certificados, Constitución, identidades, concesiones o evidencia histórica.
- No se activó EDEN-0001, inferencia, ejecución autónoma, despliegue ni servicio permanente.

## Limitaciones abiertas

- El worktree Windows no es utilizable directamente por Git Linux mientras su .git apunte a una ruta Windows. El clone aislado es solo validación; no debe convertirse en checkout de desarrollo.
- CHX-011 continúa siendo diagnóstico y ensayo supervisado en copia. El comando trial ejecuta la suite fija con permisos del usuario; no tiene aislamiento real del SO.
- Windows Sandbox no está disponible como característica soportada en Windows 10 Home. No se instaló ni habilitó un contenedor, AppContainer u otro sandbox.
- Diez pruebas condicionadas a CHX_TEST_PG_URL se omitieron porque no se aprovisionó PostgreSQL aislado en Ubuntu. No se atribuyen como aprobadas.
- No había cache de navegador Playwright; no se descargaron navegadores y no se ejecutó test:ui.
- No se ejecutó runRepairTrial con un candidato externo o desconocido ni se aprobó hash de candidato. El reporte del CLI marcó trial.ts como requiere atención, severidad alta, no ejecutable.
- La PR #15 ya estaba fusionada antes de esta auditoría. No se reabrió ni se modificó.

## Operación posterior

Usar solo el clone para repetir validaciones. Revisar cambios en el worktree Windows y obtener autorización específica antes de futuros commits o pushes. Mantener pendiente el aislamiento real y la revisión humana de todo candidato antes de incorporarlo. EDEN-0001 permanece inactivo.
