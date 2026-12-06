import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { verifySigned, type Signed } from '../genesis/model.js';
import { verifyCheckpoint } from '../custody/verify.js';
import { verifyMemorySnapshot } from '../memory/engine.js';
import type { ConsoleService } from './service.js';
export interface Incorporation {schema:string;candidateId:string;order:string;patchHash:string;observedDiffHash:string;beforeSourceHash:string;afterSourceHash:string;rollbackChecked:boolean;incorporated:boolean;otherCandidatesApplied:boolean;testsHash:string}
export type ManifestationProof=Awaited<ReturnType<ConsoleService['evidence']>>;
const fileHash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
export function readIncorporation():Incorporation{
 const proof=JSON.parse(readFileSync('docs/evidence/ALIAS_INCORPORATION.json','utf8')) as Signed<Incorporation>;
 verifySigned(proof,readFileSync('docs/evidence/INCORPORATION_ROOT.public.pem','utf8'));const p=proof.payload;
 if(p.schema!=='CHX-INCORPORATION-1'||p.candidateId!=='alias-normalizer'||p.order!=='CHX-006 B'||p.patchHash!=='e70aad3ed4c30d683ef53af112d893cefce8a40bd56ef5cecb12ef47cd3534ef'||p.observedDiffHash!==p.patchHash||fileHash('docs/candidates/EVOLUCION-0001-alias.patch')!==p.patchHash||!p.rollbackChecked||!p.incorporated||p.otherCandidatesApplied||fileHash('docs/evidence/alias-expanded-tests.txt')!==p.testsHash)throw new Error('Incorporación no verificada');return p;
}
export function verifyManifestation(proof:ManifestationProof,root:string):boolean{
 try{
  verifySigned(proof,root);const p=proof.payload;
  if(p.schema!=='CHX-MANIFESTATION-1'||p.tokens!==0||p.rootPublic!==root||!verifyCheckpoint(p.checkpoint,root))return false;
  const cert=p.checkpoint.payload.ledger.certificates.at(-1)!.payload;if(cert.publicKey!==p.humanPublic)return false;
  verifySigned(p.memory,p.humanPublic);verifySigned(p.meta,root);if(!verifyMemorySnapshot(p.memory.payload,p.humanPublic))return false;
  const mission=p.checkpoint.payload.ledger.missions['CUSTODIA-MANIFESTACION-0001'];
  if(!mission?.grant||mission.status!=='completada'||mission.outputs.length!==12||mission.metrics.modelTokens!==0||new Set(mission.outputs.map(o=>o.agentId)).size!==12)return false;
  if(!p.checkpoint.payload.ledger.events.some(e=>e.kind==='decision.denied'&&e.missionId===mission.plan.id))return false;
  const review=p.meta.payload.reviews.find(r=>r.id==='alias-normalizer');if(!review)return false;verifySigned(review.signature,p.humanPublic);const decision=review.signature.payload;if(decision.kind!=='review-only-no-application'||decision.id!==review.id||decision.patchHash!==review.patchHash||decision.at!==review.at)return false;
  return review.patchHash==='e70aad3ed4c30d683ef53af112d893cefce8a40bd56ef5cecb12ef47cd3534ef'&&p.memory.payload.records.some(r=>r.status==='valid'&&r.scope==='collective');
 }catch{return false;}
}
