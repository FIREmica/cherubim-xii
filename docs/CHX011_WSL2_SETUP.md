# CHX-011 — preparación WSL2

Fecha de verificación: 2026-12-11.

## Resultado

Se preparó un entorno de validación aislado en Ubuntu 26.04.1 LTS bajo WSL2. El worktree Windows original no se alteró. El clone Linux se limita a ejecutar validaciones: no es una segunda fuente de desarrollo, no se deben crear commits desde él.

Git de Ubuntu no puede abrir directamente C:\CHX011-autorreparacion porque su archivo .git apunta a C:/CHERUBIM-XII.C/.git/worktrees/CHX011-autorreparacion. No se editó ese archivo. La alternativa fue un clone shallow autenticado mediante GitHub CLI de Windows hacia $HOME/CHX011-validation-20261211; el directorio .git del clone sí funciona con Git Linux.

El remoto es privado. Se usó la sesión ya existente de GitHub CLI/Windows Credential Manager para clonar y consultar el remoto. No se exportaron ni copiaron credenciales al sistema Linux, al clone o a archivos de configuración. No se copió ningún archivo .env real, clave privada ni certificado. El clone contiene 13 archivos versionados *.public.pem de claves públicas de verificación. Solo se leyeron sus líneas de encabezado, que indican BEGIN PUBLIC KEY; no se leyeron valores de ninguna clave. También contiene .env.example, no un archivo .env operativo.

## Runtime fijado

package.json exige Node >=24.15.0 <25. Se instaló el binario oficial Node.js 24.15.0 Linux x64 en:

    $HOME/.local/opt/node-v24.15.0-linux-x64

El archive node-v24.15.0-linux-x64.tar.xz tenía 31,164,460 bytes. Su SHA-256 fue verificado contra SHASUMS256.txt del mismo directorio oficial:

    472655581fb851559730c48763e0c9d3bc25975c59d518003fc0849d3e4ba0f6

Versiones verificadas: Node v24.15.0 y npm 11.12.1. No se instalaron versiones globales ni se modificó .profile o .bashrc. Para activar el runtime solo en la terminal actual:

    source $HOME/.local/share/chx011-wsl2/activate.sh

El helper fija PATH, el cache npm aislado y CHX011_VALIDATION_REPO. No contiene secretos.

## Dependencias

Se verificaron package.json (41 paquetes fijados en package-lock.json, lockfile v3) y el requisito de Node antes de instalar. Se ejecutó en el clone:

    npm ci --ignore-scripts --no-audit --no-fund --loglevel=error

Se instalaron 22 paquetes; los scripts de instalación quedaron desactivados. El cache está aislado en $HOME/.cache/chx011-npm-20261211.

## Control de espacio

El mínimo operativo fue 2,147,483,648 bytes libres en C:. Se midió antes y después de cada operación de descarga/instalación. Todas las mediciones quedaron por encima del mínimo:

| Operación | C: libre antes | C: libre después |
|---|---:|---:|
| Clone aislado | 3,543,556,096 | 3,543,085,056 |
| Descarga Node y manifiesto | 3,603,619,840 | 3,603,619,840 |
| Extracción del runtime | 3,603,415,040 | 3,502,751,744 |
| npm ci | 3,296,292,864 | 3,296,292,864 |

La disponibilidad observada varió entre muestras. La última medición después de las validaciones fue 3,188,510,720 bytes libres. No se borraron archivos para liberar espacio.

## Reproducir validaciones

    source $HOME/.local/share/chx011-wsl2/activate.sh
    cd "$CHX011_VALIDATION_REPO"
    npm run verify
    npm run chx011 -- diagnose src/selfrepair/trial.ts typescript
    npm audit --audit-level=low

La suite no requiere el shell de Windows y ejecuta las pruebas de CHX-011 dentro del clone. PostgreSQL, pwsh y navegadores de Playwright no estaban instalados/disponibles en Ubuntu; las pruebas PostgreSQL se reportan como omitidas y no se descargó ningún navegador.

## Despliegues de vista previa en Vercel Hobby

El proyecto Vercel conectado a este repositorio usa el plan Hobby. En repositorios privados, los commits que deban generar despliegues deben estar atribuidos a la cuenta GitHub vinculada al propietario del equipo Vercel (`FIREmica`). Los commits atribuidos a otra cuenta pueden quedar bloqueados por falta de acceso de colaboración. Mantener la identidad Git de los entornos de trabajo alineada con `FIREmica`; no reescribir commits existentes ni cambiar a Pro como solución automática.
