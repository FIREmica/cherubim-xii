import { readFileSync } from 'node:fs';
import { fingerprint } from '../genesis/model.js';
import { verifyEvolutionEvidence, type EvolutionProof } from './evidence.js';
const proof=JSON.parse(readFileSync(process.argv[2]??'docs/evidence/EVOLUCION-0001.json','utf8')) as EvolutionProof;
const authority=readFileSync(process.argv[3]??'docs/evidence/EVOLUCION_ROOT.public.pem','utf8');
const verified=verifyEvolutionEvidence(proof,authority);console.log(JSON.stringify({verified,rootFingerprint:fingerprint(authority),tokens:proof.payload.tokens,mainCandidateApplied:proof.payload.mainCandidateApplied}));if(!verified)process.exitCode=1;
