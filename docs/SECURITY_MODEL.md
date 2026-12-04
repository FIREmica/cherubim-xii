# Modelo de seguridad

Este documento describe el prototipo CHX-000 conservado. El coordinador operativo de
CHX-001 usa autoridad firmada y cancelación persistente según GENESIS_ARCHITECTURE.md;
las concesiones simples de Kernel no pueden autorizar el nuevo ejecutor.

La frontera actual es un proceso local invocado por su propietario. `identify` valida
pertenencia al registro, no autentica personas o procesos remotos. No existe API de red.

Una política permite una acción únicamente si la identidad existe, el agente está
listo, no hay suspensión global, el permiso está en la lista conocida y en su contrato,
y el llamador local humano de confianza proporciona una concesión explícita.
Nunca pasar concesiones provenientes de modelos o entradas no confiables. Las
concesiones no son tokens firmados ni un mecanismo de autenticación implementado.
Los permisos declarados no representan capacidades de ejecución instaladas.

Se auditan decisiones de política, transiciones válidas e inválidas de identidades
conocidas, propuestas válidas o rechazadas, diagnóstico y suspensión. Una identidad
inválida lanzada directamente a `identify`/`state`/`transition` se rechaza sin evento.
Solo se guardan categorías y razones fijas, nunca objetivos ni contenido de mensajes.
Los fallos de auditoría impiden autorización y cambios ordinarios. La suspensión se
aplica primero y después intenta auditar, propagando el error si no puede escribir.

JSONL no ofrece integridad criptográfica, rotación, bloqueo multiproceso ni resistencia
a manipulación por el propietario del equipo. Los permisos POSIX de creación no
equivalen a ACL de Windows: proteger el directorio mediante permisos del sistema.
No usar esta auditoría como garantía de cumplimiento o almacenamiento de secretos.

El repositorio y los manifiestos impiden publicación npm accidental (`private: true`).
No hay despliegues, cron, servicios, modelos conectados, envío de mensajes ni pagos.
Las interfaces futuras deberán verificar identidad, permisos, cancelación y auditoría
antes de introducir efectos externos. El registro y listas de estados son inmutables.
