# CHX-003 - CONSCIENCIA

Autorizada el 2026-12-06 por el titular: desarrollo y conexion de modelos gratuitos.
Base CUSTODIA a650f8b575cec0ab2b273c7800f62b82ab5dff82. Rama
feat/chx-003-consciencia, sin merge de PR anteriores ni cambios en main.

## Conexion real, no simulacion

No se detectaron Ollama/LM Studio instalados ni servicio local en sus puertos. La
busqueda de complementos no devolvio un proveedor local adecuado. Los generadores
cloud disponibles pueden consumir creditos; no se usaron.

Se descargo llama.cpp CPU b13024 desde la release oficial y Qwen2.5-0.5B-Instruct
Q4_K_M desde Qwen, revision 9217f5db79a29953eb74d5343926648285ec7e67.
Modelo de 491400032 bytes, SHA256
74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db.
Binario/archive con digest oficial verificado; procedencia completa dentro del
recibo firmado. Solo archivos bajo var/, sin instalador global o API de pago.

Servidor temporal 127.0.0.1:11435, offline, CPU dos hilos, contexto1024 y sin interfaz
web. Se realizaron exactamente tres consultas de inferencia. Al terminar se confirmo
su salida. No queda inteligencia funcionando permanentemente.

| Modalidad / agente | Tokens entrada | Tokens salida | Salida |
|---|---:|---:|---|
| Individual CHX-11 EXPLORADOR | 137 | 47 | urgent, schema valido |
| Colectiva CHX-08 ARQUITECTO | 136 | 40 | urgent, schema valido |
| Colectiva CHX-03 JUSTICIA | 188 | 42 | urgent, schema valido |

Total real reportado por backend local: **590 tokens**. Individual184; colectiva406.
Se resolvio un solo fixture sintetico de incidente. No demuestra superioridad general
de la inteligencia colectiva; la modalidad colectiva consumio mas en este ejemplo.
Una regla determinista basta para este caso: se uso como prueba acotada de conexion,
no como recomendacion de enviar tareas triviales a un LLM.

La demostracion se realizo antes de las ultimas correcciones de seguridad; despues
se verifico su recibo con el verificador final y se probaron las correcciones con
proveedores falsos. No se repitieron consultas reales para duplicar la evidencia.

## Motor y controles

Conscience usa DocumentStore y deja CUSTODIA/GÉNESIS compatibles. La politica raiz
firma ledger, endpoint, modelo, autoridad humana y techos global/mision/agente.
Cada mision requiere concesion humana firmada. No existe herramienta ejecutable
para el modelo ni se acepta texto de modelo como permiso.

Reserva persistente antes de inferir, efecto HTTP fuera de SQL y conciliacion despues.
El mismo ID no vuelve a consultar al proveedor. Ante fallo incierto se mantiene
reserva, no se inventa consumo cero. Recuperacion firmada cancela mision y conserva
reservas indeterminadas; una respuesta tardia no vuelve a aceptarlas. Una reserva
huérfana no prueba que la llamada no ocurriera.

Entrada copiada antes del primer await; endpoint real ligado a politica; integridad,
suspension y vigencia revalidadas antes de despacho. Respuesta despues de caducar o
cancelar: uso conocido se contabiliza, salida no se acepta. Contadores null o cero
inconsistentes mantienen estado indeterminado; un exceso de limite suspende llamadas.

## Evidencia independiente

docs/evidence/CONSCIENCIA-0001.json: tres respuestas estructuradas, politica y
concesiones, contadores y procedencia, firmados por raiz. Clave publica separada:
docs/evidence/CONSCIENCIA_ROOT.public.pem. Huella
d9975e6d1362c94deb359ffbb22e81e44ec73ee38aa9ed662f94ea734435f935.
Secuencia minima11; fijarla junto al ancla en un canal confiable.

node dist/src/conscience/verify-cli.js docs/evidence/CONSCIENCIA-0001.json docs/evidence/CONSCIENCIA_ROOT.public.pem 11

Este verificador no importa SQL, el motor, el vault o proveedores. La firma acredita
consistencia del recibo de esta aplicacion bajo la raiz local; no es atestacion
hardware o firma del fabricante del modelo. Datos y respuestas son sinteticos.
Las claves privadas de demo se cifraron con passphrase efimera y no se versionan.

## Limites

Modelo pequeno: no aptitud demostrada para decisiones reales. Ollama tiene adaptador
y pruebas de contrato, pero no se instalo ni conecto Ollama real. Solo se comprobo
llama.cpp/Qwen local. No modelos remotos, claves API, dinero, despliegues, schedulers,
servicios permanentes o permisos de herramientas otorgados al modelo.

Los presupuestos son por ledger firmado; no equivalen a limite del OS ni a cuota de
Codex. La reserva usa techo configurado, no estimacion de consumo. Si se pierde el
recibo, el gasto real queda desconocido y la reserva retenida. No se afirma exactamente
una invocacion fisica tras fallos: se evita reintentarla automaticamente.

Cancelacion entre procesos impide nuevos despachos observados y aceptar respuestas;
no garantiza preempcion atomica de una solicitud ya iniciada. Ancla/revision requieren
custodia externa. Sin proteccion contra el propietario hostil del equipo.

CHX-004 requiere otra orden. Propuesta: evaluacion con varios fixtures, tokenizacion
previa mas precisa y proveedor local de mayor calidad solo segun recursos y presupuesto.
