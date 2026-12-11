# CHX-011 — auditoría del entorno

Fecha: 2026-12-11. Auditoría de lectura, con preparación Linux autorizada.

## Windows

- Microsoft Windows 10 Home, versión 10.0.19045, compilación 19045, 64 bits.
- WSL informa Ubuntu Running, versión 2.
- Node Windows v24.15.0 y npm 11.12.1 estaban instalados; esto no hacía que Node estuviera disponible en Linux.
- C: NTFS. Durante la sesión el espacio libre medido se mantuvo sobre 2 GiB; ver CHX011_WSL2_SETUP.md.
- No se reinició Windows ni se activó ningún servicio.

## Ubuntu / WSL2

- Ubuntu 26.04.1 LTS, kernel 6.18.58.1-microsoft-standard-WSL2.
- Usuario con UID 1000; los comandos se ejecutaron sin elevación.
- Git 2.53.0 y Python 3 disponibles.
- Antes de instalar el runtime, node no existía en Linux. npm se resolvía desde /mnt/c/Program Files/nodejs/npm, es decir, npm de Windows, y no constituía un runtime Linux coherente.
- Después se verificaron Node v24.15.0 y npm 11.12.1 Linux usando el helper local.
- El filesystem Linux tenía espacio amplio; C: fue el límite controlado por la orden.

## Acceso Git y repositorio

Git Linux sobre /mnt/c/CHX011-autorreparacion falló con:

    fatal: not a git repository: /mnt/c/CHX011-autorreparacion/C:/CHERUBIM-XII.C/.git/worktrees/CHX011-autorreparacion

Es un puntero de worktree de Git for Windows. No se cambió ni se intentó reparar manualmente. El clone Linux aislado quedó en la rama feat/chx-011-autorreparacion-supervisada, HEAD fdf55b25287380b7e924cc805958f25cd89d3d31, alineado con origin/feat/chx-011-autorreparacion-supervisada y limpio después de las pruebas.

El remoto reportó main en 0b38acea5cfabcf5d0bd3aafe222260a7e1a4122; PR #15 figura MERGED con ese mismo merge commit, fechado 2026-12-10T22:11:28Z. La rama fdf55b2 es el segundo padre del merge commit. El árbol combinado incorpora tres cambios adicionales en docs/PUBLIC_WEB_SECURITY.md, public/index.html y vercel.json. Se verificó igualdad de src/selfrepair, sus dos pruebas y package.json/package-lock.json entre el HEAD probado y el commit fusionado.

El checkout principal local C:\CHERUBIM-XII.C permaneció en 773946483425613ec3c5ed831a15360b0b91872f; no se actualizó ni modificó main. Su referencia local de origin/main estaba retrasada y no se usó para afirmar el estado remoto; el SHA remoto se verificó con GitHub API y fetch dentro del clone aislado.

## Diferencias respecto al informe previo

docs/CHX011_SELF_REPAIR.md ya registraba 276 pruebas, 266 aprobadas, 0 fallidas y 10 omitidas, además de cero vulnerabilidades de producción. La validación Linux independiente obtuvo los mismos conteos. La auditoría completa de dependencias Linux también reportó cero vulnerabilidades.
