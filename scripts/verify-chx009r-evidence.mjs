// Lectura offline: no ejecuta experimentos, proveedores, motores ni servicios.
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {verifySigned} from '../dist/src/genesis/model.js';
import {verifyAccountingEvidence} from '../dist/src/resilience/verify.js';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const base='docs/evidence/';
try{
 const root=readFileSync(base+'ACCOUNTING_ROOT.public.pem','utf8');
 const accounting=verifyAccountingEvidence(json(base+'ACCOUNTING-0001.json'),root,json(base+'ACCOUNTING_REFERENCE.json'));
 const adversarial=json(base+'ADVERSARIAL-0001.json');verifySigned(adversarial,root);
 if(adversarial.payload.schema!=='CHX009R-ADVERSARIAL-1'||adversarial.payload.mutationsRejected!==6||!adversarial.payload.wrongSignerRejected||!adversarial.payload.missingResultRejected||adversarial.payload.realModelCalls!==0)throw new Error('Recibo adversarial incompleto');
 const restore=json(base+'RESTORE-0001.json');verifySigned(restore,readFileSync(base+'RESTORE_ROOT.public.pem','utf8'));
 for(const flag of ['controlled','isolated','integrityVerified','wrongCredentialRejected','tamperingRejected','wrongHashRejected','oldBackupRejected','budgetBlocked','revocationPreserved'])if(restore.payload[flag]!==true)throw new Error('Restauración incompleta: '+flag);
 if(restore.payload.schema!=='CHX009R-RESTORE-EVIDENCE-1'||restore.payload.privateKeysRestored!==false||restore.payload.modelCalls!==0||restore.payload.additionalRuntimeTokens!==0||restore.payload.unknownHeldUnits!==40)throw new Error('Recibo de restauración incompatible');
 const current=['CHX009R_MERGE_SOURCE_MANIFEST.json','CHX009R_CLOSURE_SOURCE_MANIFEST.json','CHX009R_SOURCE_MANIFEST.json'].find(name=>existsSync(base+name));if(!current)throw new Error('Manifiesto ausente');
 const manifest=json(base+current);
 if(manifest.schema!=='CHX009R-SOURCES-1'||!manifest.files?.length)throw new Error('Manifiesto ausente');
 const inventory=execFileSync('git',['ls-files','-z','--','src','tests','scripts','docs','AGENTS.md','README.md','CONSTITUTION.md','package.json','package-lock.json','DEVELOPMENT_CHECKPOINT.json','.gitattributes'],{encoding:'utf8',windowsHide:true}).split('\0').filter(p=>p&&p!==base+current).sort();
 if(JSON.stringify(manifest.files.map(f=>f.path).sort())!==JSON.stringify(inventory))throw new Error('Inventario de fuentes incompleto, duplicado o sustituido respecto de Git confiable');
 for(const f of manifest.files){if(f.path.split('/').includes('..')||(!/^(src|tests|scripts|docs)\/[a-zA-Z0-9_./-]+$/.test(f.path)&&!['AGENTS.md','README.md','CONSTITUTION.md','package.json','package-lock.json','DEVELOPMENT_CHECKPOINT.json','.gitattributes'].includes(f.path)))throw new Error('Ruta no permitida');const raw=readFileSync(f.path),bytes=f.normalizedLF?Buffer.from(raw.toString('utf8').replace(/\r\n/g,'\n')):raw;if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw new Error('Fuente alterada: '+f.path);}
 const histories=current==='CHX009R_SOURCE_MANIFEST.json'?[]:[['24d23d1ec89b3981a7795eb488038cba6a94642f',base+'CHX009R_SOURCE_MANIFEST.json']];
 if(current==='CHX009R_MERGE_SOURCE_MANIFEST.json')histories.push(['ec63b03c8d07ff1eb093f2b5cc14c285b2faf929',base+'CHX009R_CLOSURE_SOURCE_MANIFEST.json']);
 const latest=histories.at(-1);if(latest&&(manifest.referenceHead!==latest[0]||manifest.historicalManifest!==latest[1]))throw new Error('Referencia histórica incompatible');
 const historicalManifests=[];let historicalSourceFiles=0;
 for(const[historical,path]of histories){
  const original=execFileSync('git',['show',historical+':'+path],{maxBuffer:2_000_000,windowsHide:true});
  if(!original.equals(readFileSync(path)))throw new Error('Manifiesto histórico sustituido');
  const old=JSON.parse(original.toString('utf8'));
  if(old.schema!=='CHX009R-SOURCES-1'||!Array.isArray(old.files)||!old.files.length)throw new Error('Historia incompleta');
  const batch=execFileSync('git',['cat-file','--batch'],{input:old.files.map(f=>historical+':'+f.path).join('\n')+'\n',maxBuffer:64_000_000,windowsHide:true});let offset=0;
  for(const f of old.files){const end=batch.indexOf(10,offset),header=batch.subarray(offset,end).toString('utf8'),match=/^[a-f0-9]{40} blob ([0-9]+)$/.exec(header);if(!match)throw new Error('Fuente histórica ausente');const length=Number(match[1]),bytes=batch.subarray(end+1,end+1+length);if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw new Error('Hash histórico incompatible: '+f.path);offset=end+length+2;}
  if(offset!==batch.length)throw new Error('Inventario histórico incompleto');historicalSourceFiles+=old.files.length;historicalManifests.push({commit:historical,files:old.files.length});
 }
 console.log(JSON.stringify({verified:true,accounting,restoreDocuments:restore.payload.documents,sourceFiles:manifest.files.length,historicalSourceFiles,historicalManifests,realModelCalls:0,trust:'fixtures públicos y Git local confiable; contrastar huellas por canal independiente; firmas no prueban por sí solas ejecución de tests'}));
}catch(error){console.error('CHX009R: evidencia rechazada:',error.message);process.exitCode=1;}
