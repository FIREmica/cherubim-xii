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

## Incremento 2 — barrera de autoridad en validacion aislada

Sobre el incremento 1 se agrego una concesion de validacion vinculada al hash de vista previa, mandatos vigentes, plan, certificado, politica, trabajador registrado, spec/grant de cola y vigencia. Se verifican un lease y fence reales de una cola aislada, con maximo un intento y cero tokens. El candidato es exclusivamente sintetico y el hash esperado se contrasta antes del compromiso humano. La revocacion y el compromiso se serializan en el mismo agregado IntegrityStore. La ruta antigua de la cola no publica el fixture y rechaza el namespace EDEN del Consejo. Pruebas de revocacion/publicacion en SQLite y PostgreSQL, expiracion, cancelacion, firmas, fence, replay, cola pausada y denegacion de cola operativa.

Regresion completa: 210/210 motor (9 nuevas), 11/11 navegador, cero fallos u omitidas. Siete pilotos y 6162 tokens conocidos, cero reservas, cero llamadas nuevas; verificacion historica intacta.

**Limite:** solo modo validation-only. No hay despacho operativo, resultado EDEN real, proyeccion de publicacion en cola, ni barrera atomica entre documentos de cola y mandato. No se considera resuelta esa carrera; faltan pruebas de revocacion/pausa/certificado a traves de fronteras operativas y recuperacion, antes de habilitar EDEN. No solicitar firma operativa ni fusionar por el mero resultado de pruebas de fixture.

### Proteccion de main

GitHub confirma protected:false y HTTP 403 para rulesets/proteccion privada por plan. Se mantiene repositorio privado sin compra, migracion ni cambios de permisos. Instalado pre-push local en .git/hooks/pre-push, sin configuracion global ni sustitucion de hook previo: bloquea push directo y borrado de main, permite push de rama de trabajo. Prueba por entradas simuladas, sin intentar modificar main remoto. Puede ser omitido por --no-verify, otro checkout o API; no equivale a enforcement de GitHub.

El propietario autoriza fusionar PR del proyecto cuando corresponda, despues de controles de aceptacion y revision del SHA exacto; no otorga autorizacion de mision o inferencia. PR13 sigue en borrador hasta resolver bloqueos criticos de operacion. Evidencia: docs/evidence/MANDATUM_INCREMENT2.json.

## Incremento 3 — autoridad con lectura guardada de cola

SQLite BEGIN IMMEDIATE y PostgreSQL bloqueo advisory ordenado por ID permiten comprobar ambos documentos en una transaccion. IntegrityStore recupera/verifica ambas referencias bajo bloqueo, escribe exclusivamente el agregado de autoridad y reutiliza su protocolo preparado/confirmado. Mandatum autoriza y avanza dentro de esa transaccion: el hint de enrutamiento previo no autoriza nada. Se ordenan las pausas SQL y revocaciones frente al compromiso de publicacion; una pausa comprometida antes deniega, una posterior no deshace un compromiso historico. Pruebas con dos conexiones SQLite, clientes PostgreSQL, revision de guardia sin cambio, alteracion no anclada y fallos inyectados antes/despues de commit sin duplicacion. 215/215 motor y 11/11 navegador, sin omitidas; siete pilotos integros, 6162 tokens conocidos, cero reservas y llamadas. Evidencia MANDATUM_INCREMENT3.json.

Limite: se resuelve la carrera SQL de los dos documentos en el fixture. No es aun una autorizacion de ejecucion operativa; la parada externa FileStop y custodia/certificado global requieren integrar fronteras adicionales, y falta candidato diagnostico real privado, proyeccion/reconciliacion de cola y ruta UI de concesion especifica. No fusionar ni firmar EDEN por esta evidencia aislada.

## Incremento 4 — nucleo diagnostico controlado

Nucleo puro sin acceso a archivos ni worker, limitado a bytes UTF-8 de una fuente de fixture etiquetada controlled, con hash, tamano maximo, politica y oraculo predeclarado. Consejo y referencia convencional evaluan la misma observacion congelada; se verifican candidatos por recomputacion determinista y validacion de ambos ciclos. La prueba de compatibilidad ejecuta el analizador existente con archivos temporales positivos y negativos, no sobre la instalacion operativa. Un fixture sano produce abstencion; un oraculo discrepante rechaza. El caso de coincidencia en comentario evidencia la limitacion del criterio literal: no demuestra defecto semantico ni superioridad colectiva. El candidato no contiene el texto fuente, no concede permisos ni produce efectos operativos. No es todavia un benchmark de ejecucion ni un candidato real autorizado.

