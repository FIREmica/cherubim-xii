import {createHash} from 'node:crypto';
import {digest} from '../genesis/model.js';
import {evaluateCycle,cycleValid,type Cycle,type Observation} from '../council/model.js';

// Pure, bounded diagnostic kernel. It neither reads a filesystem nor launches
// a worker. Only the literal static criterion is measured, not semantic truth.
export const DIAGNOSTIC_POLICY=Object.freeze({
 schema:'EDEN-DIAGNOSTIC-1',source:'src/operation/runtime.ts',maxBytes:65536,
 criterion:'worker-error-visibility-literal',tool:'analyze-source-pattern',
 rule:"child.stderr.on('data',()=>{failed=true;})",modelCalls:0,maxTokens:0,
 maxRetries:0,maxMissionsPerMethod:1,executionOrder:Object.freeze(['council','conventional'] as const),
 effect:'read-local',target:'runtime',output:'private-candidate-only'
} as const);
export interface DiagnosticManifest{
 schema:'EDEN-DIAGNOSTIC-MANIFEST-1';policyHash:string;source:{path:string;sha256:string;bytes:number};
 observedAt:number;sourceKind:'controlled';expected:boolean;oracle:'predeclared-fixture';
}
export interface DiagnosticCandidate{
 schema:'EDEN-DIAGNOSTIC-CANDIDATE-1';manifestHash:string;sourceHash:string;criterion:string;patternPresent:boolean;
 council:Cycle;conventional:Cycle;metrics:{councilEvaluations:number;conventionalEvaluations:number;councilProposals:number;conventionalProposals:number;correctness:'matched-oracle'|'oracle-mismatch';modelCalls:0;tokens:0};
 verdict:'diagnostic-proposed'|'abstained'|'rejected';effect:'none';operationalExecution:false;resultHash:string;
}
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const keys=(o:object,k:string)=>Object.keys(o).sort().join(',')===k;
function checkedText(bytes:Uint8Array):string{
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<1||bytes.byteLength>DIAGNOSTIC_POLICY.maxBytes)throw Error('Snapshot size denied');
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
 if(text.includes('\0'))throw Error('Binary snapshot denied');
 return text;
}
export function freezeFixture(bytes:Uint8Array,expected:boolean,observedAt:number):DiagnosticManifest{
 checkedText(bytes);
 if(typeof expected!=='boolean'||!Number.isSafeInteger(observedAt)||observedAt<0)throw Error('Invalid predeclared oracle');
 return{schema:'EDEN-DIAGNOSTIC-MANIFEST-1',policyHash:digest(DIAGNOSTIC_POLICY),source:{path:DIAGNOSTIC_POLICY.source,sha256:sha(bytes),bytes:bytes.byteLength},observedAt,sourceKind:'controlled',expected,oracle:'predeclared-fixture'};
}
export function analyzeFixture(manifest:DiagnosticManifest,bytes:Uint8Array):DiagnosticCandidate{
 checkedText(bytes);const m=structuredClone(manifest),copy=Buffer.from(bytes);
 if(!keys(m,'expected,observedAt,oracle,policyHash,schema,source,sourceKind')||!keys(m.source,'bytes,path,sha256')||digest(m)!==digest(freezeFixture(copy,m.expected,m.observedAt)))throw Error('Manifest or snapshot mismatch');
 return analyzeKernel(m,copy,'controlled',digest(m));
}
export interface MethodResources{method:'council'|'conventional';elapsedMs:number;cpuUserUs:number;cpuSystemUs:number;rssBefore:number;rssAfter:number}
export function analyzeReviewedLocal(bytes:Uint8Array,expected:boolean,at:number,manifestHash:string,onMethod?:(m:MethodResources)=>void):DiagnosticCandidate{if(!/^[a-f0-9]{64}$/.test(manifestHash))throw Error('Reviewed manifest hash required');return analyzeKernel(freezeFixture(bytes,expected,at),Buffer.from(bytes),'real',manifestHash,onMethod);}
function analyzeKernel(m:DiagnosticManifest,copy:Buffer,kind:'controlled'|'real',manifestHash:string,onMethod?:(m:MethodResources)=>void):DiagnosticCandidate{
 const text=checkedText(copy);
 // Same literal predicate as the existing authorized analyze-source tool.
 const present=/child\.stderr\.on\('data',\(\)=>\{failed=true;\}\)/.test(text);
 const observation:Observation={id:kind==='real'?'EDEN-LOCAL-DIAGNOSTIC':'EDEN-FIXTURE-DIAGNOSTIC',domain:'CHX-10',source:{kind,path:DIAGNOSTIC_POLICY.source,sha256:m.source.sha256,toolId:'analyze-source',observedAt:m.observedAt},need:present,effect:'read-local',target:'runtime',evidenceQuality:5,utility:4,impact:3,urgency:2,risk:1,cost:1,confidence:5};
 const evaluate=(method:'council'|'conventional')=>{const start=performance.now(),cpu=process.cpuUsage(),rssBefore=process.memoryUsage().rss,result=evaluateCycle(kind==='real'?'ALBEDRIO-EDEN-LOCAL':'ALBEDRIO-EDEN-FIXTURE',[observation],m.observedAt,method,[]);if(onMethod){const used=process.cpuUsage(cpu);onMethod({method,elapsedMs:performance.now()-start,cpuUserUs:used.user,cpuSystemUs:used.system,rssBefore,rssAfter:process.memoryUsage().rss});}return result;};
 const council=evaluate('council'),conventional=evaluate('conventional');
 const matches=present===m.expected;
 const body:Omit<DiagnosticCandidate,'resultHash'>={schema:'EDEN-DIAGNOSTIC-CANDIDATE-1',manifestHash,sourceHash:m.source.sha256,criterion:DIAGNOSTIC_POLICY.criterion,patternPresent:present,council,conventional,metrics:{councilEvaluations:council.resources.individualEvaluations,conventionalEvaluations:conventional.resources.individualEvaluations,councilProposals:council.proposals.length,conventionalProposals:conventional.proposals.length,correctness:matches?'matched-oracle':'oracle-mismatch',modelCalls:0,tokens:0},verdict:!matches?'rejected':present?'diagnostic-proposed':'abstained',effect:'none',operationalExecution:false};
 return{...body,resultHash:digest(body)};
}
export function verifyDiagnosticCandidate(manifest:DiagnosticManifest,bytes:Uint8Array,candidate:DiagnosticCandidate):boolean{
 try{return cycleValid(candidate.council)&&cycleValid(candidate.conventional)&&digest(candidate)===digest(analyzeFixture(manifest,bytes));}catch{return false;}
}
