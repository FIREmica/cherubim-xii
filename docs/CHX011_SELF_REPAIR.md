# CHX-011 — autorreparación supervisada

## Capacidad implementada
- Diagnóstico estático agrupado por regla, ordenado por severidad y sin reproducir secretos.
- Evaluación SHA-256 de candidatos: rechaza origen obsoleto, rutas fuera de src/tests, segmentos vacíos o no normalizados (.)/(..), separadores alternativos y cualquier regresión nueva o aumento de severidad. La contención se comprueba con rutas relativas ya resueltas.
- Ejecutor runRepairTrial: exige aprobación humana explícita ligada al hash exacto del candidato; crea una copia temporal desechable; instala dependencias offline con scripts de instalación deshabilitados; ejecuta únicamente npm run verify; elimina el workspace y comprueba que el archivo original conserva su hash.
- CLI disponible mediante npm run chx011.
- No aplica cambios al checkout original, no firma concesiones y no modifica main.

## Uso
Diagnóstico de un archivo:
npm run chx011 -- diagnose src/archivo.ts typescript

Calcular el hash del candidato para revisión:
npm run chx011 -- hash C:\ruta\candidato.ts

Ejecutar una prueba temporal después de revisar y aprobar ese hash:
npm run chx011 -- trial C:\CHX011-autorreparacion src/archivo.ts C:\ruta\candidato.ts typescript HASH_SHA256_APROBADO

Lenguajes aceptados: los definidos en src/eden/catalog.ts. La ruta objetivo debe estar bajo src/ o tests/ y usar barras /.

## Límites de seguridad
- El aislamiento actual es por copia y proceso, **no es un sandbox de seguridad del sistema operativo**. El proceso de pruebas corre con los permisos de la cuenta local. No ejecutar candidatos no confiables o de procedencia desconocida.
- No se ejecutan comandos proporcionados por el candidato; el único comando de validación es el script fijo npm run verify del proyecto copiado.
- Se excluyen del workspace .git, node_modules, dist, datos locales, archivos .env, .npmrc, bases SQLite y claves/certificados comunes. También se omiten enlaces simbólicos.
- No se generan firmas ni concesiones operativas; la aprobación del CLI es una barrera explícita de flujo, no una firma criptográfica.
- Un resultado verde acredita únicamente que la suite configurada terminó correctamente en la copia; no demuestra ausencia de defectos ni autoriza despliegue, fusión o aplicación.
- El escáner es heurístico/estático: una puntuación menor no prueba corrección funcional ni seguridad.

## Validación
Node v24.15.0. npm run verify: 276 pruebas, 266 aprobadas, 0 fallidas, 10 omitidas (integraciones PostgreSQL aisladas no configuradas). npm audit --omit=dev: 0 vulnerabilidades. CLI hash y diagnose verificados. Prueba automatizada del runner confirmó copia temporal, instalación offline, suite fija, limpieza y conservación del original.

## Próximo endurecimiento requerido
Implementar ejecución bajo aislamiento real de SO (Windows Sandbox/AppContainer o contenedor con límites), evidencia firmada mediante autoridad CHERUBIM existente y revisión humana separada antes de incorporar cualquier cambio. El equipo de validación usa Windows 10 Home (build 19045), edición que no ofrece Windows Sandbox como característica soportada; no se intentó habilitarla. Hasta disponer de aislamiento real, no ejecutar candidatos no confiables en este equipo.
