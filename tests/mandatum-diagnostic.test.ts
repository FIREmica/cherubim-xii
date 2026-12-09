import {test} from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../src/genesis/model.js';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createToolRegistry} from '../src/collective/tools.js';
import {DIAGNOSTIC_POLICY,freezeFixture,analyzeFixture,verifyDiagnosticCandidate,type DiagnosticManifest} from '../src/mandatum/diagnostic.js';
const at=1700000000000;
const positive=Buffer.from("const failed = false;\nchild.stderr.on('data',()=>{failed=true;});\n");
const negative=Buffer.from("child.stderr.on('data', (chunk)=>recordDiagnostic(chunk));\n");
test('EDEN fixture predeclared positive oracle, same snapshot and criteria, no execution',()=>{
 const m=freezeFixture(positive,true,at),c=analyzeFixture(m,positive);
 assert.equal(c.verdict,'diagnostic-proposed');assert.equal(c.metrics.correctness,'matched-oracle');
 assert.equal(c.metrics.councilProposals,1);assert.equal(c.metrics.conventionalProposals,1);
 assert.equal(c.council.decisions.length,12);assert.deepEqual(c.council.observations,c.conventional.observations);
 assert.equal(c.operationalExecution,false);assert.equal(c.effect,'none');assert.equal(c.metrics.tokens,0);assert.equal(c.metrics.modelCalls,0);
 assert.equal(c.manifestHash,digest(m));assert.equal(c.council.observations[0]!.source.sha256,m.source.sha256);assert.ok(verifyDiagnosticCandidate(m,positive,c));
 assert.equal(digest(c),digest(analyzeFixture(m,positive)));
});
test('EDEN healthy fixture abstains without artificial proposals',()=>{
 const m=freezeFixture(negative,false,at),c=analyzeFixture(m,negative);
 assert.equal(c.verdict,'abstained');assert.equal(c.council.proposals.length,0);assert.equal(c.conventional.proposals.length,0);
 assert.ok(c.council.decisions.every(d=>d.stance==='abstain'));assert.ok(verifyDiagnosticCandidate(m,negative,c));
});
test('EDEN mismatched independent fixture oracle rejects without adjusting criterion',()=>{
 const m=freezeFixture(positive,false,at),c=analyzeFixture(m,positive);
 assert.equal(c.verdict,'rejected');assert.equal(c.metrics.correctness,'oracle-mismatch');assert.ok(verifyDiagnosticCandidate(m,positive,c));
});
test('EDEN frozen bytes, exact manifest schema and bounded UTF-8',()=>{
 const m=freezeFixture(positive,true,at);
 assert.throws(()=>analyzeFixture(m,negative));assert.throws(()=>analyzeFixture({...m,source:{...m.source,path:'.env'}},positive));
 assert.throws(()=>analyzeFixture({...m,policyHash:'a'.repeat(64)},positive));assert.throws(()=>analyzeFixture({...m,sourceKind:'real'} as unknown as DiagnosticManifest,positive));
 assert.throws(()=>analyzeFixture({...m,extra:1} as DiagnosticManifest,positive));
 for(const b of [Buffer.alloc(0),Buffer.alloc(DIAGNOSTIC_POLICY.maxBytes+1,65),Buffer.from([255]),Buffer.from([0])])assert.throws(()=>freezeFixture(b,true,at));
});
test('EDEN result verification rejects tampering even with recomputed outer hash',()=>{
 const m=freezeFixture(positive,true,at),c=analyzeFixture(m,positive);
 const modified=structuredClone(c);modified.metrics.councilEvaluations=0;
 const{resultHash:_,...body}=modified;modified.resultHash=digest(body);
 assert.equal(verifyDiagnosticCandidate(m,positive,modified),false);
 assert.equal(verifyDiagnosticCandidate(m,negative,c),false);
 assert.equal(verifyDiagnosticCandidate({...m,expected:false},positive,c),false);
});
test('EDEN literal criterion does not claim semantic truth or source contents',()=>{
 // A comment is enough to match the static pattern: document the limitation.
 const comment=Buffer.from("// child.stderr.on('data',()=>{failed=true;})\n// PRIVATE-FIXTURE-MARKER\n");
 const m=freezeFixture(comment,false,at),c=analyzeFixture(m,comment);
 assert.equal(c.patternPresent,true);assert.equal(c.verdict,'rejected');
 assert.equal(JSON.stringify(c).includes('PRIVATE-FIXTURE-MARKER'),false);
 assert.equal(c.council.observations[0]!.source.kind,'controlled');
});
test('EDEN frozen fixture criterion agrees with existing authorized analyzer on isolated files',async()=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-eden-fixture-'));
 try{
  mkdirSync(join(directory,'src','operation'),{recursive:true});
  const tools=createToolRegistry(),context={repository:directory,missionId:'CHX008-EDEN-FIXTURE',reportDirectory:'var/console/reports',memory:[]};
  for(const [bytes,expected] of [[positive,true],[negative,false]] as const){
   writeFileSync(join(directory,'src','operation','runtime.ts'),bytes);
   const m=freezeFixture(bytes,expected,at),c=analyzeFixture(m,bytes);
   const output=await tools.execute('analyze-source','CHX-04',{path:DIAGNOSTIC_POLICY.source},context);
   const value=output.output as {sha256:string;bytes:number;findings:unknown[]};
   assert.equal(value.sha256,m.source.sha256);assert.equal(value.bytes,m.source.bytes);
   assert.equal(value.findings.length>0,c.patternPresent);
   assert.equal(output.audit.allowed,true);assert.equal(output.audit.agentId,'CHX-04');
  }
 }finally{rmSync(directory,{recursive:true,force:true})}
});