Regresion: 222/222 motor (7 nuevas), 11/11 navegador, cero fallos y omitidas. Siete pilotos historicos verificados, 6162 tokens conocidos, cero reservas y llamadas, base operativa intacta. Evidencia MANDATUM_INCREMENT4.json. Pendientes criticos: vinculo de un manifiesto real preaprobado con concesion y worker; parada y custodia global; resultado privado y publicacion/proyeccion recuperable; matriz adversarial completa. No se firma ni ejecuta EDEN real; PR13 sigue draft hasta cierre tecnico seguro.

## Incremento 5 — trabajador existente y compromiso de candidato controlado

El grant de validacion puede vincular un manifiesto controlado, bytes canonicos base64 y hash exacto del candidato. Se recomputa y verifica el diagnostico; se rechazan oraculo discrepante, hash alterado o timestamp ajeno a la vista previa. El worker existente, mediante proceso hijo y cola/lease reales en SQLite temporal, procesa solo ese fixture firmado con claves sinteticas; registra claim, begin y submit bajo la autoridad guardada. No ejecuta complete, no crea informe ni memoria y no vuelve a reclamar. El metodo de consulta del candidato no devuelve resultado antes del compromiso firmado por el supervisor; despues recomputa y valida el hash. No se publica resultado en la cola antigua. La revocacion y una marca FileStop previa al compromiso deniegan el avance. La comprobacion FileStop no equivale a atomicidad entre filesystem y SQL.

Pruebas: 226/226 motor (4 nuevas, incluyendo procesos reales en aislamiento), 11/11 navegador; cero omitidas/fallos. Siete pilotos, 6162 tokens conocidos, cero reservas y llamadas; base historica y hashes intactos. Evidencia MANDATUM_INCREMENT5.json.

Limitaciones: el fixture controlado vive en el grant firmado sin cifrado adicional; el gate de consulta no representa confidencialidad frente al operador del almacenamiento. No se ha creado una ruta operativa ni firmado una mision real. Pendientes criticos agrupados: manifiesto real y revision humana de criterio/oraculo, guardia de custodia y suspension global junto a la cola y mandato, resultado diagnostico real privado y proyeccion terminal recuperable, prueba adversarial extremo a extremo y concesion UI especifica. No fusionar PR13 por la evidencia de fixture ni iniciar CHX011.

## Cierre tecnico — 2026-12-09

Recuperado trabajo de Codex interrumpido por limite de uso, sin segundo escritor activo detectado. Regresion inicial 246/246 y12/12; dos correcciones finales: cola exclusiva de un trabajo/un intento/cero tokens y reconciliacion de compromiso historico despues de una pausa posterior. Se verifica ademas el hash y tamano exactos de bytes leidos para el informe. Regresion final 248/248 motor (PostgreSQL aislado),12/12 navegador, cero fallos/omitidas. Verificador historico: siete pilotos,6162 tokens, cero reservas, cero llamadas, hashes intactos y BD sin cambios. No CI remota. Evidencia docs/evidence/MANDATUM_CLOSURE.json.

La ruta EDEN ya existe para una concesion humana especifica: preparar, congelar manifiesto, autorizar, ejecutar con worker existente, inspeccionar candidato privado, publicar con firma, reconciliar y proponer aprendizaje en cuarentena. Guardias de mandato, cola, custodia, suspension, puntero y rechazo en una transaccion SQL; pruebas de revocacion, firma ajena, caducidad, rechazo persistente, oraculo discordante, recuperacion y UI. No se activo la instalacion operativa. Se acepta el codigo como base tecnica supervisada para revision humana; no es aceptacion de una mision ni autorizacion de autonomia.

Residuales: FileStop y SQL no comparten un commit atomico; orden de revocaciones SQL probado, parada externa anterior a la comprobacion bloquea, carrera posterior a la comprobacion no se declara resuelta. Custodia fisica y main protegido siguen pendientes. El criterio es literal, no semantico; manifiesto liga hashes de fuentes/politica pero no arbol Git completo durante runtime. Antes del ensayo real revisar esos limites y el commit exacto, verificar custodia y firma especifica. No iniciar SAPIENTIA antes de evaluar resultado real. No inferencias, nueva infraestructura ni reparacion automatica.
