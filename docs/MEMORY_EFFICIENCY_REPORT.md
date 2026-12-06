# CHX-004 — Memoria y eficiencia cognitiva

Fecha: 2026-12-06, America/Montevideo. Base consolidada autorizada:
5f793b50773e512417b220b1cbac468b129c9756. Las PR #1/#2/#3 estaban fusionadas,
pero #2/#3 apuntaban a ramas apiladas; el titular autorizó integrar esas capacidades
en main. La rama feat/chx-004-memoria parte de esa consolidación. No se repitieron fases.

## Implementación y herramientas

Memoria firmada individual/colectiva/episódica, cuarentena y admisión humana,
procedencia/versiones/confianza, recuperación selectiva, normalización semántica
acotada, caché validada y compactación. Ver MEMORY_SYSTEM.md. Reutilizados DocumentStore,
KeyVault, firmas, Conscience y su presupuesto transaccional, sin dependencias nuevas.
Código convencional primero; domain no reconocido se rechaza. El experimento permite
llamadas explícitas únicamente para comparar contra el oráculo, aunque este fixture
cerrado sea resoluble por código. No hay escalamiento libre o deliberación oculta.

ECC 2.2.3: TDD con checkpoints RED/GREEN. Nueve skills propias aplicadas: director
(coordinar), constitution (identidades/leyes intactas), mission-engine (reservas y
cancelación), security (firmas/ACL), verification (pruebas/evidencia), memory
(admisión/procedencia), continuity (checkpoint), evolution (comparación sin exagerar),
token-economy (selección, contexto y cero inferencia ordinaria). No se activaron hooks.

## Comparación real MEMORIA-0001

Tres fixtures congelados de clasificación sintética. Mismos hechos y oráculo A/B/C.
B/C reciben además el hecho recuperado con permiso; C comparte solo la etiqueta
previa como dato no confiable. A no necesita esa consulta para clasificar. C usa dos
agentes en el incidente bloqueante y código en los otros dos casos. Orden fijo A/B/C,
sin contrabalanceo ni repeticiones; caché de prefijos del backend y calentamiento
pueden afectar la latencia. No se infiere significancia estadística de tres ejemplos.

| Modalidad | Aciertos | Errores de clasificación | Llamadas | Tokens reales | Latencia total medida |
|---|---:|---:|---:|---:|---:|
| A: determinista | 3/3 | 0 | 0 | 0 | 0,1804 ms |
| B: EXPLORADOR | 1/3 | 2 | 3 | 550 | 18.665,0416 ms |
| C: selectiva/híbrida | 3/3 | 0 | 2 | 370 | 17.941,7082 ms |

El modelo etiquetó incorrectamente como urgent los dos fixtures rutinarios. C acierta
esos dos porque usa código; en el único caso colaborativo ambas rutas IA aciertan.
NO hay evidencia de superioridad colectiva. La mejor ruta de este dominio es A.
Errores técnicos/esquema: 0; errores semánticos: 2. Son métricas distintas.

Runtime existente llama.cpp b13024 CPU, Qwen2.5-0.5B-Instruct Q4_K_M, hash modelo
74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db.
No se descargaron otros modelos: equipo de recursos limitados, sin necesidad probada.
La demo valida hashes antes de iniciar. Sin API paga; CPU, disco y electricidad locales.

## Consumo, RAM y eficiencia

Presupuesto global firmado de fase: 5000 tokens. Consumo: 920; reserva pendiente: 0;
resto no utilizado: 4080. Un solo ledger, cinco llamadas, cero reintentos. Candado de
fase evita reiniciar después de una interrupción; la evidencia entregada bloquea
nuevas ejecuciones automáticas. Tokenización previa /apply-template + /tokenize local:
140,139,149,144,143 tokens; coincidió exactamente con inputTokens del backend.
Los tokens de salida fueron 40,39,43,40,43. Tokenizar no genera respuestas de modelo.
Contrato documentado en la [fuente oficial b13024](https://github.com/ggml-org/llama.cpp/blob/b13024/tools/server/README.md).

Latencia excluye arranque y sondeos de RAM; incluye consulta de memoria y transacciones
en las rutas IA. A son operaciones submilisegundo: precisión descriptiva, no benchmark
robusto. Node RSS máximo observado: 67.661.824 bytes. Servidor RSS máximo entre sondeos:
504.823.808 bytes; pico acumulado del proceso reportado por Windows: 526.589.952 bytes.
RSS se obtiene antes/después de cada fila; NO es pico exacto atribuible a modalidad.
El servidor estuvo residente durante A solo por el diseño del experimento; A en uso
normal no inicia modelo ni requiere esa RAM. No sumar picos de instantes distintos.

Registros recuperados serializados: 3727 bytes frente a 5964 del conjunto completo de
registros en los mismos puntos de consulta: 2237 bytes menos. No equivale al tamaño
final de los prompts. Compactación: 13092 a
6261 bytes de snapshot serializado. Son mediciones de este fixture, no tokens ahorrados.
Una consulta de caché validada reprodujo la etiqueta de FIX-M01 sin otra inferencia.
Su referencia fría B costó 180 tokens; no se ejecutó otro baseline ni se extrapola
ahorro general o de sesiones Codex. Codex tokens no medidos.

## Evidencia y reproducción sin inferencia

- docs/evidence/MEMORIA-0001.json: informe firmado, ledger IA, memoria y métricas.
- MEMORIA_ROOT.public.pem: ancla pública, fingerprint
  c5608788546a5e146ee92eabb23a6ec14b50d8f86f1f95596b7552d7318464a0.
- `npm run build` y `npm run memoria:verify`: firma, oráculo, rutas y contabilidad offline.
- `npm run verify:postgres`: suite completa local y PostgreSQL aislado, luego se detiene.

La prueba criptográfica acredita consistencia bajo una raíz local de demostración,
no atestación de hardware ni identidad civil. Las claves privadas nuevas de demo están
cifradas con passphrase efímera y excluidas de Git. No se usaron claves preexistentes.
No se promete reproducción bit a bit de LLM; sí verificación reproducible de la traza.
Evidencia anterior al guard documental final; ese guard no cambia resultados del motor.

71/71 pruebas, sin fallos ni omisiones. Cobertura nueva engine/efficiency/evidence:
98,18% líneas, 88,43% ramas, 98,11% funciones. Ver TEST_EVIDENCE.md y logs.
Sin CI remoto activado. No despliegues, servicios permanentes, gastos de API ni CHX-005.
