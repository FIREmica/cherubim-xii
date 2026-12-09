import {digest,fingerprint,verifySigned,type Signed} from '../genesis/model.js';
import {validateCertificate} from '../custody/verify.js';
import type {Certificate} from '../custody/types.js';
import {executionPlan} from '../council/model.js';
import {verifyQueue,type Policy,type Registration,type QueueState,type Grant} from '../operation/queue.js';
import {EDEN_VALIDATION_JOB,validateSpec,type Spec} from '../operation/tasks.js';
import type {MandatumState,EdenPreview} from './engine.js';
import {analyzeFixture,verifyDiagnosticCandidate,type DiagnosticManifest,type DiagnosticCandidate} from './diagnostic.js';

export interface QueueBinding {certificate:Signed<Certificate>;policy:Signed<Policy>;registration:Signed<Registration>;fixtureSpec:Spec;fixtureGrant:Signed<Grant>}
export interface ValidationDiagnostic {manifest:DiagnosticManifest;bytesBase64:string;candidateHash:string}
export function diagnosticCandidate(input:ValidationDiagnostic):DiagnosticCandidate{
 if(!input||Object.keys(input).sort().join(',')!=='bytesBase64,candidateHash,manifest'||typeof input.bytesBase64!=='string'||input.bytesBase64.length>87384)throw Error('Diagnostic fixture outside scope');
 const bytes=Buffer.from(input.bytesBase64,'base64');if(bytes.toString('base64')!==input.bytesBase64)throw Error('Noncanonical fixture bytes');
 const candidate=analyzeFixture(input.manifest,bytes);if(candidate.resultHash!==input.candidateHash||!verifyDiagnosticCandidate(input.manifest,bytes,candidate)||candidate.verdict==='rejected')throw Error('Diagnostic fixture rejected');return candidate;
}
export interface EdenGrant {
 kind:'eden-authorize';mode:'validation-only';missionId:string;previewHash:string;mandatesHash:string;planHash:string;
 queueId:string;workerId:string;bindingHash:string;issuedAt:number;expiresAt:number;nonce:string;maxAttempts:1;maxTokens:0;diagnostic?:ValidationDiagnostic;
}
export type StageKind='claim'|'begin'|'submit'|'publish'|'cancel';
export interface EdenStage {
 kind:StageKind;grantHash:string;queueId:string;workerId:string;planHash:string;mandatesHash:string;
 fence:number;at:number;nonce:string;previous:string;candidateHash:string|null;
}
export interface AuthorityLedger {binding:QueueBinding;grant:Signed<EdenGrant>;events:Signed<EdenStage>[]}
export interface AuthorityView {status:'authorized'|'claimed'|'running'|'submitted'|'published'|'cancelled'|'revoked'|'expired';fence:number;attempts:number;publishedHash:string|null;pending:boolean;grantHash:string;queueId:string;missionId:string;lastEventHash:string;expiresAt:number;mode:'validation-only';modelCalls:0;executionEnabled:false}
const hash=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const token=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(v);
const keys=(v:object,k:string)=>Object.keys(v).sort().join(',')===k;
const time=(v:unknown):v is number=>Number.isSafeInteger(v);

