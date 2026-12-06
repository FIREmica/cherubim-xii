import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { verifyEvolutionEvidence, type EvolutionProof } from '../src/evolution/evidence.js';
const proof=()=>JSON.parse(readFileSync('docs/evidence/EVOLUCION-0001.json','utf8')) as EvolutionProof;
const root=()=>readFileSync('docs/evidence/EVOLUCION_ROOT.public.pem','utf8');
test('EVOLUCION-0001 verifica mejora aislada, rechazo, memoria validada y cero inferencia',()=>{
 const p=proof();assert.equal(verifyEvolutionEvidence(p,root()),true);assert.equal(p.payload.tokens,0);assert.equal(p.payload.results[0]?.after.metrics.correct,12);assert.equal(p.payload.results[1]?.after.metrics.correct,8);
 const tracked=execFileSync('git',['show',':docs/evidence/evolution-candidate-suite.txt'],{windowsHide:true});
 assert.equal(createHash('sha256').update(tracked).digest('hex'),p.payload.results[0]?.suiteLogHash,'Git debe preservar bytes del recibo firmado');
});
test('alterar resultados, incorporación o raíz invalida la evidencia experimental',()=>{
 const p=proof();p.payload.mainCandidateApplied=true;assert.equal(verifyEvolutionEvidence(p,root()),false);
 assert.equal(verifyEvolutionEvidence(proof(),root().replace('PUBLIC KEY','PRIVATE KEY')),false);
});
