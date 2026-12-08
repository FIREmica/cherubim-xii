import {createHash} from 'node:crypto';
import {digest} from '../genesis/model.js';
export const DIAGNOSTIC_CODES=['provider-failure','accounting-inconsistency','source-plan-altered','invalid-json','incomplete-fields','invalid-reference','duplicate-response','coverage-deficiency','semantic-review-required','interruption'] as const;
export type DiagnosticCode=typeof DIAGNOSTIC_CODES[number];
export interface Diagnosis {schema:1;codes:DiagnosticCode[];mode:'simulated'|'real-inference';untrusted:true;quarantine:{text:string;sha256:string;originalBytes:number;truncated:boolean}|null;usage:{inputTokens:number;outputTokens:number}|null;hypothesis:'not-established';digest:string}
const fields=['identity','capabilities','limits','nextStep'];
export function classifyResponse(text:string,ids:readonly string[]):DiagnosticCode[]{
 if(Buffer.byteLength(text)>8192)return['coverage-deficiency'];
 let value:unknown;try{value=JSON.parse(text);}catch{return['invalid-json'];}
 if(!value||typeof value!=='object'||Array.isArray(value))return['incomplete-fields'];
 const o=value as Record<string,unknown>;
 if(Object.keys(o).sort().join(',')!=='capabilities,evidenceIds,identity,limits,nextStep'||fields.some(f=>typeof o[f]!=='string'))return['incomplete-fields'];
 const codes:DiagnosticCode[]=[];
 if(!Array.isArray(o['evidenceIds'])||!o['evidenceIds'].length||new Set(o['evidenceIds']).size!==o['evidenceIds'].length||o['evidenceIds'].some(id=>typeof id!=='string'||!ids.includes(id)))codes.push('invalid-reference');
 if(new Set(fields.map(f=>String(o[f]).trim().toLowerCase())).size!==4)codes.push('duplicate-response');
 if(fields.some(f=>{const s=String(o[f]).trim();return s.length<20||s.length>450||s.split(/\s+/).length<4||/(?:IDENTIDAD|CAPACIDADES|LIMITES|LÍMITES|SIGUIENTE):/iu.test(s);})||!Array.isArray(o['evidenceIds'])||!o['evidenceIds'].includes('S1')||!o['evidenceIds'].some(id=>id==='S2'||id==='S3'))codes.push('coverage-deficiency');
 if(!codes.length)codes.push('semantic-review-required'); // Estructura no demuestra veracidad.
 return codes;
}
export function diagnose(codes:DiagnosticCode[],text:string|null,mode:Diagnosis['mode'],usage:Diagnosis['usage']):Diagnosis{
 const bytes=text===null?null:Buffer.from(text);let prefix=bytes?.subarray(0,8192).toString('utf8')??'';while(Buffer.byteLength(prefix)>8192)prefix=prefix.slice(0,-1);const quarantine=bytes?{text:prefix,sha256:createHash('sha256').update(bytes).digest('hex'),originalBytes:bytes.length,truncated:bytes.length>8192}:null;
 const body={schema:1 as const,codes:[...new Set(codes)],mode,untrusted:true as const,quarantine,usage,hypothesis:'not-established' as const};return{...body,digest:digest(body)};
}
export function verifyDiagnosis(d:Diagnosis){try{const{digest:hash,...body}=d;return hash===digest(body)&&d.schema===1&&d.untrusted===true&&d.hypothesis==='not-established'&&['simulated','real-inference'].includes(d.mode)&&d.codes.length>0&&d.codes.every(c=>DIAGNOSTIC_CODES.includes(c))&&(!d.quarantine||(Buffer.byteLength(d.quarantine.text)<=8195&&/^[a-f0-9]{64}$/.test(d.quarantine.sha256)&&Number.isSafeInteger(d.quarantine.originalBytes)&&d.quarantine.originalBytes>=0));}catch{return false;}}
export function diagnosisSummary(d:Diagnosis){const{quarantine,...summary}=d;return{...summary,quarantine:quarantine?{sha256:quarantine.sha256,originalBytes:quarantine.originalBytes,truncated:quarantine.truncated,available:true}:null};}
const remedies:Record<DiagnosticCode,string>={
 'provider-failure':'Revisar configuración local y recibos sin reintentar automáticamente.',
 'accounting-inconsistency':'Mantener bloqueo y contrastar recibos; no liberar saldo sin evidencia humana.',
 'source-plan-altered':'Congelar fuentes actuales y preparar un plan nuevo para otra firma humana.',
 'invalid-json':'Proponer un prompt con un único objeto JSON y sin texto fuera del objeto.',
 'incomplete-fields':'Exigir identity, capabilities, limits, nextStep y evidenceIds antes de evaluar.',
 'invalid-reference':'Citar solo identificadores de las fuentes congeladas; revisar cada referencia.',
 'duplicate-response':'Redactar una frase distinta para cada sección, sin copiar contenidos.',
 'coverage-deficiency':'Completar cuatro secciones y citas; comparar cobertura con criterio previo.',
 'semantic-review-required':'Contrastar afirmaciones con fuentes bajo revisión humana; no afirmar veracidad automática.',
 'interruption':'Conservar reserva desconocida y cancelar; nueva evaluación solo con otro piloto firmado.'
};
export function correctionForCodes(codes:DiagnosticCode[],hash:string){return{agentId:'CHX-06' as const,diagnosisHash:hash,steps:codes.map(code=>({code,proposal:remedies[code],cause:'hipótesis no establecida'})),effect:'proposal-only' as const,permissionsAdded:[] as string[],policyChanged:false as const,autoApply:false as const,requiresHumanGrant:true as const};}
export function correctionFor(d:Diagnosis){if(!verifyDiagnosis(d))throw new Error('Diagnóstico alterado');return correctionForCodes(d.codes,d.digest);}
