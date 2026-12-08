import {randomBytes,scryptSync,createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {canonical,digest,fingerprint,type Signed} from '../genesis/model.js';
import {SQLiteStore} from '../persistence/store.js';
import {IntegrityStore,type IntegrityPoint} from '../persistence/integrity.js';
import {verifySnapshot,type SnapshotBundle,type SnapshotCheckpoint} from './verify.js';
type Signer=<T>(payload:T)=>Signed<T>;
interface Envelope {schema:'CHX009R-ENCRYPTED-1';kdf:'scrypt-N16384-r8-p1';cipher:'aes-256-gcm';salt:string;iv:string;tag:string;ciphertext:string}
const header={schema:'CHX009R-ENCRYPTED-1',kdf:'scrypt-N16384-r8-p1',cipher:'aes-256-gcm'} as const;
function credential(passphrase:string){if(typeof passphrase!=='string'||passphrase.length<24||passphrase.length>256)throw new Error('Credencial de respaldo insuficiente');}
export async function encryptedBackup(store:IntegrityStore,configuration:Record<string,unknown>,passphrase:string,signer:Signer,root:string,evidence:readonly {name:string;content:Uint8Array}[]=[]){
 credential(passphrase);if(!(store.base instanceof SQLiteStore)||store.context!==fingerprint(root))throw new Error('Solo snapshot SQLite propio y raíz confiable');
 if(Object.keys(configuration).some(k=>!['rootPublic','humanPublic','certificate'].includes(k)))throw new Error('No incluir secretos de configuración');
 const rows=await store.base.snapshotDocuments(rows=>store.checkSnapshotRows(rows));
 const points:IntegrityPoint[]=rows.map(r=>({context:store.context,documentId:r.id,revision:r.revision,stateHash:digest(r.state)}));
 const payload:SnapshotBundle={schema:'CHX009R-BACKUP-1',context:store.context,documents:rows.map(r=>({...r,sha256:digest(r.state)})),configuration,points,budgetBlocked:true,additionalInferenceTokens:0,evidenceFiles:evidence.map(f=>({name:f.name,sha256:createHash('sha256').update(f.content).digest('hex'),base64:Buffer.from(f.content).toString('base64')}))};
 const signed=signer(payload),checkpoint=signer<SnapshotCheckpoint>({schema:'CHX009R-CHECKPOINT-1',context:store.context,snapshotHash:digest(payload),points,budgetBlocked:true});verifySnapshot(signed,checkpoint,root);
 const plaintext=Buffer.from(JSON.stringify(signed));if(plaintext.length>8_000_000)throw new Error('Respaldo supera límite local');
 const salt=randomBytes(32),iv=randomBytes(12),key=scryptSync(passphrase,salt,32,{N:16384,r:8,p:1,maxmem:64*1024*1024});
 try{const cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(canonical(header)));const ciphertext=Buffer.concat([cipher.update(plaintext),cipher.final()]);const envelope:Envelope={...header,salt:salt.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};return{encrypted:Buffer.from(JSON.stringify(envelope)),checkpoint};}finally{key.fill(0);plaintext.fill(0);}
}
export async function isolatedRestore(encrypted:Uint8Array,passphrase:string,destination:string,root:string,checkpoint:Signed<SnapshotCheckpoint>){
 credential(passphrase);if(encrypted.byteLength>12_000_000)throw new Error('Respaldo excede tamaño permitido');
 const envelope=JSON.parse(Buffer.from(encrypted).toString('utf8')) as Envelope;
 if(envelope.schema!==header.schema||envelope.kdf!==header.kdf||envelope.cipher!==header.cipher)throw new Error('Formato cifrado no permitido');
 const salt=Buffer.from(envelope.salt,'base64'),iv=Buffer.from(envelope.iv,'base64'),tag=Buffer.from(envelope.tag,'base64');if(salt.length!==32||iv.length!==12||tag.length!==16)throw new Error('Parámetros cifrados inválidos');
 const key=scryptSync(passphrase,salt,32,{N:16384,r:8,p:1,maxmem:64*1024*1024});let plaintext:Buffer;
 try{const decipher=createDecipheriv('aes-256-gcm',key,iv);decipher.setAAD(Buffer.from(canonical(header)));decipher.setAuthTag(tag);plaintext=Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext,'base64')),decipher.final()]);}finally{key.fill(0);}
 let bundle:Signed<SnapshotBundle>;try{bundle=JSON.parse(plaintext.toString('utf8')) as Signed<SnapshotBundle>;}finally{plaintext.fill(0);}
 const verification=verifySnapshot(bundle,checkpoint,root);
 const target=resolve(destination),allowed=resolve('var')+sep;if(!target.startsWith(allowed)||existsSync(target))throw new Error('Restaurar solo en directorio aislado nuevo bajo var');
 mkdirSync(target,{recursive:true});const references=join(target,'integrity-reference');mkdirSync(references);writeFileSync(join(references,'RESTORE_QUARANTINE'),'No autoriza operación\n',{flag:'wx'});writeFileSync(join(target,'RESTORE_QUARANTINE.json'),JSON.stringify({schema:1,blocked:true,snapshotHash:verification.snapshotHash})+'\n',{flag:'wx'});
 const raw=new SQLiteStore(join(target,'console.sqlite')),store=new IntegrityStore(raw,references,fingerprint(root));
 try{
  await raw.restoreDocuments(bundle.payload.documents);
  for(const point of checkpoint.payload.points)await store.adoptForIsolatedRestore(point.documentId,point);
  for(const d of bundle.payload.documents){const restored=await store.read(d.id);if(!restored||digest(restored.state)!==d.sha256||restored.revision!==d.revision)throw new Error('Restauración no conserva datos');}
  writeFileSync(join(target,'public.json'),JSON.stringify(bundle.payload.configuration)+'\n',{flag:'wx'});
  if(bundle.payload.evidenceFiles?.length){mkdirSync(join(target,'evidence'));for(const f of bundle.payload.evidenceFiles)writeFileSync(join(target,'evidence',f.name),Buffer.from(f.base64,'base64'),{flag:'wx'});}
  return{...verification,directory:target,quarantined:true,budgetBlocked:true,privateKeysRestored:false};
 }finally{await store.close();}
}
