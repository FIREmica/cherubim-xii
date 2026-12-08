# COLLOQUIUM-0006 — Protocolo de aprendizaje experimental (propuesto)

## Estado de continuidad comprobado

PR #12 sigue en borrador, sin fusionar; implementación verificada en Git
b27a95631836747669edc41ca954eb2b180ace00. Cinco pilotos locales consumidos:
4562 tokens conocidos, reservas cero, cuatro primeros estados intactos.
0005 rechazado: 857 entrada, 196 salida; diagnóstico coverage-deficiency,
525 bytes no truncados en cuarentena, hash e integridad comprobados.
No se exportó texto protegido. Causa concreta y veracidad no establecidas.

SANADOR propuso completar cuatro secciones y citas y comparar con criterio
previo. Decisión humana firmada approved-for-future-evaluation. No autoriza
aplicar código ni ejecutar otra inferencia. El registro EVOLUCIÓN permanece
pendiente: la revisión tiene learning=null y no existe
COLLOQUIUM-0005-LEARNING en console-memory. No se suplirá la firma de UI.
Evidencia: docs/evidence/COLLOQUIUM-0005-OBSERVED.json.

## Puerta previa de continuidad

1. Supervisor registra EVOLUCIÓN desde módulo 12 con la sesión existente.
2. Verificar lectura de CorrectionReview y Memory, anclas y firmas; el
   sourceHash del episodio debe coincidir con digest(learningPayload()).
   El episodio debe permanecer en cuarentena; no admitir texto de modelo,
   saltar ACL ni utilizarlo como conocimiento validado.
3. Verificar que la decisión está ligada a la propuesta del diagnóstico
   real 0005. Conservar el registro operativo y fuentes históricas.
4. Cualquier uso del aprendizaje en 0006 se limita a una instrucción
   experimental derivada de la propuesta aprobada, no al contenido bruto
   de cuarentena ni a una supuesta verdad semántica. Firmar un plan nuevo.

## Diseño experimental pendiente de implementación

Comparación 0005 versus 0006: mantener Qwen 1.5B, artefacto, pregunta exacta,
fuentes congeladas, esquema sections-v1, temperatura, límites y criterios
de aceptación. Cambiar solo el prompt de instrucción según el remedio
aprobado, con objetivo concreto de cuatro frases completas distintas y
referencias permitidas. Congelar hashes de control y variante, incluyendo
el vínculo a propuesta, decisión y registro de aprendizaje. No alterar el
plan 0005; no atribuir retrospectivamente una causa concreta al rechazo.

Si el plan no cabe en entrada 1400, no ejecutar ni reducir silenciosamente
fuentes. El nuevo ledger será independiente, techo 3000, reserva 1912,
entrada 1400 y salida 512, una única llamada y cero reintentos. Nueva firma
humana específica requerida; sin ejecución automática.

## Evaluación definida antes de generar

- Aceptación estructural: objeto exacto, cuatro campos distintos con
  mínimos existentes, citas válidas y verificación de alcance.
- Cobertura: número de secciones sustantivas 0–4, con razones por campo.
  0005 fue rechazado y no tiene puntuación exacta persistida; no imputar 0.
- Calidad semántica: revisión humana por campo contra fuentes, distinguiendo
  correcto, parcial, incorrecto y no verificable; no declarar verdad por
  tener JSON válido o por mencionar identificadores de fuentes.
- Idioma: español comprensible, sin promesas de permisos o autonomía.
- Recursos: comparar entrada/salida/total conocidos; registrar diferencias
  absolutas y porcentuales frente a 1053 tokens de 0005.
- Diagnóstico: preservar clasificación y evidencia acotada ante rechazo;
  cero aceptación de datos no confiables como conocimiento.
- Resultado: si 0006 pasa, es evidencia de mejora en esta pregunta frente
  al rechazo de 0005, no demostración estadística de superioridad colectiva
  ni generalización a repositorios GitHub. Si falla, conservar resultado.

Pruebas simuladas obligatorias antes de autorizar una llamada: aprendizaje
ausente, hash incorrecto, firma inválida, fuente alterada, nueva concesión,
rechazo/cancelación, permisos y no admisión automática. Mantener pruebas
previas y consola móvil/observador. No publicar contenido de cuarentena.

## Límites de la entrega

Este archivo es un protocolo, no una implementación ni un piloto iniciado.
La continuación queda condicionada al registro humano pendiente. No
fusionar PR #12, crear otra PR, iniciar CHX-010, descargar modelos, gastar,
desplegar ni reintentar. El presupuesto histórico indeterminado sigue
bloqueado. No automatizar el registro de aprendizaje en nombre del usuario.
