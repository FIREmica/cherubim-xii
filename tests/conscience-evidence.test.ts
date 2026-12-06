import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyAIProof} from '../src/conscience/rules.js';
import {fingerprint} from '../src/genesis/model.js';
import type {SignedAIProof} from '../src/conscience/types.js';
const proof=JSON.parse(readFileSync(new URL('../../docs/evidence/CONSCIENCIA-0001.json',import.meta.url),'utf8')) as SignedAIProof & {payload:{metadata:{serverStopped:boolean;comparison:{singleTokens:number;collectiveTokens:number}}}};
const root=readFileSync(new URL('../../docs/evidence/CONSCIENCIA_ROOT.public.pem',import.meta.url),'utf8');
test('evidencia real CONSCIENCIA conserva firma raiz, tres respuestas y uso medido',()=>{
 assert.equal(fingerprint(root),'d9975e6d1362c94deb359ffbb22e81e44ec73ee38aa9ed662f94ea734435f935');
 assert.equal(verifyAIProof(proof,root),true);assert.equal(proof.payload.state.events.length,11);
 const calls=Object.values(proof.payload.state.calls);assert.equal(calls.length,3);
 assert.ok(calls.every(c=>c.status==='completed'&&c.output?.label==='urgent'&&c.usage&&c.usage.inputTokens>0&&c.usage.outputTokens>0));
 const sum=(suffix:string)=>calls.filter(c=>c.missionId.endsWith(suffix)).reduce((n,c)=>n+c.usage!.inputTokens+c.usage!.outputTokens,0);
 assert.equal(sum('INDIVIDUAL'),proof.payload.metadata.comparison.singleTokens);assert.equal(sum('COLLECTIVE'),proof.payload.metadata.comparison.collectiveTokens);
 assert.equal(sum('INDIVIDUAL')+sum('COLLECTIVE'),590);assert.equal(proof.payload.metadata.serverStopped,true);
});
test('respuesta o contador alterado invalida firma y no se admite otra autoridad',()=>{
 const altered=structuredClone(proof);altered.payload.state.calls['live-individual']!.usage!.outputTokens=0;assert.equal(verifyAIProof(altered,root),false);
 assert.equal(verifyAIProof(proof,proof.payload.state.policy.payload.authorityPublicKey),false);
});
