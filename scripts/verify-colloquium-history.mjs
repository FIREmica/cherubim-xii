// Lectura acotada de cuatro pilotos. No abre vaults ni escribe SQL/referencias.
import {readFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {digest,fingerprint,verifySigned} from '../dist/src/genesis/model.js';
import {verifyAccounting} from '../dist/src/conscience/accounting.js';
const base='0fe769dadbaecd7db53f8c3fca6c79e76e1ccd34',directory=resolve('var/console-colloquium-live'),path=join(directory,'console.sqlite');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
try{
 const pilots=[];for(let n=1;n<=4;n++){const id=String(n).padStart(4,'0'),file=`docs/evidence/COLLOQUIUM-${id}-OBSERVED.json`,raw=readFileSync(file),original=execFileSync('git',['show',base+':'+file],{maxBuffer:2_000_000,windowsHide:true});if(!raw.equals(original))throw new Error('Evidencia histórica alterada: '+id);const o=JSON.parse(raw.toString('utf8'));pilots.push({id:'chx009t-live-pilot'+(n===1?'':'-'+id),stateHash:o.stateHash,receiptHash:o.receiptHash,status:n===4?'rejected':'completed',knownTokens:o.knownTokens,heldTokens:o.heldTokens,evidenceSha256:sha(raw)});}
 if(pilots.reduce((n,p)=>n+p.knownTokens,0)!==3509||pilots.some(p=>p.heldTokens!==0))throw new Error('Totales históricos incompatibles');
 let localLedgersVerified=0,databaseUnchanged=null;
 if(existsSync(path)){
  const before=sha(readFileSync(path)),config=JSON.parse(readFileSync(join(directory,'public.json'),'utf8')),db=new DatabaseSync(path,{readOnly:true});
  try{db.exec('BEGIN');for(const p of pilots){const row=db.prepare('SELECT revision,body FROM documents WHERE id=?').get(p.id);if(!row)throw new Error('Ledger histórico ausente');const s=JSON.parse(row.body),{stateHash,...projection}=s;if(stateHash!==digest(projection)||stateHash!==p.stateHash||!verifyAccounting(s))throw new Error('Ledger histórico alterado');verifySigned(s.grant,config.humanPublic);if(s.grant.payload.planHash!==digest(s.plan))throw new Error('Plan histórico no firmado');const calls=Object.values(s.calls);if(calls.length!==1)throw new Error('Llamadas históricas inesperadas');const c=calls[0];if(!c.usage||c.status!==p.status||c.usage.inputTokens+c.usage.outputTokens!==p.knownTokens||s.accounting.entries.at(-1).hash!==p.receiptHash)throw new Error('Recibo histórico incompatible');const r=JSON.parse(readFileSync(join(directory,'integrity-reference',digest(p.id)+'.json'),'utf8')),{checksum,...body}=r;if(checksum!==digest(body)||r.prepared!==null||r.context!==fingerprint(config.rootPublic)||r.documentId!==p.id||r.committed.revision!==row.revision||r.committed.stateHash!==digest(s))throw new Error('Referencia histórica incompatible');localLedgersVerified++;}if(db.prepare("SELECT id FROM documents WHERE id='chx009t-live-pilot-0005'").get())throw new Error('Piloto real 0005 ya tiene ledger: no declarar preparación sin ejecución');db.exec('COMMIT');}finally{db.close();}
  databaseUnchanged=sha(readFileSync(path))===before;if(!databaseUnchanged)throw new Error('La comprobación cambió la base');
 }
 console.log(JSON.stringify({schema:'COLLOQUIUM-0005-HISTORY-CHECK-1',referenceHead:base,pilots,totalKnownTokens:3509,heldTokens:0,archivedEvidenceVerified:4,localLedgersVerified,databaseUnchanged,pilot0004ExactCause:null,additionalModelCalls:0,pilot0005RealLedgerCreated:localLedgersVerified===4?false:null,trustLimit:'Raíz y referencias locales bajo custodia del mismo SO; observaciones no son recibos independientes del proveedor.'}));
}catch(error){console.error('Historia rechazada:',error.message);process.exitCode=1;}
