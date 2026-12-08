# Auditoría operativa CHX-008-R

> Registro histórico del cierre anterior. La recuperación del 07/12/2026 y sus
> resultados ejecutados están en [CHX008R_ACCEPTANCE_REPORT.md](./CHX008R_ACCEPTANCE_REPORT.md).
> Las expectativas de 107/107 y la falta de prueba Windows indicadas abajo
> corresponden al momento de esta auditoría anterior.

## Alcance

Auditoría sin nuevas inferencias ni demostraciones repetidas de PR #9. El objetivo es
reconciliar consumo, contar pruebas, verificar evidencias e identificar riesgos
operativos antes de cerrar la rama.

## Consumo y presupuesto

La cuenta válida proviene únicamente de recibos firmados:

| Evidencia | Estado | Llamadas | Tokens conocidos |
|---|---|---:|---:|
| CHX008-LIVE-0001 | verificada | 3 | 514 |
| CHX008-CONSOLIDATION-LIVE-0001 | verificada | 3 | 563 |
| **Total reconciliado** | **firmado** | **6** | **1.077** |

El techo original sigue en 3000 tokens. Con 1077 conocidos, el saldo máximo
teórico es 1923, sujeto a conciliación externa. No se declara gasto físico exacto
para intentos no respaldados por recibos firmados.

Los intentos fallidos posteriores a CHX-008 no dejaron una reserva persistente
firmada recuperable ni una evidencia de uso. En consecuencia, no pueden sumarse
honestamente al ledger conocido. Se conservan como **consumo no conciliable**:

- no se fabrican valores;
- no se repite inferencia para estimarlos;
- no se asume que el saldo real es cero;
- el presupuesto efectivo se considera bloqueado hasta una conciliación externa.

Las evidencias verificadas contienen cero llamadas canceladas, indeterminadas o
reservadas sin uso conocido. No se incorpora ninguna reserva como consumo conocido.

## Conteo de pruebas

El conteo actual sin PostgreSQL aislado es **107 pruebas totales**:

- 102 aprobadas;
- 5 omitidas por `CHX_TEST_PG_URL`;
- 0 fallidas.

La ejecución aislada anterior ejecutó **106/106 pruebas** antes de añadir la prueba
concreta de evidencia consolidada CHX-008-R. Esa prueba eleva el conjunto a 107.
Al ejecutar las cinco pendientes con el contenedor en el puerto autorizado, el
resultado esperado y verificable es 107/107. No se contó ninguna prueba dos veces;
las cinco omitidas son sustituidas por cinco casos reales en el entorno aislado.

## Evidencia y trabajador

- Ambas evidencias CHX-008 reales verificaron firma, estado, llamadas y uso conocido.
- CHX008-LIVE-0001: 3 llamadas, 514 tokens, servidor detenido.
- CHX008-CONSOLIDATION-LIVE-0001: 3 llamadas, 563 tokens, servidor detenido.
- El trabajador inicia llama.cpp solo después de una concesión humana y una cola
  autorizada, usa un único proveedor compartido, mantiene heartbeats del lease y
  publica progreso por tarea.
- La misión real mostró estados persistidos `completed` para CHX-10, CHX-11 y CHX-03.
- El proceso temporal termina el servidor antes de completar la misión del trabajador.

## Seguridad y recuperación

- Cancelar una misión cancela su concesión AI por identidad y misión.
- Parada de emergencia cancela concesiones AI autorizadas vigentes antes de detener
  trabajadores.
- Los recibos perdidos conservan reserva en `Conscience`; no se repite inferencia
  automáticamente.
- Respuestas posteriores a caducidad o cancelación no se aceptan.
- La recuperación humana no reautoriza misiones ni proveedores.
- Los documentos externos siguen transportándose como datos no confiables.

## Windows y Linux

El preparador local selecciona el binario CPU oficial por plataforma:

- Linux x86_64: `llama-b13024/llama-server`;
- Windows x64: `llama-b13024/llama-server.exe`.

El trabajador incluye candidatos Linux y Windows y conserva el mismo modelo GGUF,
loopback, puerto y controles de proceso. No se ejecutó una demostración Windows en
esta auditoría; la compatibilidad se comprobó por selección de ejecutable y
procedimiento, no por inferencia real de Windows.

## Cierre

La auditoría no inicia nuevas inferencias ni servicios permanentes. La PR #9 debe
mantenerse en borrador, sin fusionar ni iniciar CHX-009. PostgreSQL, navegador y
modelos temporales deben permanecer detenidos.
