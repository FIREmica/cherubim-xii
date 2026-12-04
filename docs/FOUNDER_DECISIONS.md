# Decisiones fundacionales

Fecha: 2026-12-04 (America/Montevideo). Orden: CHX-000.

1. Directorio: C:\CHERUBIM-XII.C. La orden contiene C:\CHERUBIM-XII en identidad,
   pero la sección de creación identifica CHERUBIM-XII.C y el entorno activo coincide.
   Se utiliza el directorio activo vacío; no se crea ni modifica el otro directorio.
2. Node.js 24.15.0 instalado; rango soportado >=24.15.0 <25. Sin cambios globales.
   TypeScript 7.0.2 y @types/node 24.19.4 fijados por versión y package-lock.
   Se consultó npm para versiones publicadas y compatibilidad; instalación comprobada.
   Referencia de instalación oficial: https://www.typescriptlang.org/download/.
3. TypeScript estricto, módulos ESM/NodeNext y runner nativo de pruebas de Node.
   Sin dependencias de producción y sin SDK de IA. La compilación produce JavaScript.
4. PostgreSQL preparado mediante puerto de persistencia y diseño, sin servidor,
   cliente, conexión, migración ni uso de infraestructura de otros proyectos.
5. Constitución 1.0.0 separada de versión de producto 0.1.0-alpha. El motor no afirma
   aplicar automáticamente cada ley; las restricciones también requieren revisión.
6. Suspensión humana en memoria, prioritaria ante fallo de auditoría. No se ofrece
   todavía cancelación durable entre procesos. No existen trabajos autónomos activos.
7. Dos cuentas GitHub detectadas: Victoriosas (activa) y trabajosrapidosuy-commits.
   Se solicitó selección explícita antes de crear el remoto, como exige la orden.
   Los dos endpoints del nombre cherubim-xii respondieron 404 bajo la cuenta activa;
   esto no prueba ausencia de repositorios privados inaccesibles de la otra cuenta.
   Volver a comprobar bajo la cuenta seleccionada antes de crear.
8. No se modifica configuración Git global ni autenticación de otros proyectos.
   El autor Git local se hereda de la configuración existente y no determina el
   propietario del remoto. No hay despliegue, servicios ni compra de infraestructura.
9. Evidencia de entrega: el checkpoint versionado registra verificaciones y bloqueo.
   Un SHA no puede incluirse a sí mismo en su propio archivo; referencias a commits
   previos y un recibo local en .git/chx-delivery.json permiten registrar el HEAD final
   sin ensuciar el árbol. No confundir commit local con publicación remota.

## Cierre de entrega remota — 2026-12-04

El propietario seleccionó la conexión cHERUBIM. El conector confirmó el login FIREmica
(id 211184647). Tras autenticación humana de esa cuenta en GitHub CLI, se comprobó
la ausencia del repositorio bajo esa misma cuenta (404) y se creó
https://github.com/FIREmica/cherubim-xii como privado mediante gh repo create.
Se configuró origin y se subió main sin forzar ni reescribir historial.
El SHA remoto inicial 7efa3e8356c752118b970c8160d51c75b9c75c72 coincidió con el local.
El bloqueo de selección/autenticación queda resuelto. El recibo .git/chx-delivery.json
registra el SHA final tras este cierre y su comparación remota. CHX-001 no se inició.
La creación se completó por CLI sin conectar Azure Pipelines desde el formulario web.
