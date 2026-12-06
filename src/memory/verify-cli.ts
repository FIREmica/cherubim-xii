import { readFileSync } from 'node:fs';
import { fingerprint } from '../genesis/model.js';
import { verifyExperiment, type EvaluationProof } from './evidence.js';
const proof=JSON.parse(readFileSync(process.argv[2]??'docs/evidence/MEMORIA-0001.json','utf8')) as EvaluationProof;
const root=readFileSync(process.argv[3]??'docs/evidence/MEMORIA_ROOT.public.pem','utf8');
const verified=verifyExperiment(proof,root);
console.log(JSON.stringify({verified,rootFingerprint:fingerprint(root),knownTokens:proof.payload.knownTokens,ceiling:proof.payload.ceiling,rows:proof.payload.rows.length}));
if(!verified)process.exitCode=1;
