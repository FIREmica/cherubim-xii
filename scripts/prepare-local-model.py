from pathlib import Path
import json,urllib.request,hashlib,zipfile,shutil
root=Path(__file__).resolve().parents[1]
target=root/'var'/'consciencia-runtime'
target.mkdir(parents=True,exist_ok=True)
if shutil.disk_usage(target).free < 1500000000: raise RuntimeError('Menos de 1.5 GB libres; no descargar')
request=urllib.request.Request('https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=5',headers={'User-Agent':'CHERUBIM-XII/CHX-003'})
releases=json.load(urllib.request.urlopen(request,timeout=40))
chosen=next(((r,a) for r in releases for a in r['assets'] if a['name'].endswith('-bin-win-cpu-x64.zip') and not r.get('draft')),None)
if not chosen: raise RuntimeError('No se encontro binario CPU oficial en las cinco versiones recientes')
release,asset=chosen
expected=asset.get('digest','')
if not expected.startswith('sha256:'): raise RuntimeError('Release sin digest SHA256: no ejecutar')
if asset['size']>150000000: raise RuntimeError('Binario excede limite de descarga')
model_url='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf'
files=[(asset['browser_download_url'],target/'runtime.zip',expected.split(':',1)[1],asset['size']),(model_url,target/'qwen2.5-0.5b-instruct-q4_k_m.gguf','74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db',491400032)]
receipt={'source':'official release and official Qwen repository','runtimeTag':release['tag_name'],'runtimeCommit':release['target_commitish'],'files':[]}
for url,path,sha,size in files:
    if not path.exists():
        partial=path.with_suffix(path.suffix+'.partial')
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'CHERUBIM-XII/CHX-003'}),timeout=120) as response,partial.open('wb') as output:
            count=0
            while True:
                block=response.read(1024*1024)
                if not block: break
                count+=len(block)
                if count>size+1024: raise RuntimeError('Tamano remoto inesperado')
                output.write(block)
        partial.replace(path)
    actual=hashlib.file_digest(path.open('rb'),'sha256').hexdigest()
    if actual!=sha or path.stat().st_size!=size: raise RuntimeError('Hash o tamano invalido: '+path.name)
    receipt['files'].append({'name':path.name,'source':url,'bytes':size,'sha256':actual})
    print(json.dumps({'verifiedFile':path.name,'bytes':size,'sha256':actual}),flush=True)
binary=target/'bin'
if not binary.exists():
    with zipfile.ZipFile(target/'runtime.zip') as archive:
        for item in archive.infolist():
            resolved=(binary/item.filename).resolve()
            if not resolved.is_relative_to(binary.resolve()): raise RuntimeError('Zip fuera de destino')
        archive.extractall(binary)
(target/'download-receipt.json').write_text(json.dumps(receipt,indent=2)+chr(10),encoding='utf-8')
print(json.dumps({'runtimeTag':release['tag_name'],'servers':[str(p.relative_to(root)) for p in binary.rglob('llama-server.exe')]}),flush=True)
