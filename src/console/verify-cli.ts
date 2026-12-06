import { readFileSync } from 'node:fs';
import { fingerprint } from '../genesis/model.js';
import { readIncorporation, verifyManifestation, type ManifestationProof } from './evidence.js';
const proof=JSON.parse(readFileSync('docs/evidence/MANIFESTACION-0001.json','utf8')) as ManifestationProof;
const root=readFileSync('docs/evidence/MANIFESTACION_ROOT.public.pem','utf8');
const verified=verifyManifestation(proof,root),incorporation=readIncorporation();console.log(JSON.stringify({verified,rootFingerprint:fingerprint(root),incorporation:incorporation.incorporated,patchHash:incorporation.patchHash,tokens:proof.payload.tokens}));if(!verified)process.exitCode=1;
