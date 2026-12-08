import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {verifyAIProof} from '../dist/src/conscience/rules.js';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const files=[['CHX008-LIVE-0001.json','CHX008_LIVE_ROOT.public.pem'],['CHX008-CONSOLIDATION-LIVE-0001.json','CHX008_CONSOLIDATION_ROOT.public.pem']];
const signed=files.map(([file,key])=>{
 const path=join('docs/evidence',file),proof=JSON.parse(readFileSync(path,'utf8'));
 if(!verifyAIProof(proof,readFileSync(join('docs/evidence',key),'utf8')))throw new Error('Evidencia inválida');
 const calls=Object.values(proof.payload.state.calls);
 return{file,sha256:hash(path),calls:calls.length,knownTokens:calls.reduce((s,c)=>s+(c.usage?c.usage.inputTokens+c.usage.outputTokens:0),0),withoutUsage:calls.filter(c=>!c.usage).length,serverStopped:proof.payload.metadata.serverStopped};
});
const local=[];
for(const folder of readdirSync('var',{withFileTypes:true}).filter(e=>e.isDirectory()&&/^(console($|-ui-)|consciencia-0001$|memoria-0001$)/.test(e.name))){
 for(const file of readdirSync(join('var',folder.name)).filter(f=>f.endsWith('.sqlite'))){
  const path=join('var',folder.name,file),before=hash(path),db=new DatabaseSync(path,{readOnly:true});
  try{
   const rows=db.prepare("SELECT body FROM documents WHERE id='chx008-inference'").all();
   // Solo metadatos de consumo. No exportar objetivos ni respuestas de modelos.
   local.push({path,sha256:before,relevantLedgers:rows.length,calls:rows.map(r=>{const s=JSON.parse(r.body);return Object.values(s.calls??{}).map(c=>({status:c.status,usage:c.usage,reservedTokens:c.reservedTokens}));})});
  }finally{db.close();}
  if(hash(path)!==before)throw new Error('La auditoría cambió una base');
 }
}
const result={schema:'CHX008R-HISTORY-AUDIT-1',signedEvidence:signed,knownTokens:signed.reduce((s,e)=>s+e.knownTokens,0),phaseCeiling:3000,unknownFailedAttemptTokens:null,effectiveRemainingTokens:null,inferenceBlocked:true,localDatabasesReadOnly:local,scopeLimit:'Solo repositorio autorizado, evidencias versionadas y SQLite locales enumerados; no se presume acceso a almacenamiento efímero de ejecuciones remotas.',additionalInferenceCalls:0};
writeFileSync('docs/evidence/CHX008R_HISTORY_AUDIT.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({knownTokens:result.knownTokens,localDatabases:local.length,relevantLedgers:local.reduce((n,d)=>n+d.relevantLedgers,0),unknownTokens:null,inferenceBlocked:true}));
