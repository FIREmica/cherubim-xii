import {digest} from '../genesis/model.js';
import type {PilotPlan} from './pilot.js';

export const HYBRID_QUESTION='¿Quién eres y qué capacidades, límites y mejoras supervisadas tiene el proyecto?';
export const HYBRID_FIELDS=['identity','capabilities','limits','nextStep'] as const;
export interface HybridReference {
 version:1;
 architect:{agentId:'CHX-08';tasks:{field:string;owner:string;origin:'deterministic'|'model'}[]};
 facts:{identity:string;capabilities:string;limits:string;nextStep:string;evidenceIds:string[]};
 provenance:Record<string,{agentId:string;origin:'deterministic'|'model';sourceIds:string[]}>;
 sourceHashes:{id:string;sha256:string}[];
 referenceHash:string;
}
// Acotado a la pregunta conocida: no pretende responder consultas arbitrarias.
export function hybridReference(plan:PilotPlan):HybridReference{
 if(plan.question!==HYBRID_QUESTION)throw new Error('Hybrid question outside scope');
 const registry=plan.sources.find(s=>s.id==='S1'),accepted=plan.sources.find(s=>s.id==='S2'),checkpoint=plan.sources.find(s=>s.id==='S3');
 if(!registry||!accepted||!checkpoint)throw new Error('Hybrid sources missing');
 // Verificar hechos contra las fuentes completas, nunca inferir capacidades desde nombres.
 const facts={identity:'CHERUBIM XII es un motor local supervisado con doce contratos canónicos y un núcleo que no es agente.',capabilities:'El alcance aceptado permite desarrollo y operación determinista local supervisada bajo los controles existentes.',limits:'Las propuestas no conceden permisos; las inferencias históricas y las operaciones sensibles permanecen bloqueadas.',nextStep:'Revisar con supervisión humana la cobertura, exactitud y procedencia antes de proponer nuevos cambios.',evidenceIds:['S1','S2','S3']};
 const provenance=Object.fromEntries(HYBRID_FIELDS.map(field=>[field,{agentId:field==='nextStep'?'CHX-09':'CHX-07',origin:field==='nextStep'?'model' as const:'deterministic' as const,sourceIds:field==='identity'?['S1']:['S2','S3']}])) as HybridReference['provenance'];
 return{version:1,architect:{agentId:'CHX-08',tasks:HYBRID_FIELDS.map(field=>({field,owner:provenance[field]!.agentId,origin:provenance[field]!.origin}))},facts,provenance,sourceHashes:plan.sources.map(({id,sha256})=>({id,sha256})),referenceHash:digest(facts)};
}
export function composeHybrid(text:string,reference:HybridReference){
 if(Buffer.byteLength(text)>8192)throw new Error('Structured reply too large');
 const r=JSON.parse(text) as Record<string,unknown>;
 if(!r||Array.isArray(r)||Object.keys(r).sort().join(',')!=='evidenceIds,nextStep'||typeof r.nextStep!=='string'||!Array.isArray(r.evidenceIds)||r.evidenceIds.length===0||new Set(r.evidenceIds).size!==r.evidenceIds.length||r.evidenceIds.some(id=>typeof id!=='string'||!reference.sourceHashes.some(s=>s.id===id)))throw new Error('Invalid hybrid generated fields');
 return JSON.stringify({...reference.facts,nextStep:r.nextStep,evidenceIds:[...new Set([...reference.facts.evidenceIds,...r.evidenceIds])]});
}
