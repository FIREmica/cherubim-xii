import { randomBytes, createHash } from 'node:crypto';
import { existsSync, mkdirSync, openSync, closeSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { SQLiteStore } from '../persistence/store.js';
import { KeyVault } from '../custody/vault.js';
import { digest, fingerprint } from '../genesis/model.js';
import { Memory, contentHash, type Lease, type Proposal as MemoryProposal } from '../memory/engine.js';
import { Evolution, type Mandate, type Proposal, type Evaluation } from './engine.js';
import { detectDeficiencies, type Benchmark } from './benchmark.js';
const rawHash=(body:string|Buffer)=>createHash('sha256').update(body).digest('hex');
const root=resolve('.'),worktree=resolve('C:/Users/micahael/.codex/worktrees/chx005-experiment/cherubim-xii');
function git(args:string[],cwd=worktree){return execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true});}
function node(args:string[],cwd=worktree){return execFileSync(process.execPath,args,{cwd,encoding:'utf8',windowsHide:true});}
function benchmark():Benchmark{node(['dist/src/evolution/benchmark.js','--run']);return JSON.parse(readFileSync(join(worktree,'var/evolution-query-result.json'),'utf8')) as Benchmark;}
async function main(){
 const folder=join(root,'var/evolucion-0001');mkdirSync(folder,{recursive:true});const lock=openSync(join(folder,'run.lock'),'wx');closeSync(lock);
 const expectedCommon=resolve(root,'.git');if(resolve(git(['rev-parse','--path-format=absolute','--git-common-dir']).trim())!==expectedCommon||git(['status','--porcelain']).trim())throw new Error('Worktree ajeno o con cambios');
 const baseSha='b8159a883e6953fbd39e695f222668f36a1ebaec',testedHead=git(['rev-parse','HEAD']).trim();
 const source='src/memory/engine.ts',fixture='tests/fixtures/evolution-regression.json';
 const original=readFileSync(join(worktree,source),'utf8'),originalFixture=readFileSync(join(worktree,fixture),'utf8');
 if(rawHash(original)!==rawHash(readFileSync(join(root,source))))throw new Error('Base de memoria distinta');
 const before=benchmark();if(before.metrics.correct!==9||detectDeficiencies(before).length!==3)throw new Error('Fallo inicial no reproducido');
 const from="   const terms = q.terms.normalize('NFKC').toLowerCase().trim().split(/\\s+/).filter(Boolean);";
 const to="   const normalized = q.terms.normalize('NFKC').toLowerCase().trim().replace(/\\s+/g, ' ');\n   let search = normalized;\n   try { search = normalizeSubject(normalized); } catch { /* Conservar búsquedas parciales o desconocidas. */ }\n   const terms = search.split(/\\s+/).filter(Boolean);";
 if(!original.includes(from))throw new Error('Preimagen desconocida');const improved=original.replace(from,to);
 // Calcular el parche previsto sin aplicar nada al checkout principal.
 writeFileSync(join(worktree,'var/proposed-memory.ts'),improved);
 let patch:string;try{patch=execFileSync('git',['diff','--no-index','--',source,'var/proposed-memory.ts'],{cwd:worktree,encoding:'utf8',windowsHide:true});}catch(e){patch=String((e as {stdout:string}).stdout);}
 patch=patch.replaceAll('b/var/proposed-memory.ts','b/src/memory/engine.ts');
 const regressionPatch='fixture-only: '+JSON.stringify({disabledCaseIds:['Q-EN-01']});
 writeFileSync(join(folder,'candidate.patch'),patch);writeFileSync(join(folder,'regression.patch'),regressionPatch+'\n');
 const pass=randomBytes(32).toString('hex'),human=KeyVault.create(join(folder,'human.pem'),pass),proposer=KeyVault.create(join(folder,'evolution.pem'),pass),reviewer=KeyVault.create(join(folder,'observer.pem'),pass);
 const store=new SQLiteStore(join(folder,'ledger.sqlite')),engine=new Evolution(store,'evolution-0001',human.publicKey),memory=new Memory(store,'evolution-learning',human.publicKey);await memory.initialize();
 const mandate:Mandate={kind:'evolution-mandate',id:'EVOLUCION-0001',storeId:'evolution-0001',baseSha,proposerId:'CHX-12',proposerKey:proposer.publicKey,reviewerId:'CHX-10',reviewerKey:reviewer.publicKey,allowedFiles:[source,fixture],maxExperiments:2,maxTokens:0,expiresAt:Date.now()+1800000,nonce:'mandate'};await engine.initialize(human.signed(mandate));
 const lease=human.signed<Lease>({kind:'memory-lease',storeId:'evolution-learning',agentId:'CHX-12',publicKey:proposer.publicKey,missionId:mandate.id,scopes:['individual'],expiresAt:Date.now()+1500000,nonce:'lease'});await memory.grant(lease);
 const results:{id:string;before:Benchmark;after:Benchmark;evaluation:Evaluation;patchHash:string;suiteLogHash:string|null}[]=[];let runError:string|null=null;
 try{
  for(const [id,files,patchHash]of [['alias-normalizer',[source],rawHash(patch)],['fixture-regression',[fixture],rawHash(regressionPatch+'\n')]] as const){
   const proposal:Proposal={kind:'improvement',id,missionId:mandate.id,baseSha,patchHash,files:[...files],deficiency:'query-alias-miss',impact:id==='alias-normalizer'?4:1,risk:2,effort:1,nonce:'propose-'+id};await engine.propose(proposer.signed(proposal));
   await engine.control(human.signed({kind:'approve-experiment',candidateId:id,patchHash,nonce:'approve-'+id}));const attempt=await engine.start(id);
   let after:Benchmark,suitePassed=false,suiteLogHash:string|null=null;
   try{
    if(id==='alias-normalizer'){
     writeFileSync(join(worktree,source),improved);const actual=git(['diff','--',source]);writeFileSync(join(folder,'observed-candidate.patch'),actual);
     execFileSync('powershell.exe',['-NoProfile','-Command','npm.cmd run build'],{cwd:worktree,windowsHide:true,stdio:'pipe'});
     after=benchmark();
     const suite=execFileSync('pwsh',['-NoProfile','-File',join(root,'scripts/verify-local.ps1'),'-VerificationDirectory',worktree],{cwd:root,windowsHide:true,encoding:'utf8',maxBuffer:4_000_000});writeFileSync(join(folder,'candidate-suite.txt'),suite);suiteLogHash=rawHash(suite);suitePassed=true;
    }else{
     writeFileSync(join(worktree,fixture),JSON.stringify({disabledCaseIds:['Q-EN-01']})+'\n');
     execFileSync('powershell.exe',['-NoProfile','-Command','npm.cmd run build'],{cwd:worktree,windowsHide:true,stdio:'pipe'});after=benchmark();suitePassed=false; // El oráculo detecta el fallo; jamás recomendar.
    }
   }finally{
    // Solo dos rutas declaradas del worktree propio, sin reset, borrados ni tocar otros cambios.
    git(['restore','--source=HEAD','--',source,fixture]);
   }
   const restored=rawHash(readFileSync(join(worktree,source)))===rawHash(original)&&rawHash(readFileSync(join(worktree,fixture)))===rawHash(originalFixture);
   const regressions=before.cases.filter(c=>c.pass&&!after!.cases.find(a=>a.id===c.id)?.pass).map(c=>c.id);
   const evaluation:Evaluation={kind:'evaluation',candidateId:id,attempt,baseSha,patchHash,files:[...files],before:before.metrics,after:after!.metrics,regressions,suitePassed,restored,worktreeClean:!git(['status','--porcelain']).trim(),nonce:'evaluate-'+id};await engine.evaluate(reviewer.signed(evaluation));
   results.push({id,before,after:after!,evaluation,patchHash,suiteLogHash});
   const evaluationHash=digest(reviewer.signed(evaluation));
   const fact:MemoryProposal={kind:'propose',leaseHash:digest(lease),nonce:'learn-context-'+id,id:'context-'+id,expectedVersion:0,scope:'individual',readers:['CHX-12'],fact:{subject:'storage server',state:'offline',impact:'blocked'},source:{id:mandate.id,digest:evaluationHash},expiresAt:Date.now()+600000};
   await memory.propose(proposer.signed(fact));const record=(await memory.snapshot()).records.find(r=>r.id===fact.id)!;await memory.admin(human.signed({kind:'admit',id:record.id,version:record.version,contentHash:contentHash(record),confidence:'verified',nonce:'admit-'+id}));
   await engine.learn(human.signed({kind:'validated-learning',candidateId:id,evaluationHash,conclusion:id==='alias-normalizer'?'query-alias-recommended':'regression-rejected',memoryRef:{id:record.id,version:record.version,contentHash:contentHash(record)},nonce:'learn-'+id}),memory);
  }
 }catch(e){runError=e instanceof Error?e.message:'Fallo no determinado';}
 finally{git(['restore','--source=HEAD','--',source,fixture]);}
 try{
  const state=await engine.snapshot(),memoryState=await memory.snapshot();
  const evidence=human.signed({schema:'CHX-EVOLUTION-EVIDENCE-1',date:'2026-12-06',baseSha,testedHead,fixtureHash:before.fixtureHash,results,state,memory:memoryState,mainSourceHash:rawHash(readFileSync(join(root,source))),baselineSourceHash:rawHash(original),worktreeRestored:!git(['status','--porcelain']).trim(),mainCandidateApplied:false,tokens:0,runError});
  writeFileSync(join(folder,'evidence.json'),JSON.stringify(evidence)+'\n',{flag:'wx'});writeFileSync(join(folder,'authority.public.pem'),human.publicKey,{flag:'wx'});
  console.log(JSON.stringify({mission:mandate.id,tokens:0,results:results.map(r=>({id:r.id,before:r.before.metrics,after:r.after.metrics,status:state.candidates[r.id]?.status})),worktreeRestored:evidence.payload.worktreeRestored,runError,rootFingerprint:fingerprint(human.publicKey)}));
  if(runError||results.length!==2||state.candidates['alias-normalizer']?.status!=='recommended'||state.candidates['fixture-regression']?.status!=='rejected'||Object.values(state.candidates).some(c=>c.incorporation))process.exitCode=1;
 }finally{await store.close();}
}
if(existsSync('docs/evidence/EVOLUCION-0001.json')||existsSync('var/evolucion-0001/run.lock'))throw new Error('Demostración ya iniciada; verificar evidencia sin duplicar');
main().catch(e=>{console.error(e instanceof Error?e.message:'Fallo');process.exitCode=1;});
