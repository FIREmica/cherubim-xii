> CHX-008-R: nuevas inferencias bloqueadas por consumo histórico sin conciliar.
> Los procedimientos de inferencia inferiores son históricos; no ejecutarlos.
> Solo se autoriza verificación Windows offline con scripts/verify-windows-runtime.py.

# Conexion local supervisada

Backend probado: llama.cpp CPU portable + Qwen2.5-0.5B-Instruct Q4_K_M. Solo127.0.0.1,
sin claves de proveedor ni cobro por API. Utiliza CPU, RAM, disco y electricidad;
no significa recursos fisicos gratis. Descargas de esta prueba: unos517MB en total.
Se conserva todo en var/, excluido de Git.

Fuentes: https://github.com/ggml-org/llama.cpp/releases y
https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF.
El preparador obtiene una release CPU oficial con digest SHA256 y verifica tambien
el archivo del modelo fijado. No instala servicios, no cambia PATH ni configuracion
global. El archivo publico firmado conserva la version realmente usada.

Ollama es compatible con el puerto11434 mediante /api/chat, stream=false y format
JSON schema, usando prompt_eval_count/eval_count reales:
https://docs.ollama.com/api/chat. Su contrato se probo con transporte falso, no una
instancia real. No confundir esa prueba con la conexion llama.cpp observada.

El adaptador local compatible usa /v1/chat/completions con response_format estricto,
sin tools y sin redirecciones. Solo acepta loopback en11434/11435. Una API remota no
se habilita editando una URL: haria falta nueva politica, implementacion revisada,
seleccion de cuenta y presupuesto expreso.

## Operacion

La demostracion ya completada no debe reiniciarse. Verificar evidencia offline:
npm run consciencia:verify -- docs/evidence/CONSCIENCIA-0001.json docs/evidence/CONSCIENCIA_ROOT.public.pem 11

Para un ensayo nuevo autorizado, elegir directorio vacio bajo var y revisar limites:
npm run consciencia:live -- var/consciencia-nueva-prueba

Ese comando prepara claves nuevas desechables, arranca backend temporal, limita a
tres llamadas sinteticas y lo cierra. No usar una carpeta existente ni desactivar
guardas para reintentar una llamada incierta. No se ejecuta en npm run verify.

No hay recomendacion de mantener este modelo residente en este equipo (8GB RAM,
aproximadamente2GB libres al inspeccionar). No se instala Ollama en segundo plano.
