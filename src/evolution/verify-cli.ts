import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fingerprint } from '../genesis/model.js';
import { verifyEvolutionEvidence, type EvolutionProof } from './evidence.js';
const proof=JSON.parse(readFileSync(process.argv[2]??'docs/evidence/EVOLUCION-0001.json','utf8')) as EvolutionProof;
const authority=readFileSync(process.argv[3]??'docs/evidence/EVOLUCION_ROOT.public.pem','utf8');
const artifactHash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
const artifactsVerified=artifactHash('docs/candidates/EVOLUCION-0001-alias.patch')===proof.payload.state.candidates['alias-normalizer']?.proposal.payload.patchHash
 &&artifactHash('docs/candidates/EVOLUCION-0001-regression-descriptor.txt')===proof.payload.state.candidates['fixture-regression']?.proposal.payload.patchHash
 &&artifactHash('docs/evidence/evolution-candidate-suite.txt')===proof.payload.results.find(r=>r.id==='alias-normalizer')?.suiteLogHash;
const verified=verifyEvolutionEvidence(proof,authority)&&artifactsVerified;console.log(JSON.stringify({verified,artifactsVerified,rootFingerprint:fingerprint(authority),tokens:proof.payload.tokens,mainCandidateApplied:proof.payload.mainCandidateApplied}));if(!verified)process.exitCode=1;
