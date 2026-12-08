// Lectura offline: no ejecuta experimentos, proveedores, motores ni servicios.
import {readFileSync} from 'node:fs';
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
 const manifest=json(base+'CHX009R_SOURCE_MANIFEST.json');
 if(manifest.schema!=='CHX009R-SOURCES-1'||!manifest.files?.length)throw new Error('Manifiesto ausente');
 const inventory=execFileSync('git',['ls-files','-z','--','src','tests','scripts','docs','AGENTS.md','README.md','CONSTITUTION.md','package.json','package-lock.json','DEVELOPMENT_CHECKPOINT.json','.gitattributes'],{encoding:'utf8',windowsHide:true}).split('\0').filter(p=>p&&p!==base+'CHX009R_SOURCE_MANIFEST.json').sort();
 if(JSON.stringify(manifest.files.map(f=>f.path).sort())!==JSON.stringify(inventory))throw new Error('Inventario de fuentes incompleto, duplicado o sustituido respecto de Git confiable');
 for(const f of manifest.files){if(f.path.split('/').includes('..')||(!/^(src|tests|scripts|docs)\/[a-zA-Z0-9_./-]+$/.test(f.path)&&!['AGENTS.md','README.md','CONSTITUTION.md','package.json','package-lock.json','DEVELOPMENT_CHECKPOINT.json','.gitattributes'].includes(f.path)))throw new Error('Ruta no permitida');const raw=readFileSync(f.path),bytes=f.normalizedLF?Buffer.from(raw.toString('utf8').replace(/\r\n/g,'\n')):raw;if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw new Error('Fuente alterada: '+f.path);}
 console.log(JSON.stringify({verified:true,accounting,restoreDocuments:restore.payload.documents,sourceFiles:manifest.files.length,realModelCalls:0,trust:'fixtures públicos; contrastar huellas por canal independiente; firmas no prueban por sí solas ejecución de tests'}));
}catch(error){console.error('CHX009R: evidencia rechazada:',error.message);process.exitCode=1;}
