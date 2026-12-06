import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readIncorporation, verifyManifestation, type ManifestationProof } from '../src/console/evidence.js';
const proof=()=>JSON.parse(readFileSync('docs/evidence/MANIFESTACION-0001.json','utf8')) as ManifestationProof;
const root=()=>readFileSync('docs/evidence/MANIFESTACION_ROOT.public.pem','utf8');
test('MANIFESTACION verifica misión real sintética, auditoría, revisión y parche exclusivo',()=>{
 assert.equal(verifyManifestation(proof(),root()),true);assert.equal(readIncorporation().incorporated,true);assert.equal(readIncorporation().otherCandidatesApplied,false);
});
test('evidencia manipulada o raíz equivocada no acredita manifestación',()=>{
 const p=proof();p.payload.tokens=1;assert.equal(verifyManifestation(p,root()),false);assert.equal(verifyManifestation(proof(),root().replace('PUBLIC KEY','PRIVATE KEY')),false);
});
