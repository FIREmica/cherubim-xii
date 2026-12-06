# CHX-006 — ejecución sin inferencia

Parche determinista y consola de datos reales: 0 tokens de inferencia, techo humano
1000 no utilizado. No hay endpoint IA habilitado. Estado leído bajo demanda, sin polling
o scheduler. Reutilizados coordinador, memoria, persistencia y firmas. Test UI es la
única dependencia nueva de desarrollo; runtime sin dependencias nuevas. Codex no medido.

# CHX-005 — cero inferencia

EVOLUCION-0001 usa código convencional, 0 tokens reales y 0 llamadas a modelos.
Mandato de demo limita inferencia a 0; techo humano máximo de fase 3000 sin utilizar.
No convertir consultas, bytes o milisegundos en ahorro de tokens. Codex no medido.
Una reproducción inicial, dos candidatos y pruebas focalizadas; suite completa del
candidato útil y cierre final. Ver EVOLUTION_REPORT.md.

# CHX-004 — medición vigente

MEMORIA-0001: 920 tokens reales de techo 5000; cinco llamadas. Referencia A: cero tokens
y 3/3 aciertos; B: 550 y 1/3; C híbrida: 370 y 3/3. Preferir A en este dominio.
Pre-tokenización local coincidió con backend; caché de etiqueta validada sin llamada
adicional, contexto mínimo y compactación medidos en bytes. No se convierten bytes
a tokens ni se extrapolan ahorros. Codex no medido. Ver MEMORY_EFFICIENCY_REPORT.md.

# Medicion CHX-003 (2026-12-06)

CONSCIENCIA-0001: tres llamadas reales locales, 590 tokens del backend. Individual:
184; colectivo: 406. No ahorro probado. Codex no medido. Firma y datos en
evidence/CONSCIENCIA-0001.json. Reservas atomicas global/mision/agente, deduplicacion,
contexto minimo, cero reintentos y cancelacion implementados en src/conscience.
Las cifras de cero tokens de CUSTODIA abajo corresponden exclusivamente a su fixture
sintetico historico. Routing semantico, cache IA y comparativa amplia siguen pendientes.

# CHX-POL-001 — Economía permanente

Máximo resultado verificable con consumo razonable mínimo. Política transversal desde
CHX-002; no sustituye seguridad, pruebas ni calidad. Codex: informes incrementales,
búsquedas dirigidas, fragmentos necesarios, sin releer evidencia ya registrada.
Pruebas focalizadas durante cambios y suite completa al cerrar. ECC y Skill Creator
bajo demanda. Un revisor independiente limitado al riesgo, sin agentes redundantes.
Continuidad mediante checkpoint compacto; no reiniciar misiones completadas.

## Implementado en CUSTODIA

- Routing determinista: prueba integral de doce o misión mínima de identidad con uno.
  No se afirma planificación semántica inteligente. La demostración exige los doce.
- Presupuesto global firmado en certificado raíz y límites por misión y agente en
  concesión; unidades deterministas de generación. Agotamiento/caducidad cancela.
- Contexto estructurado mínimo: tarea y dependencias directas, sin todo el registro.
- Memoria incremental: resultados/eventos confirmados; no repetir tareas confirmadas.
- Caché de resultados sintéticos por versión de adaptador, tarea y hashes de entradas;
  invalidación explícita firmada por raíz. No se reutiliza antes de verificar permisos.
- Deduplicación por misión, concesión y nonce. Cero reintentos o deliberaciones ocultos.
- Funciones deterministas preferidas; sin modelos, llamadas LLM o presupuesto monetario.

Las unidades no miden CPU, tokens ni costo de validación: las verificaciones de
seguridad pueden recalcular resultados. No se atribuye a la caché un ahorro de tokens.
Persistencia confirma documentos pequeños completos (máximo 2 MB); no se afirma
optimización de escritura incremental ni aptitud para memoria de gran escala.

## Medición reproducible

Referencia `reference-full-context-v1`: mismo fixture y doce outputs, contexto con
registro, plan y resultados previos. Variante mínima: tarea y dependencias directas.
Ambas se ejecutaron con caché fría y dieron digest
6239a731a1f1bf22685fc318905680ebf1453ae25dd30c011283e5a77240da58.

| Métrica | Resultado |
|---|---:|
| Referencia UTF-8 serializada | 123777 bytes |
| Contexto mínimo | 5701 bytes |
| Diferencia verificada | 118076 bytes |
| Tokens de modelos consumidos | 0 (no hay proveedor) |
| Tokens ahorrados | No medidos; null |

`tests/custody-evidence.test.ts` recalcula independientemente los bytes desde la
evidencia firmada y compara outputs. No se convierten bytes a tokens ni se inventan
porcentajes. Estas cifras corresponden a este fixture, no a sesiones Codex completas.

## Requisitos obligatorios futuros, sin activar

Routing por complejidad, presupuestos de tokens global/misión/agente, tokenizer y
proveedor versionados, memoria semántica incremental validada, caché con aislamiento
por identidad/modelo/política, selección de modelos, límites de reintentos/deliberación
y cancelación por agotamiento. Medir consumo del proveedor y ahorro contra referencia
con igual calidad. No conectar IA, gastar ni ampliar permisos por esta política.
La skill local cherubim-token-economy guía su aplicación; no añade un agente al motor.
