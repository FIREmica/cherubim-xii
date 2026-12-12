import {existsSync,mkdirSync,openSync,writeFileSync,fsyncSync,closeSync,renameSync,readFileSync,lstatSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {digest} from '../genesis/model.js';
import {isSQLiteStoreInstance,readSQLiteDocument,type DocumentStore,type Versioned,type GuardedChange} from './store.js';
export interface IntegrityPoint {context:string;documentId:string;revision:number;stateHash:string}
interface Reference {schema:1;context:string;documentId:string;committed:IntegrityPoint|null;prepared:{before:IntegrityPoint|null;after:IntegrityPoint}|null;checksum:string}
export type Boundary='prepared'|'database-committed'|'reference-committed';
export type ReadonlyInspection<T> =
 | {status:'consistent';trustBoundary:'structural-only';integrity:'unverified';revision:number;state:T;stateHash:string;reference:IntegrityPoint}
 | {status:'indeterminate';trustBoundary:'structural-only';integrity:'unknown';reason:'prepared-transaction'|'reference-changed';revision:number|null}
 | {status:'unknown';trustBoundary:'structural-only';integrity:'unknown';reason:'unsupported-base'|'restore-quarantine'|'missing-reference'|'missing-document'|'invalid-reference'|'unsafe-reference'|'reference-mismatch'|'read-failed';revision:number|null};
const readonlyInspectors=new WeakMap<object,(id:string)=>Promise<ReadonlyInspection<unknown>>>();
export function isIntegrityStoreInstance(value:unknown):value is IntegrityStore{return typeof value==='object'&&value!==null&&readonlyInspectors.has(value);}
export async function inspectIntegrityDocument<T=unknown>(store:unknown,id:string):Promise<ReadonlyInspection<T>>{
 if(!isIntegrityStoreInstance(store))return{status:'unknown',trustBoundary:'structural-only',integrity:'unknown',reason:'unsupported-base',revision:null};
 try{return await readonlyInspectors.get(store)!(id) as ReadonlyInspection<T>;}catch{return{status:'unknown',trustBoundary:'structural-only',integrity:'unknown',reason:'read-failed',revision:null};}
}
const equal=(a:unknown,b:unknown)=>digest(a)===digest(b);
function point<T>(context:string,id:string,row:Versioned<T>|undefined):IntegrityPoint|null{return row?{context,documentId:id,revision:row.revision,stateHash:digest(row.state)}:null;}
export class IntegrityStore implements DocumentStore {
 private readonly quarantined:boolean;
 constructor(readonly base:DocumentStore,readonly directory:string,readonly context:string,private readonly fault?:(boundary:Boundary)=>void){this.quarantined=existsSync(join(directory,'RESTORE_QUARANTINE'));if(!base.inspect)throw new Error('Se requiere lectura transaccional para integridad');if(!/^[a-f0-9]{64}$/.test(context))throw new Error('Contexto de integridad inválido');readonlyInspectors.set(this,this.inspectReadonlyInternal.bind(this));}
 private file(id:string){return join(this.directory,digest(id)+'.json');}
 private inspectionReference(id:string):{bytes:Buffer;reference:Reference}|null{
  const absent=(error:unknown)=>!!error&&typeof error==='object'&&'code'in error&&(error as NodeJS.ErrnoException).code==='ENOENT';
  let directoryStat;try{directoryStat=lstatSync(this.directory,{bigint:true});}catch(error){if(absent(error))return null;throw error;}
  if(directoryStat.isSymbolicLink()||!directoryStat.isDirectory())throw Error('unsafe-reference');
  const file=this.file(id);let before;try{before=lstatSync(file,{bigint:true});}catch(error){if(absent(error))return null;throw error;}
  if(before.isSymbolicLink()||!before.isFile())throw Error('unsafe-reference');
  const bytes=readFileSync(file),after=lstatSync(file,{bigint:true});
  if(after.isSymbolicLink()||!after.isFile()||before.dev!==after.dev||before.ino!==after.ino||before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error('unstable-reference');
  const raw=JSON.parse(bytes.toString('utf8')) as unknown;
  const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
  const keys=(value:Record<string,unknown>,expected:string[])=>Object.keys(value).sort().join(',')===[...expected].sort().join(',');
  const hash=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
  const validPoint=(value:unknown):value is IntegrityPoint=>object(value)&&keys(value,['context','documentId','revision','stateHash'])&&value.context===this.context&&value.documentId===id&&Number.isSafeInteger(value.revision)&&(value.revision as number)>=1&&hash(value.stateHash);
  if(!object(raw)||!keys(raw,['schema','context','documentId','committed','prepared','checksum'])||raw.schema!==1||raw.context!==this.context||raw.documentId!==id||!hash(raw.checksum))throw Error('invalid-reference');
  const{checksum,...body}=raw;if(checksum!==digest(body))throw Error('invalid-reference');
  const committed=raw.committed===null?null:validPoint(raw.committed)?raw.committed:undefined;
  if(committed===undefined)throw Error('invalid-reference');
  let prepared:Reference['prepared']=null;
  if(raw.prepared!==null){
   if(!object(raw.prepared)||!keys(raw.prepared,['before','after']))throw Error('invalid-reference');
   const beforePoint=raw.prepared.before===null?null:validPoint(raw.prepared.before)?raw.prepared.before:undefined,afterPoint=raw.prepared.after;
   if(beforePoint===undefined||!validPoint(afterPoint)||!equal(beforePoint,committed)||afterPoint.revision!==(committed?.revision??0)+1)throw Error('invalid-reference');
   prepared={before:beforePoint,after:afterPoint};
  }
  return{bytes,reference:{schema:1,context:this.context,documentId:id,committed,prepared,checksum:raw.checksum}};
 }
 private async inspectReadonlyInternal(id:string):Promise<ReadonlyInspection<unknown>>{
  const unknown=(reason:Extract<ReadonlyInspection<unknown>,{status:'unknown'}>['reason'],revision:number|null=null):ReadonlyInspection<unknown>=>({status:'unknown',trustBoundary:'structural-only',integrity:'unknown',reason,revision});
  try{
   if(!isSQLiteStoreInstance(this.base))return unknown('unsupported-base');
   if(this.quarantined||existsSync(join(this.directory,'RESTORE_QUARANTINE')))return unknown('restore-quarantine');
   let first:{bytes:Buffer;reference:Reference}|null;try{first=this.inspectionReference(id);}catch(error){const message=error instanceof Error?error.message:'';if(message==='unstable-reference')return{status:'indeterminate',trustBoundary:'structural-only',integrity:'unknown',reason:'reference-changed',revision:null};return unknown(message==='unsafe-reference'?'unsafe-reference':'invalid-reference');}
   if(!first)return unknown('missing-reference');
   if(first.reference.prepared)return{status:'indeterminate',trustBoundary:'structural-only',integrity:'unknown',reason:'prepared-transaction',revision:null};
   const row=await readSQLiteDocument(this.base,id);
   let second:{bytes:Buffer;reference:Reference}|null;try{second=this.inspectionReference(id);}catch(error){const message=error instanceof Error?error.message:'';return message==='unstable-reference'?{status:'indeterminate',trustBoundary:'structural-only',integrity:'unknown',reason:'reference-changed',revision:row?.revision??null}:unknown(message==='unsafe-reference'?'unsafe-reference':'invalid-reference',row?.revision??null);}
   if(!second)return unknown('missing-reference',row?.revision??null);
   if(!first.bytes.equals(second.bytes)||second.reference.prepared)return{status:'indeterminate',trustBoundary:'structural-only',integrity:'unknown',reason:second.reference.prepared?'prepared-transaction':'reference-changed',revision:row?.revision??null};
   if(!row)return unknown('missing-document');
   const current=point(this.context,id,row);
   if(!current||!second.reference.committed||!equal(current,second.reference.committed))return unknown('reference-mismatch',row.revision);
   return{status:'consistent',trustBoundary:'structural-only',integrity:'unverified',revision:row.revision,state:structuredClone(row.state),stateHash:current.stateHash,reference:structuredClone(second.reference.committed)};
  }catch{return unknown('read-failed');}
 }
 async inspectReadonly<T=unknown>(id:string):Promise<ReadonlyInspection<T>>{return inspectIntegrityDocument<T>(this,id);}
 private readReference(id:string):Reference|undefined{
  const file=this.file(id);if(!existsSync(file))return undefined;if(lstatSync(file).isSymbolicLink())throw new Error('Referencia indirecta');
  const r=JSON.parse(readFileSync(file,'utf8')) as Reference;const{checksum,...body}=r;
  if(r.schema!==1||r.context!==this.context||r.documentId!==id||checksum!==digest(body))throw new Error('Referencia de integridad alterada');
  for(const p of [r.committed,r.prepared?.before,r.prepared?.after])if(p&&(p.context!==this.context||p.documentId!==id||!Number.isSafeInteger(p.revision)||p.revision<1||!/^[a-f0-9]{64}$/.test(p.stateHash)))throw new Error('Punto de integridad inválido');
  if(r.prepared&&(!equal(r.prepared.before,r.committed)||r.prepared.after.revision!==(r.committed?.revision??0)+1))throw new Error('Preparación inválida');return r;
 }
 private writeReference(r:Omit<Reference,'checksum'>){
  mkdirSync(this.directory,{recursive:true});if(lstatSync(this.directory).isSymbolicLink())throw new Error('Directorio de referencias indirecto');
  const file=this.file(r.documentId),temporary=file+'.'+randomUUID()+'.tmp',fd=openSync(temporary,'wx',0o600);
  try{writeFileSync(fd,JSON.stringify({...r,checksum:digest(r)})+'\n');fsyncSync(fd);}finally{closeSync(fd);}renameSync(temporary,file);
 }
 private recover<T>(id:string,row:Versioned<T>|undefined):IntegrityPoint|null{
  const p=point(this.context,id,row),r=this.readReference(id);
  if(!r){if(row)throw new Error('Referencia independiente ausente; operación bloqueada');return null;}
  if(r.prepared){
   if(equal(p,r.prepared.after)){this.writeReference({schema:1,context:this.context,documentId:id,committed:p,prepared:null});return p;}
   if(equal(p,r.prepared.before)){this.writeReference({schema:1,context:this.context,documentId:id,committed:p,prepared:null});return p;}
   throw new Error('Interrupción con estado no conciliable');
  }
  if(!equal(p,r.committed))throw new Error('Rollback, sustitución o revisión no anclada');return p;
 }
 async read<T>(id:string):Promise<Versioned<T>|undefined>{
  if(id==='console-security')return this.base.read<T>(id);
  return this.base.inspect!<T,Versioned<T>|undefined>(id,row=>{this.recover(id,row);return row;});
 }
 async inspect<T,R>(id:string,read:(row:Versioned<T>|undefined)=>R|Promise<R>):Promise<R>{return this.base.inspect!<T,R>(id,row=>{this.recover(id,row);return read(row);});}
 async transact<T,R>(id:string,change:(row:Versioned<T>|undefined)=>{state:T;result:R}|Promise<{state:T;result:R}>):Promise<R>{
  if(this.quarantined)throw new Error('Restauración en cuarentena; no autoriza operación');
  if(id==='console-security')return this.base.transact(id,change);
  try{
   const result=await this.base.transact<T,R>(id,async row=>{
    const before=this.recover(id,row),next=await change(row),after=point(this.context,id,{revision:(row?.revision??0)+1,state:next.state})!;
    this.writeReference({schema:1,context:this.context,documentId:id,committed:before,prepared:{before,after}});this.fault?.('prepared');return next;
   });
   this.fault?.('database-committed');await this.base.inspect!<T,void>(id,row=>{this.recover(id,row);});this.fault?.('reference-committed');return result;
  }catch(error){
   // No repetir efectos. Conciliar únicamente el punto preparado bajo el bloqueo SQL.
   try{await this.base.inspect!<T,void>(id,row=>{this.recover(id,row);});}catch{/* Conservar bloqueo y referencia para investigación. */}
   throw error;
  }
 }
 // Verify both anchors while their database locks are held; only the
 // target is written, so the existing prepared/committed recovery protocol
 // remains a single-document protocol.
 async transactGuarded<T,G,R>(id:string,guardId:string,change:GuardedChange<T,G,R>,additionalIds:readonly string[]=[]):Promise<R>{
  if(this.quarantined||existsSync(join(this.directory,'RESTORE_QUARANTINE'))||!this.base.transactGuarded||id===guardId||[id,guardId,...additionalIds].includes('console-security'))throw Error('Guarded transaction unavailable');
  try{
   const result=await this.base.transactGuarded<T,G,R>(id,guardId,async(row,guard,additional)=>{
    const before=this.recover(id,row);this.recover(guardId,guard);for(const key of additionalIds)this.recover(key,additional[key]);
    const next=await change(row,guard,additional),after=point(this.context,id,{revision:(row?.revision??0)+1,state:next.state})!;
    this.writeReference({schema:1,context:this.context,documentId:id,committed:before,prepared:{before,after}});this.fault?.('prepared');return next;
   },additionalIds);
   this.fault?.('database-committed');await this.base.inspect!<T,void>(id,row=>{this.recover(id,row);});this.fault?.('reference-committed');return result;
  }catch(error){try{await this.base.inspect!<T,void>(id,row=>{this.recover(id,row);});}catch{/* Fail closed. */}throw error;}
 }
 checkSnapshotRows(rows:{id:string;revision:number;state:unknown}[]){
  for(const row of rows)if(row.id!=='console-security')this.recover(row.id,{revision:row.revision,state:row.state});
  if(existsSync(this.directory))for(const name of readdirSync(this.directory).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){const r=JSON.parse(readFileSync(join(this.directory,name),'utf8')) as Reference;if(!rows.some(row=>row.id===r.documentId))this.recover(r.documentId,undefined);}
 }
 async reference(id:string):Promise<IntegrityPoint>{return this.base.inspect!<unknown,IntegrityPoint>(id,row=>{const p=this.recover(id,row);if(!p)throw new Error('Documento inexistente');return p;});}
 async adoptForIsolatedRestore(id:string,expected:IntegrityPoint):Promise<void>{
  if(existsSync(this.file(id)))throw new Error('No sustituir referencias existentes');
  await this.base.inspect!<unknown,void>(id,row=>{if(!equal(expected,point(this.context,id,row)))throw new Error('Restauración no coincide con mínimo externo');this.writeReference({schema:1,context:this.context,documentId:id,committed:expected,prepared:null});});
 }
 async close(){await this.base.close();}
}
export function defaultReferenceDirectory(context:string){return resolve('var','integrity-references',context);}