export function bindingFromQueue(s:QueueState,workerId:string,root:string,human:string,now:number):QueueBinding {
 if(!verifyQueue(s,root)||s.paused||s.emergency||s.lastTime>now||s.policy.payload.opensAt>now||s.policy.payload.endsAt<=now)throw Error('Queue unavailable');
 if(s.policy.payload.testMode!==true)throw Error('Validation-only queue required');
 const c=s.certificates.at(-1),w=s.workers[workerId],j=s.jobs[EDEN_VALIDATION_JOB];if(!c||!w||c.payload.publicKey!==human||!j?.grant||!['queued','running'].includes(j.status)||j.grant.payload.expiresAt<=now)throw Error('Queue authority mismatch');
 const b={certificate:structuredClone(c),policy:structuredClone(s.policy),registration:structuredClone(w.registration),fixtureSpec:structuredClone(j.spec),fixtureGrant:structuredClone(j.grant)};
 validateBinding(b,root,human,now);
 return b;
}
function validateBinding(b:QueueBinding,root:string,human:string,at:number){
 if(!keys(b,'certificate,fixtureGrant,fixtureSpec,policy,registration'))throw Error('Binding schema');
 validateCertificate(b.certificate,root);verifySigned(b.policy,human);verifySigned(b.registration,human);verifySigned(b.fixtureGrant,human);
 const c=b.certificate.payload,p=b.policy.payload,w=b.registration.payload;
 if(p.testMode!==true)throw Error('Validation-only queue required');
 const spec=b.fixtureSpec,g=b.fixtureGrant.payload;if(!validateSpec(spec)||spec.id!==EDEN_VALIDATION_JOB||spec.kind!=='synthetic-priority'||spec.expectedResultHash!==digest({synthetic:true,label:'urgent'})||g.kind!=='authorize-job'||g.jobId!==spec.id||g.specHash!==digest(spec)||g.epoch!==c.epoch||g.maxAttempts!==1||!time(g.expiresAt)||g.expiresAt<=at||g.expiresAt>Math.min(c.notAfter,p.endsAt))throw Error('Invalid validation fixture');
 if(c.publicKey!==human||c.notBefore>at||c.notAfter<=at||p.kind!=='operation-policy'||!token(p.storeId)||!time(p.opensAt)||!time(p.endsAt)||p.opensAt>at||p.endsAt<=at||p.maxTokens!==0||p.endsAt-p.opensAt>1800000||w.kind!=='register-worker'||w.agentId!=='CHX-05'||!token(w.workerId)||[fingerprint(root),fingerprint(human)].includes(fingerprint(w.publicKey)))throw Error('Binding outside authority');
}
function selected(e:EdenPreview){
 const p=e.council.proposals.find(p=>p.id===e.selectedProposalId&&p.status==='recommended'&&!p.veto);
 if(e.status!=='review-required'||!p||p.effect!=='read-local'||p.target!=='runtime'||e.executionAuthorized!==false||e.modelCalls!==0)throw Error('No eligible EDEN proposal');
 const plan=executionPlan(e.council.id,p);
 if(!plan.executable||plan.kind!=='diagnosis')throw Error('EDEN plan not diagnostic');
 return plan;
}
export function grantFor(e:EdenPreview,b:QueueBinding,at:number,expiresAt:number,n:string,diagnostic?:ValidationDiagnostic):EdenGrant{
 const plan=selected(e);
 if(diagnostic){diagnosticCandidate(diagnostic);if(diagnostic.manifest.observedAt!==e.council.createdAt)throw Error('Fixture timestamp differs from frozen preview');}
 if(!time(at)||!time(expiresAt)||!token(n)||at<e.council.createdAt||expiresAt<=at||expiresAt>Math.min(e.expiresAt,b.policy.payload.endsAt,b.certificate.payload.notAfter,b.fixtureGrant.payload.expiresAt,at+300000))throw Error('Grant outside window');
 return{kind:'eden-authorize',mode:'validation-only',missionId:plan.missionId,previewHash:digest(e),mandatesHash:e.mandatesHash,planHash:digest(plan),queueId:b.policy.payload.storeId,workerId:b.registration.payload.workerId,bindingHash:digest(b),issuedAt:at,expiresAt,nonce:n,maxAttempts:1,maxTokens:0,...(diagnostic?{diagnostic:structuredClone(diagnostic)}:{})};
}
export function stageFor(l:AuthorityLedger,kind:StageKind,fence:number,at:number,n:string,candidateHash:string|null=null):EdenStage{
 const g=l.grant.payload;return{kind,grantHash:digest(l.grant),queueId:g.queueId,workerId:g.workerId,planHash:g.planHash,mandatesHash:g.mandatesHash,fence,at,nonce:n,previous:l.events.length?digest(l.events.at(-1)!):digest(l.grant),candidateHash};
}
// Replay validates signed transitions. The anchored aggregate orders mandate mutations
// and the authority log. This is a commitment gate, not a queue or an executor.
export function replayAuthority(l:AuthorityLedger,s:MandatumState,root:string,human:string,now:number):AuthorityView {
 if(!keys(l,'binding,events,grant')||!s.eden||l.events.length>5)throw Error('Authority schema');
 const g=l.grant.payload;verifySigned(l.grant,human);validateBinding(l.binding,root,human,g.issuedAt);
 if(digest(g)!==digest(grantFor(s.eden,l.binding,g.issuedAt,g.expiresAt,g.nonce,g.diagnostic)))throw Error('Grant mismatch');
 let status:AuthorityView['status']='authorized',fence=0,attempts=0,candidate:string|null=null,publishedHash:string|null=null,last=g.issuedAt;
 const used=new Set([g.nonce]);
 let prior=digest(l.grant);
 for(const ev of l.events){
  const c=ev.payload;if(!keys(c,'at,candidateHash,fence,grantHash,kind,mandatesHash,nonce,planHash,previous,queueId,workerId')||!['claim','begin','submit','publish','cancel'].includes(c.kind)||!token(c.nonce)||used.has(c.nonce)||!time(c.at)||c.at<last||c.at>=g.expiresAt||c.previous!==prior||c.grantHash!==digest(l.grant)||c.queueId!==g.queueId||c.workerId!==g.workerId||c.planHash!==g.planHash||c.mandatesHash!==g.mandatesHash||!time(c.fence)||c.fence<0)throw Error('Invalid authority transition');
  verifySigned(ev,c.kind==='publish'||c.kind==='cancel'?human:l.binding.registration.payload.publicKey);
  if(c.kind==='claim'){if(status!=='authorized'||c.fence<1||c.candidateHash!==null)throw Error('Invalid claim');fence=c.fence;attempts=1;status='claimed';}
  else if(c.kind==='begin'){if(status!=='claimed'||c.fence!==fence||c.candidateHash!==null)throw Error('Invalid begin');status='running';}
  else if(c.kind==='submit'){if(status!=='running'||c.fence!==fence||(!hash(c.candidateHash)||c.candidateHash!==(g.diagnostic?.candidateHash??l.binding.fixtureSpec.expectedResultHash)))throw Error('Invalid candidate');candidate=c.candidateHash;status='submitted';}
  else if(c.kind==='publish'){if(status!=='submitted'||c.fence!==fence||c.candidateHash!==candidate)throw Error('Invalid publication');publishedHash=candidate;status='published';}
  else {if(['published','cancelled'].includes(status)||c.fence!==fence||c.candidateHash!==null)throw Error('Invalid cancellation');status='cancelled';}
  used.add(c.nonce);last=c.at;prior=digest(ev);
 }
 // The grant's historic snapshot is immutable; later changes invalidate even
 // if a mandate is resumed. Committed publication cannot be retroactively undone.
 if(status!=='published'&&status!=='cancelled'){
  if(digest(s.records)!==g.mandatesHash||s.records.some(r=>r.status!=='active'))status='revoked';
  else if(now>=g.expiresAt)status='expired';
 }
 return{status,fence,attempts,publishedHash,pending:status==='submitted',grantHash:digest(l.grant),queueId:g.queueId,missionId:g.missionId,lastEventHash:prior,expiresAt:g.expiresAt,mode:'validation-only',modelCalls:0,executionEnabled:false};
}
export function validateAuthority(l:AuthorityLedger|null,s:MandatumState,root:string,human:string){if(l)replayAuthority(l,s,root,human,0);}
