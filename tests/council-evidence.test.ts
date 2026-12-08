import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateKeyPairSync,sign} from 'node:crypto';
import {canonical,type Signed} from '../src/genesis/model.js';
import {verifyAlbedrio,type AlbedrioPayload} from '../src/council/evidence.js';
const proof=JSON.parse(readFileSync('docs/evidence/ALBEDRIO-0001.json','utf8')) as Signed<AlbedrioPayload>;
const root=readFileSync('docs/evidence/ALBEDRIO_ROOT.public.pem','utf8');
test('ALBEDRIO-0001 verifica firmas, resultados, veto, recuperación y cero modelos observados',()=>{
 const verified=verifyAlbedrio(proof,root);assert.equal(verified.verified,true);assert.equal(verified.individualDecisions,60);assert.equal(verified.modelCalls,0);assert.equal(verified.realResults,2);
});
test('no se aceptan resultados ni consumo alterados ni una raíz sustituta',()=>{
 const altered=structuredClone(proof);altered.payload.inferenceTokens=1;assert.throws(()=>verifyAlbedrio(altered,root));
 const pair=generateKeyPairSync('ed25519');const forged={payload:proof.payload,signature:sign(null,Buffer.from(canonical(proof.payload)),pair.privateKey).toString('base64')};assert.throws(()=>verifyAlbedrio(forged,root));
});
