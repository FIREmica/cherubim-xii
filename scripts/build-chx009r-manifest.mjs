import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
// El manifiesto inicial es evidencia histórica: generar uno nuevo para este cierre.
const file='docs/evidence/CHX009R_MERGE_SOURCE_MANIFEST.json';
const roots=['AGENTS.md','README.md','CONSTITUTION.md','package.json','package-lock.json','DEVELOPMENT_CHECKPOINT.json','.gitattributes'];
const paths=execFileSync('git',['ls-files','-z','--',...roots,'src','tests','scripts','docs'],{encoding:'utf8',windowsHide:true}).split('\0').filter(p=>p&&p!==file).sort();
const files=paths.map(path=>{const attr=execFileSync('git',['check-attr','text','--',path],{encoding:'utf8',windowsHide:true}).trim();const normalizedLF=!attr.endsWith(': unset')&&!/\.(png|zip|jpg|webp)$/i.test(path);const raw=readFileSync(path),bytes=normalizedLF?Buffer.from(raw.toString('utf8').replace(/\r\n/g,'\n')):raw;return{path,normalizedLF,sha256:createHash('sha256').update(bytes).digest('hex')};});
writeFileSync(file,JSON.stringify({schema:'CHX009R-SOURCES-1',referenceHead:'ec63b03c8d07ff1eb093f2b5cc14c285b2faf929',historicalManifest:'docs/evidence/CHX009R_CLOSURE_SOURCE_MANIFEST.json',scope:'Continuidad tras fusion autorizada; conserva ambos manifiestos historicos y excluye solo este para evitar autorreferencia. Ejecutar despues de git add.',files},null,2)+'\n');console.log(JSON.stringify({manifest:file,files:files.length}));
