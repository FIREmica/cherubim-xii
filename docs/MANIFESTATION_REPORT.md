# CHX-006 — MANIFESTACIÓN

Fecha: 2026-12-06, America/Montevideo. Rama feat/chx-006-manifestacion.
Base main consolidada: b155c0469603bdfe497e8b7acb9d541d36b066fb.
PR #5 auditada: evidencia y hashes válidos, 83/83 pruebas con PostgreSQL. Al intentar
la fusión autorizada GitHub ya la mostraba fusionada (2026-12-06T06:37:34Z); no se
repitió. No se hallaron bloqueantes. Constitución e identidades canónicas intactas.

## Primera mejora incorporada

Se reprodujeron fallos en pruebas nuevas ANTES de incorporar. Hash exacto autorizado:
e70aad3ed4c30d683ef53af112d893cefce8a40bd56ef5cecb12ef47cd3534ef.
El hash del parche previsto y el diff observado contra main coinciden. Se incorporó
exclusivamente ese cambio en Memory.query, reutilizando normalizeSubject. La incorporación
está en la rama CHX-006; main no recibe estos cambios sin fusionar la PR, acción no autorizada. Ampliadas
comprobaciones de idioma, NFKC/Unicode, espacios/capitalización, búsqueda parcial,
frases negativas, entradas con marcado/SQL y ACL. Oráculo bilingüe: 12/12.

Recibo ALIAS_INCORPORATION.json firmado por un testigo local nuevo: vincula la orden
humana explícita CHX-006 B, SHA base, hash de parche, hashes antes/después y prueba.
La firma local documenta la ejecución: no suplanta una firma civil del titular ni
convierte la clave de demo EVOLUCIÓN en autoridad real. Ningún otro candidato aplicado.
Rollback disponible: `git apply --reverse --check docs/candidates/EVOLUCION-0001-alias.patch`
comprobado sin mutar la rama; el reverso no se ejecutó. Ante cambios posteriores,
volver a revisar preimagen y alcance. No usar reset de otros archivos.

## Consola y demostración real de interfaz

Nueve módulos ES/EN, escritorio/móvil. Datos del coordinador, Memory y evidencia real
verificada. Estado vacío honesto al abrir. Los doce son contratos/adaptadores sintéticos;
no agentes IA conectados ni actividad permanente. Ver MANIFESTATION_ARCHITECTURE.md.

MANIFESTACION-0001 se creó desde Chrome mediante el formulario. Se intentó ejecutar
antes de autorizar: rechazo del motor con decision.denied persistente. El humano de
PRUEBA autorizó desde UI; la misión completó doce outputs con digest verificable.
Se consultó resultado y auditoría, propuso/admitió un hecho colectivo y registró una
revisión de alias-normalizer. Revisar no concede otra incorporación. La exportación
firmada se obtuvo de la misma sesión del navegador, sin fabricar actividad.

La segunda prueba usa 390x844, inglés y sesión observadora; los controles de escritura
están deshabilitados y el servidor rechaza la mutación 403. Sin desbordamiento horizontal.
La tercera suspende y recupera explícitamente desde diagnóstico. Los nueve módulos
se recorrieron entre las tres pruebas; no se activaron servicios permanentes.

![Panel de escritorio](evidence/manifestacion-desktop.png)

[Captura de oficina móvil](evidence/manifestacion-mobile.png).

## Validación y consumo

- Suite final de motor/API/evidencia: 92/92, cero fallos/omisiones, PostgreSQL aislado.
- Navegador Chrome instalado: 3/3, escritorio ES, móvil EN, permisos y recuperación.
- Cobertura server/service/evidence: 92,99% líneas, 83,19% ramas, 93,10% funciones.
  El frontend se prueba en navegador; no se atribuye esa cobertura Node a sus líneas.
- Instalación limpia npm ci --ignore-scripts; npm audit: cero vulnerabilidades.
- 0 tokens de inferencia y 0 llamadas a modelos, de techo autorizado 1000. No se
  necesitó IA para el defecto o la demostración. Tokens de desarrollo Codex no medidos.

Pruebas HTTP incluyen Host/Origin, CSRF Unicode, cuerpo grande/formato/JSON, fuerza
bruta, rol observador, exportación protegida, claves no expuestas, cancelación, caducidad,
suspensión y persistencia tras reapertura real. Se verifican firmas y artefactos offline.
El primer test de UI falló por un selector de etiqueta ambiguo de select; se usó el rol
accesible del combobox y se repitió tras correcciones. No se cuenta ese intento como éxito.

ECC 2.2.3: TDD y revisión de seguridad; nueve skills propias bajo demanda para dirección,
constitución, motor, seguridad, verificación, memoria, continuidad, evolución y economía.
Playwright para tests reproducibles; sin agentes auxiliares redundantes o hooks.

## Uso local

```powershell
npm ci --ignore-scripts
npm run build
npm run console
```

Abrir http://127.0.0.1:3186, crear una frase propia de 24 o más caracteres y conservarla.
La aplicación real no reutiliza frases/autoridades de test. Ctrl+C detiene el servidor.
Nada inicia automáticamente al arrancar Windows. Las pruebas UI usan var/console-ui-*
aisladamente y una frase sintética pública; no usar esas claves como autoridad personal.

```powershell
npm run manifestacion:verify
npm run verify:postgres
npm run test:ui
```

La verificación de evidencia no abre SQL o navegador ni conecta modelos. Tests UI
requieren Google Chrome instalado y crean/cerran su servidor temporal en 3187. No se
instalaron navegadores globales. Evidencia versionada no se sobrescribe al ejecutar tests:
los resultados nuevos quedan en output/playwright, excluido de Git.

## Evidencias y límites

MANIFESTACION-0001.json y MANIFESTACION_ROOT.public.pem: misión, firmas, memoria,
auditoría y revisión. ALIAS_INCORPORATION.json/INCORPORATION_ROOT.public.pem:
incorporación exclusiva. Logs manifestacion-verify/ui/coverage/audit y capturas adjuntas.
Ancla pública de demo: 35d233a3b724b7c1c51714236b1b6b7314bfdbbf8c2d3194b088e27265355f86.
Firmas acreditan consistencia bajo claves locales, no identidad civil o hardware fiable.
Los datos de la demo son sintéticos; ejecución real del motor no equivale a inferencia IA.

Servicios cerrados al entregar; sin Vercel, CI remoto nuevo, API paga, scheduler, otras
bases o proyectos. No se fusiona CHX-006. Limitaciones: una autoridad local, observador
como modo, certificado de 24 h sin renovación automática, dominio de misión cerrado
y sin controles de producción/LAN. CHX-007 solo propuesta: revisión humana de consola,
rotación explícita de claves y evaluación ampliada; no iniciada ni autorizada.
