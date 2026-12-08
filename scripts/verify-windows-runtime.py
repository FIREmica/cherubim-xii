"""Verificación offline de integridad y --version; nunca carga un modelo."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
runtime = root / 'var' / 'consciencia-runtime'
receipt = json.loads((runtime / 'download-receipt.json').read_text(encoding='utf-8'))

def sha(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()

if sys.platform != 'win32':
    raise RuntimeError('Esta comprobación requiere Windows real')
files = []
for item in receipt['files']:
    if item['name'] not in ('runtime.zip', 'qwen2.5-0.5b-instruct-q4_k_m.gguf'):
        raise RuntimeError('Recibo fuera del alcance')
    path = runtime / item['name']
    actual = sha(path)
    if actual != item['sha256'] or path.stat().st_size != item['bytes']:
        raise RuntimeError('Integridad no coincide con el recibo local')
    files.append({'file': item['name'], 'sha256': actual, 'bytes': path.stat().st_size})
checked = 0
with zipfile.ZipFile(runtime / 'runtime.zip') as archive:
    for item in archive.infolist():
        if Path(item.filename).suffix.lower() not in ('.exe', '.dll'):
            continue
        relative = Path(item.filename)
        if relative.is_absolute() or '..' in relative.parts:
            raise RuntimeError('Ruta de archivo inválida')
        installed = runtime / 'bin' / relative
        if installed.is_symlink() or not installed.is_file():
            raise RuntimeError('Binario instalado ausente o indirecto')
        with archive.open(item) as source:
            expected = hashlib.file_digest(source, 'sha256').hexdigest()
        if sha(installed) != expected:
            raise RuntimeError('Binario extraído modificado')
        checked += 1
executable = runtime / 'bin' / 'llama-server.exe'
result = subprocess.run([str(executable), '--version'], capture_output=True, text=True,
                        timeout=10, creationflags=subprocess.CREATE_NO_WINDOW)
if result.returncode != 0:
    raise RuntimeError('El ejecutable Windows no inició correctamente')
print(json.dumps({'schema': 'CHX008R-WINDOWS-RUNTIME-1', 'platform': sys.platform,
                  'runtimeTag': receipt['runtimeTag'], 'files': files,
                  'installedNativeFilesVerified': checked,
                  'executableSha256': sha(executable), 'arguments': ['--version'],
                  'version': (result.stdout + result.stderr).strip(), 'exitCode': result.returncode,
                  'modelLoaded': False, 'inferenceCalls': 0, 'additionalInferenceTokens': 0,
                  'serverStarted': False, 'processStopped': True,
                  'provenanceLimit': 'Hashes comparados con recibo local y archivo; no revalidación remota del release.'}, indent=2))
