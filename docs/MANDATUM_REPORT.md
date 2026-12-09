# MANDATUM — incremento 1

Base: main 1892670d00f0578bd7d753d5634167b80c658725.
Autorizacion humana de inicio registrada en conversacion; no equivale a concesion operativa.
Rama exclusiva feat/chx-010-mandatum. Los borradores de etapa 0 se preservan como antecedente, no como estado vigente.

## Entrega comprobada
- Catalogo de doce mandatos derivados de los contratos canonicos y cuatro agrupaciones.
- Asignacion inicial, revision, suspension, reactivacion y revocacion mediante comandos humanos firmados. Estado versionado, raiz firmante, persistencia IntegrityStore, nonce unico y control de version.
- EDEN-0001: vista previa unica con observaciones autorizadas existentes, doce decisiones de rol, abstencion por falta de evidencia, evaluacion Consejo y referencia convencional sobre iguales observaciones, hash firmado del snapshot, comprobacion de fuente y caducidad. No constituye mision ni concesion.
- Se reserva el espacio ALBEDRIO-EDEN- en el Consejo previo para evitar autorizacion por la ruta historica.
- Modulo ES/EN, controles de supervisor, observador sin escritura; las revisiones posteriores invalidan la vigencia de la vista previa.
- Regla Git para preservar CRLF de S3. El blob y el SHA256 operativo se conservan.
- Pruebas nuevas: 8 motor, 1 navegador. Regresion completa: 201/201 motor (PostgreSQL aislado), 11/11 navegador. Fallos 0; omitidas 0. Prueba inicial RED de compilacion: modulo ausente; no se presenta como RED adversarial. Pruebas posteriores incluyen firma ajena, ampliacion de atributos, replay, version obsoleta, snapshot alterado, caducidad, namespace reservado y concurrencia.
- Verificador operativo posterior: 7 pilotos, 6162 tokens conocidos, 0 reservas, 0 llamadas de proveedor, SQLite sin cambios por auditoria, hashes congelados coinciden. Procesos temporales detenidos.

## Limites y trabajo pendiente
Es un incremento parcial de CHX-010, no su aceptacion final. El catalogo expresa responsabilidades y permisos maximos canonicos, no habilita herramientas. La unica fuente de observacion actualmente implementada es la del Consejo existente para VIGIA; no se simulan doce descubrimientos ni se atribuyen capacidades operativas no implementadas. Si cualquier mandato no esta vigente, se abstiene la deliberacion inicial. No existe ruta de ejecucion EDEN; no se integra aun el vinculo de mandato con grant/cola/fence, ni la barrera transaccional de revocacion/publicacion. Se requiere implementar y probar esas fronteras antes de solicitar una concesion EDEN real. No se declara cumplida la matriz de riesgos ni superioridad colectiva. La referencia es comparacion de evaluacion, no benchmark de ejecucion. No se han firmado mandatos en la instalacion operativa: las firmas de las pruebas son sinteticas y aisladas. Mantener bloqueo historico indeterminado, cuarentena 0007, custodia externa pendiente, main sin proteccion activa, riesgo raiz/OS/ancla y ausencia de cifrado adicional de cuarentena. No CHX-011, inferencias, despliegue, fusión, schedulers ni servicios permanentes.

## Reproduccion
- powershell.exe -NoProfile -File scripts/verify-local.ps1
- npm run test:ui
- node scripts/verify-colloquium-history.mjs --current

Evidencia compacta: docs/evidence/MANDATUM_INCREMENT1.json.
