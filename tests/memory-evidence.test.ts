import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyExperiment, type EvaluationProof } from '../src/memory/evidence.js';
const proof=()=>JSON.parse(readFileSync('docs/evidence/MEMORIA-0001.json','utf8')) as EvaluationProof;
const root=()=>readFileSync('docs/evidence/MEMORIA_ROOT.public.pem','utf8');
test('evaluación real firmada reproduce A/B/C, presupuesto y procedencia de memoria',()=>{
 const p=proof();assert.equal(verifyExperiment(p,root()),true);assert.equal(p.payload.rows.length,9);assert.ok(p.payload.knownTokens>0&&p.payload.knownTokens<=5000);assert.equal(p.payload.heldTokens,0);assert.equal(p.payload.serverStopped,true);
});
test('evidencia alterada no permite inventar consumo ni superioridad experimental',()=>{
 const p=proof();p.payload.knownTokens=0;assert.equal(verifyExperiment(p,root()),false);assert.equal(verifyExperiment(proof(),root().replace('PUBLIC KEY','PRIVATE KEY')),false);
});
