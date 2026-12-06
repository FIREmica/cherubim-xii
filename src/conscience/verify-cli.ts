import { readFileSync } from 'node:fs';
import { verifyAIProof } from './rules.js';
import { fingerprint } from '../genesis/model.js';
import type { SignedAIProof } from './types.js';
try{
 const [file,key,floor]=process.argv.slice(2);if(!file||!key||!floor||!Number.isSafeInteger(Number(floor))||Number(floor)<1)throw new Error('Uso: verify-cli evidencia.json raiz-publica.pem secuencia-minima');
 const proof=JSON.parse(readFileSync(file,'utf8')) as SignedAIProof;
 const root=readFileSync(key,'utf8');
 if(!verifyAIProof(proof,root)||proof.payload.state.events.length<Number(floor))throw new Error('Firma, estado o secuencia invalida');
 const calls=Object.values(proof.payload.state.calls);
 console.log(JSON.stringify({verified:true,rootFingerprint:fingerprint(root),events:proof.payload.state.events.length,calls:calls.length,accepted:calls.filter(c=>c.status==='completed').length,knownTokens:calls.reduce((n,c)=>n+(c.usage?c.usage.inputTokens+c.usage.outputTokens:0),0),unknownUsage:calls.some(c=>!c.usage)}));
}catch(error){console.error(error instanceof Error?error.message:'Fallo');process.exitCode=1;}
