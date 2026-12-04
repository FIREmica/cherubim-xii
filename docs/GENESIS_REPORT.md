# Informe GENESIS-0001

Fecha: 2026-12-04, America/Montevideo. Orden CHX-001 autorizada expresamente por el
titular en el chat. Resultado: **completada**, doce resultados individuales, once
mensajes internos y veintiséis eventos. Implementación sintética determinista, sin IA.

Problema ficticio: deduplicar cuatro solicitudes y priorizar las tres únicas. Resultado
verificado: **SOL-02, SOL-03, SOL-01**. EVOLUCIÓN acepta el resultado calculado.
La participación y competencias individuales están en AGENT_INTERACTIONS.md y en cada
output de `docs/evidence/GENESIS-0001.json`.

- Digest consolidado: `6239a731a1f1bf22685fc318905680ebf1453ae25dd30c011283e5a77240da58`.
- Raíz de auditoría de la ejecución: `818e1b2d841a452bd406b78ace49623d1015855c6058a59e411a0a82ed9503d9`.
- Huella pública del supervisor local: `a2e4465f556bd631c0f81df4e5c6f4407923ddf787d224d1881418f4dd370824`.
- DB y clave privada: `var/genesis-0001/`, excluido de Git. No se incluyen secretos
  en la evidencia versionada; solo la clave pública y la concesión firmada.

La ejecución se preparó, autorizó y ejecutó por comandos separados. Se confirmaron
tres tareas, terminó ese proceso y otra invocación recuperó las nueve restantes.
Se utilizó Node --permission con lectura del proyecto, escritura restringida a var
y preload de pruebas que aborta intentos de red/subprocesos. Un primer intento con
lecturas más estrechas fue rechazado antes de preparar la misión; se corrigió el
alcance local de lectura, sin cambiar permisos globales ni conexiones.

## Reproducción supervisada

Desde la raíz del repositorio, elegir un directorio vacío. No se sobrescriben claves
o misiones existentes. Estas instrucciones son para ensayo sintético local, no para
autorizar fases nuevas, efectos reales o proveedores.

```powershell
npm ci --ignore-scripts
npm run verify
npm run genesis -- preparar var/reproduccion-0001
npm run genesis -- autorizar var/reproduccion-0001 --confirmar GENESIS-0001
npm run genesis -- ejecutar var/reproduccion-0001 --pasos 3
npm run genesis -- ejecutar var/reproduccion-0001
npm run genesis -- verificar var/reproduccion-0001
```

Las claves, firma y raíz de auditoría cambiarán en cada preparación. El resultDigest
de los doce outputs debe coincidir con el de arriba. Las pruebas lo comparan entre
dos ejecuciones independientes. `npm run verify` también verifica la evidencia
versionada sin necesitar su DB ni clave privada, incluso después de expirar su concesión.
La caducidad histórica no invalida una prueba offline; sí bloquea nuevas ejecuciones.

Para cancelar o revocar una misión todavía autorizada/en ejecución, desde el supervisor:

```powershell
npm run genesis -- cancelar var/reproduccion-0001 --confirmar GENESIS-0001
# Alternativa al comando anterior:
npm run genesis -- revocar var/reproduccion-0001 --confirmar GENESIS-0001
```

Las pruebas usan directorios separados para cancelación/revocación. La misión entregada
GENESIS-0001 terminó completada; no se intenta cancelar retroactivamente su resultado.

## Límites y siguiente orden

No se demostró inteligencia real, planificación dinámica ni aprendizaje. El DAG y los
datos están cerrados. La identidad es criptográfica local, con confianza en el usuario
del OS. Los adaptadores no son código hostil aislado. Node 24 no aísla red mediante
--permission; la instrumentación verifica los caminos ensayados. SQLite prueba
persistencia local, no PostgreSQL o recuperación distribuida. Los hashes detectan
corrupción parcial, no resisten reescritura por el propietario de todos los archivos.

Se propone **CHX-002 — Consolidación del motor supervisado**: más fixtures, interfaz de
persistencia extraída con pruebas de conformidad, diseño de custodia/rotación de claves
y anclaje de auditoría, y límites de ejecución más amplios bajo revisión. No se propone
conectar IA o activar autonomía sin una orden específica. CHX-002 no se inició.

## Entrega para revisión

Rama: feat/chx-001-genesis. PR única: https://github.com/FIREmica/cherubim-xii/pull/1,
abierta en borrador, sin fusionar. main verificada en
25428bcc9208a9d39a3c1984421a86f808d9e46b. El SHA final local/remoto queda en el recibo
`.git/chx001-delivery.json` para evitar autorreferencia del commit en el checkpoint.
Los archivos ajenos claves.zip y supabase.txt permanecen sin abrir, sin modificar y
fuera de Git; su presencia impide describir el directorio completo como limpio.

## Check externo detectado al entregar

Una integración preexistente de Vercel reaccionó automáticamente a los pushes. En el
SHA fa3e5c60e3f9a17fcac54ce712388416ddd5d484, el contexto Vercel informó FAILURE,
descripción `Deployment was blocked`; el endpoint GitHub de deployments devolvió [].
No se ejecutó una orden de despliegue ni se habilitó infraestructura durante GÉNESIS.
Se incorpora vercel.json con git.deploymentEnabled=false para impedir despliegues
automáticos de este código según la [guía oficial](https://vercel.com/docs/project-configuration/git-configuration).
No se modifican integraciones de cuenta ni otros proyectos. No presentar los checks
externos como aprobados: el recibo local conserva su estado observado al cierre.
