import { createHash, randomUUID } from 'node:crypto';
import { digest, fingerprint, verifySigned, type Signed } from '../genesis/model.js';
import { IntegrityStore } from '../persistence/integrity.js';
import { DEVELOPER_LANGUAGES,type DeveloperLanguage } from './catalog.js';
export { DEVELOPER_LANGUAGES };
export type { DeveloperLanguage };

type Severity = 'critico' | 'alto' | 'medio' | 'bajo';
interface Rule { id: string; label: string; severity: Severity; weight: number; need: string; pattern: RegExp; languages?: DeveloperLanguage[] }
export interface DeveloperFinding { rule: string; label: string; severity: Severity; line: number; excerpt: string; need: string }
export interface DeveloperScan {
  findings: DeveloperFinding[]; needs: string[]; counts: Record<Severity, number>;
  risk_level: 'alto' | 'medio' | 'bajo'; score: number; checks_total: number; line_count: number; summary: string;
}
export interface DeveloperScanRecord {
  id: string; organizationId: string; organizationName: string; fileName: string; language: DeveloperLanguage;
  sizeBytes: number; sourceHash: string; lineCount: number; checksTotal: number;
  findings: DeveloperFinding[]; needs: string[]; riskLevel: 'alto' | 'medio' | 'bajo'; score: number;
  summary: string; reportMarkdown: string; engineUsed: false; createdAt: number;
}
interface DeveloperEvent { id: string; at: number; nonce: string; previousHash: string | null; recordHash: string }
interface Registry { schema: 1; scans: Signed<DeveloperScanRecord>[]; events: Signed<DeveloperEvent>[] }
type Signer = <T>(payload: T) => Signed<T>;
const STORE_ID = 'eden-developer-scans';
const MAX_BYTES = 400000;
const MAX_RECORDS = 500;
const MAX_FINDINGS = 40;
const ORDER: Record<Severity, number> = { critico: 0, alto: 1, medio: 2, bajo: 3 };
const RULES: Rule[] = [
 {id:'secreto_expuesto',label:'Posible secreto escrito en el código',severity:'critico',weight:30,need:'Rotar cualquier credencial expuesta y moverla a un secreto del entorno antes de desplegar.',pattern:/(api[_-]?key|secret|passwd|password|token|access[_-]?key)\s*[:=]\s*['"\x60][^'"\x60\s]{8,}['"\x60]/i},
 {id:'clave_privada',label:'Clave privada incluida en el archivo',severity:'critico',weight:30,need:'Eliminar la clave privada del repositorio y revocar el par de claves.',pattern:/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/},
 {id:'clave_aws',label:'Identificador de acceso de AWS',severity:'critico',weight:30,need:'Revocar la clave de AWS y revisar su uso en los registros del proveedor.',pattern:/AKIA[0-9A-Z]{16}/},
 {id:'clave_modelo',label:'Clave de proveedor de modelos',severity:'critico',weight:30,need:'Revocar la clave del proveedor y sustituirla por un secreto del servidor.',pattern:/\bsk-[A-Za-z0-9_-]{16,}/},
 {id:'ejecucion_dinamica',label:'Ejecución dinámica de cadenas',severity:'alto',weight:15,need:'Sustituir la evaluación dinámica por lógica explícita y validada.',pattern:/\beval\s*\(|new\s+Function\s*\(/},
 {id:'sql_concatenado',label:'Consulta SQL construida por concatenación',severity:'alto',weight:15,need:'Usar consultas parametrizadas para toda entrada del usuario.',pattern:/(select|insert|update|delete)\b[^;\n]{0,120}(\+\s*[a-z_$]|\$\{)/i},
 {id:'procesos',label:'Ejecución de procesos del sistema',severity:'alto',weight:15,need:'Revisar la ejecución de procesos y restringir sus argumentos a valores permitidos.',pattern:/child_process|execSync|spawnSync|subprocess\.(run|call|Popen)/},
 {id:'http_inseguro',label:'Dirección HTTP sin cifrar',severity:'medio',weight:8,need:'Migrar las direcciones a HTTPS para evitar intercepción.',pattern:/["'\x60]http:\/\/(?!localhost|127\.0\.0\.1)/},
 {id:'html_sin_escapar',label:'HTML inyectado sin escapar',severity:'medio',weight:8,need:'Escapar o sanear el HTML antes de insertarlo en el documento.',pattern:/dangerouslySetInnerHTML|\.innerHTML\s*=/},
 {id:'catch_vacio',label:'Error capturado y silenciado',severity:'medio',weight:8,need:'Registrar o propagar los errores capturados en lugar de ignorarlos.',pattern:/catch\s*(\([^)]*\))?\s*\{\s*\}/},
 {id:'debugger',label:'Punto de depuración olvidado',severity:'medio',weight:8,need:'Retirar los puntos de depuración antes de publicar.',pattern:/\bdebugger\b/},
 {id:'entorno_cliente',label:'Variable de entorno leída desde el cliente',severity:'medio',weight:8,need:'Mover la lectura de variables de entorno al servidor; en el cliente quedarían expuestas.',pattern:/process\.env\.[A-Z][A-Z0-9_]+/,languages:['jsx','tsx','javascript']},
 {id:'registro_consola',label:'Registro de consola en el código',severity:'bajo',weight:3,need:'Sustituir los registros de consola por el registro estructurado de la aplicación.',pattern:/\bconsole\.(log|debug|info)\s*\(/},
 {id:'pendiente_marcado',label:'Pendiente marcado en el código',severity:'bajo',weight:3,need:'Resolver o registrar formalmente los pendientes antes de considerar el código terminado.',pattern:/\b(TODO|FIXME|HACK|XXX)\b/},
];
function safeExcerpt(line: string, rule: string): string {
  if (['secreto_expuesto','clave_privada','clave_aws','clave_modelo'].includes(rule)) return '[contenido sensible redactado]';
  const clean = line.trim().replace(/\s+/g, ' ')
    .replace(/(api[_-]?key|secret|passwd|password|token|access[_-]?key)\s*[:=]\s*(['"\x60])[^'"\x60]*\2/gi, '$1=[REDACTADO]')
    .replace(/AKIA[0-9A-Z]{16}/g, '[REDACTADO]')
    .replace(/\bsk-[A-Za-z0-9_-]{16,}/g, '[REDACTADO]');
  return clean.length > 120 ? clean.slice(0,117)+'…' : clean;
}
export function scanSource(input: {code: string; language: DeveloperLanguage}): DeveloperScan {
  const lines = input.code.split(/\r?\n/), findings: DeveloperFinding[] = [], matchedNeeds = new Set<string>();
  for (let index=0; index<lines.length; index++) {
    const line=lines[index]!; if(!line||line.length>4000)continue;
    for(const rule of RULES){
      if(findings.length>=MAX_FINDINGS)break;
      if(rule.languages&&!rule.languages.includes(input.language))continue;
      if(!rule.pattern.test(line))continue;
      findings.push({rule:rule.id,label:rule.label,severity:rule.severity,line:index+1,excerpt:safeExcerpt(line,rule.id),need:rule.need});
      matchedNeeds.add(rule.need);
    }
  }
  const longLines=lines.filter(line=>line.length>180).length;
  if(longLines>0&&findings.length<MAX_FINDINGS){findings.push({rule:'linea_larga',label:'Líneas demasiado largas',severity:'bajo',line:0,excerpt:String(longLines)+' líneas superan 180 caracteres',need:'Dividir las líneas largas para que la revisión humana sea posible.'});matchedNeeds.add('Dividir las líneas largas para que la revisión humana sea posible.');}
  const counts:Record<Severity,number>={critico:0,alto:0,medio:0,bajo:0};
  for(const finding of findings)counts[finding.severity]++;
  const score=Math.min(100,findings.reduce((total,finding)=>total+(RULES.find(rule=>rule.id===finding.rule)?.weight??2),0));
  const risk_level=counts.critico>0||score>=60?'alto':score>=20?'medio':'bajo';
  const needs=[...matchedNeeds].slice(0,6);if(!needs.length)needs.push('Sin necesidades derivadas de las reglas aplicadas; revisar igualmente el diseño de la solución.');
  const summary=findings.length===0?'Sin hallazgos en '+lines.length+' líneas. La verificación cubre '+(RULES.length+1)+' reglas deterministas y no sustituye una revisión de diseño.':findings.length+' hallazgos en '+lines.length+' líneas ('+counts.critico+' críticos, '+counts.alto+' altos, '+counts.medio+' medios, '+counts.bajo+' bajos).';
  return {findings:findings.sort((a,b)=>ORDER[a.severity]-ORDER[b.severity]||a.line-b.line),needs,counts,risk_level,score,checks_total:RULES.length+1,line_count:lines.length,summary};
}
function safeMarkdown(value: string): string { return value.replace(/[\r\n|]/g,' ').slice(0,200); }
export function buildReport(input: {fileName: string; language: DeveloperLanguage; organizationName: string; scan: DeveloperScan; checkedAt: string}): string {
  const rows=input.scan.findings.map((finding,index)=>'| '+(index+1)+' | '+finding.severity+' | '+finding.label+' | '+(finding.line||'-')+' | '+finding.excerpt.replace(/\|/g,'\\|')+' |').join('\n');
  return '# Informe de verificación determinista\n\n**Archivo:** '+safeMarkdown(input.fileName)+'\n**Lenguaje:** '+input.language+'\n**Organización:** '+safeMarkdown(input.organizationName||'Sin organización asignada')+'\n**Fecha de verificación:** '+safeMarkdown(input.checkedAt)+'\n**Nivel de riesgo:** '+input.scan.risk_level+' (puntaje '+input.scan.score+'/100)\n\n## Resumen\n\n'+input.scan.summary+'\n\n- Reglas aplicadas: '+input.scan.checks_total+'\n- Líneas analizadas: '+input.scan.line_count+'\n- Hallazgos: '+input.scan.findings.length+' (críticos '+input.scan.counts.critico+', altos '+input.scan.counts.alto+', medios '+input.scan.counts.medio+', bajos '+input.scan.counts.bajo+')\n\n## Hallazgos\n\n| # | Severidad | Regla | Línea | Extracto |\n|---|---|---|---|---|\n'+(rows||'| - | - | Sin hallazgos | - | - |')+'\n\n## Necesidades identificadas\n\n'+input.scan.needs.map(need=>'- '+need).join('\n')+'\n\n## Alcance y límites\n\n- Verificación determinista por reglas: mismo archivo, mismo resultado.\n- El código no se ejecutó, no se envió a un modelo y no intervino el motor CHERUBIM XII.\n- Los fragmentos sensibles se redactan en el informe.\n- El contenido fuente no se persiste; solo se conserva su SHA-256 y el informe.\n';
}
const exact=(value:object,keys:string)=>Object.keys(value).sort().join(',')===keys;
const hashPattern=/^[a-f0-9]{64}$/;
function assertRegistry(value:Signed<Registry>,root:string,human:string):Registry{
 verifySigned(value,root);const registry=value.payload;
 if(!exact(registry,'events,scans,schema')||registry.schema!==1||!Array.isArray(registry.scans)||registry.scans.length>MAX_RECORDS||!Array.isArray(registry.events)||registry.events.length!==registry.scans.length)throw new Error('Registro de verificaciones inválido');
 const records=new Map<string,Signed<DeveloperScanRecord>>(),nonces=new Set<string>();let previous:string|null=null;
 for(const signed of registry.scans){verifySigned(signed,human);const r=signed.payload;
  if(!exact(r,'checksTotal,createdAt,engineUsed,fileName,findings,id,language,lineCount,needs,organizationId,organizationName,reportMarkdown,riskLevel,score,sizeBytes,sourceHash,summary')||!/^DEV-SCAN-[A-F0-9-]{36}$/.test(r.id)||records.has(r.id)||r.engineUsed!==false||!DEVELOPER_LANGUAGES.includes(r.language)||!hashPattern.test(r.sourceHash)||!Number.isSafeInteger(r.sizeBytes)||r.sizeBytes<0||r.sizeBytes>MAX_BYTES||!Number.isSafeInteger(r.createdAt)||!Number.isSafeInteger(r.lineCount)||r.lineCount<1||!Number.isSafeInteger(r.checksTotal)||r.checksTotal!==RULES.length+1||!Number.isSafeInteger(r.score)||r.score<0||r.score>100||!['alto','medio','bajo'].includes(r.riskLevel)||!Array.isArray(r.findings)||r.findings.length>MAX_FINDINGS||!Array.isArray(r.needs)||r.needs.length>6||typeof r.reportMarkdown!=='string'||r.reportMarkdown.length>50000)throw new Error('Resultado de verificación inválido');
  if(typeof r.fileName!=='string'||r.fileName.length<1||r.fileName.length>160||/[/\\\r\n]/.test(r.fileName)||typeof r.organizationId!=='string'||r.organizationId.length>64||typeof r.organizationName!=='string'||r.organizationName.length>120||typeof r.summary!=='string'||r.summary.length>1000)throw new Error('Metadatos de verificación inválidos');
  records.set(r.id,signed);
 }
 for(const signed of registry.events){verifySigned(signed,human);const e=signed.payload;
  if(!exact(e,'at,id,nonce,previousHash,recordHash')||!records.has(e.id)||!Number.isSafeInteger(e.at)||e.at<0||!/^[A-F0-9-]{36}$/.test(e.nonce)||nonces.has(e.nonce)||e.previousHash!==previous||e.recordHash!==digest(records.get(e.id)!))throw new Error('Cadena de verificaciones inválida');
  nonces.add(e.nonce);previous=digest(signed);
 }
 if(records.size!==registry.events.length)throw new Error('Verificación sin evento firmado');
 return registry;
}
export class EdenDeveloper {
 constructor(private readonly store:IntegrityStore,private readonly root:string,private readonly human:string,private readonly clock=Date.now){
  if(!(store instanceof IntegrityStore)||store.context!==fingerprint(root)||fingerprint(root)===fingerprint(human))throw new Error('Ancla Developer o autoridad humana inválida');
 }
 private load(value:Signed<Registry>){return assertRegistry(value,this.root,this.human);}
 async view(){
  const row=await this.store.read<Signed<Registry>>(STORE_ID);if(!row)return{scans:[] as DeveloperScanRecord[]};
  return{scans:this.load(row.state).scans.map(item=>structuredClone(item.payload)).sort((a,b)=>b.createdAt-a.createdAt).slice(0,20)};
 }
 async scan(input:{code:string;fileName:string;language:DeveloperLanguage;organizationId?:string;organizationName?:string},humanSign:Signer,rootSign:Signer):Promise<DeveloperScanRecord>{
  if(typeof input.code!=='string'||Buffer.byteLength(input.code,'utf8')>MAX_BYTES)throw new TypeError('El archivo supera 400 KB');
  if(input.code.includes('\u0000'))throw new TypeError('El archivo parece binario; solo se verifican archivos de texto');
  if(typeof input.fileName!=='string'||input.fileName.length<1||input.fileName.length>160||/[/\\\r\n]/.test(input.fileName))throw new TypeError('Nombre de archivo inválido');
  if(!DEVELOPER_LANGUAGES.includes(input.language))throw new TypeError('Lenguaje no admitido');
  const organizationId=input.organizationId??'',organizationName=input.organizationName??'';
  if(typeof organizationId!=='string'||organizationId.length>64||typeof organizationName!=='string'||organizationName.length>120)throw new TypeError('Organización inválida');
  const bytes=Buffer.from(input.code,'utf8'),sourceHash=createHash('sha256').update(bytes).digest('hex'),scan=scanSource({code:input.code,language:input.language}),now=this.clock();
  const record:DeveloperScanRecord={id:'DEV-SCAN-'+randomUUID().toUpperCase(),organizationId,organizationName,fileName:input.fileName,language:input.language,sizeBytes:bytes.length,sourceHash,lineCount:scan.line_count,checksTotal:scan.checks_total,findings:scan.findings,needs:scan.needs,riskLevel:scan.risk_level,score:scan.score,summary:scan.summary,reportMarkdown:buildReport({fileName:input.fileName,language:input.language,organizationName,scan,checkedAt:new Date(now).toISOString()}),engineUsed:false,createdAt:now};
  return this.store.transact<Signed<Registry>,DeveloperScanRecord>(STORE_ID,row=>{
   const registry=row?this.load(row.state):{schema:1 as const,scans:[],events:[]};
   if(registry.scans.length>=MAX_RECORDS)throw new Error('Límite de 500 verificaciones alcanzado');
   const signedRecord=humanSign(record),previous=registry.events.at(-1),eventPayload:DeveloperEvent={id:record.id,at:now,nonce:randomUUID().toUpperCase(),previousHash:previous?digest(previous):null,recordHash:digest(signedRecord)},signedEvent=humanSign(eventPayload);
   const signedRegistry=rootSign({schema:1 as const,scans:[...registry.scans,signedRecord],events:[...registry.events,signedEvent]});this.load(signedRegistry);
   return{state:signedRegistry,result:structuredClone(record)};
  });
 }
}
