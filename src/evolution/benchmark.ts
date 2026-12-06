import { generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { performance } from 'node:perf_hooks';
import { SQLiteStore } from '../persistence/store.js';
import { canonical, digest } from '../genesis/model.js';
import { Memory, contentHash, type Lease, type Proposal } from '../memory/engine.js';
import type { Metrics } from './engine.js';
interface QueryCase {id:string;terms:string;agent:string;expected:string[]}
export interface CaseResult {id:string;expected:string[];actual:string[];pass:boolean;latencyMs:number}
export interface Benchmark {fixtureHash:string;disabledCaseIds:string[];metrics:Metrics;cases:CaseResult[]}
function signer(){const p=generateKeyPairSync('ed25519');return{key:p.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')})};}
export function detectDeficiencies(b:Benchmark):{code:'query-alias-miss';caseId:string}[]{return b.cases.filter(c=>!c.pass&&c.id.startsWith('Q-ES')).map(c=>({code:'query-alias-miss',caseId:c.id}));}
export async function runBenchmark(disabledCaseIds:string[]):Promise<Benchmark>{
 const cases=JSON.parse(readFileSync('tests/fixtures/evolution-queries.json','utf8')) as QueryCase[];
 if(disabledCaseIds.some(id=>!cases.some(c=>c.id===id)))throw new Error('Fixture de regresión desconocido');
 const folder=mkdtempSync(join(tmpdir(),'chx-evolution-benchmark-')),store=new SQLiteStore(join(folder,'state.sqlite'));
 const human=signer(),agents=new Map(['CHX-11','CHX-03','CHX-08'].map(id=>[id,signer()])),leases=new Map<string,string>();let nonce=0;
 const memory=new Memory(store,'benchmark',human.key);await memory.initialize();
 try{
  for(const [id,key]of agents){const lease=human.signed<Lease>({kind:'memory-lease',storeId:'benchmark',agentId:id,publicKey:key.key,missionId:'EVOLUCION-0001',scopes:['collective','individual'],expiresAt:Date.now()+600000,nonce:'op-'+(++nonce)});await memory.grant(lease);leases.set(id,digest(lease));}
  for(const [id,subject,scope]of [['F-STORE','storage server','collective'],['F-WEB','web server','collective'],['F-NOTICE','notice','collective'],['F-PRIVATE','storage server','individual']] as const){
   const proposal:Proposal={kind:'propose',leaseHash:leases.get('CHX-11')!,nonce:'op-'+(++nonce),id,expectedVersion:0,scope,readers:scope==='individual'?['CHX-11','CHX-08']:['CHX-11'],fact:{subject,state:subject==='notice'?'notice':'offline',impact:subject==='notice'?'none':'blocked'},source:{id,digest:digest([id,subject])},expiresAt:Date.now()+300000};
   await memory.propose(agents.get('CHX-11')!.signed(proposal));const r=(await memory.snapshot()).records.find(r=>r.id===id)!;await memory.admin(human.signed({kind:'admit',id,version:1,contentHash:contentHash(r),confidence:'verified',nonce:'op-'+(++nonce)}));
  }
  const results:CaseResult[]=[];let errors=0;
  for(const c of cases){const start=performance.now();let actual:string[]=[];
   try{const found=await memory.query(agents.get(c.agent)!.signed({kind:'query',leaseHash:leases.get(c.agent)!,nonce:'op-'+(++nonce),terms:c.terms,limit:8}));actual=disabledCaseIds.includes(c.id)?[]:found.map(r=>r.id).sort();}catch{errors++;}
   results.push({id:c.id,expected:[...c.expected].sort(),actual,pass:digest(actual)===digest([...c.expected].sort()),latencyMs:performance.now()-start});
  }
  return{fixtureHash:digest(cases),disabledCaseIds,metrics:{correct:results.filter(r=>r.pass).length,total:results.length,errors,latencyMs:results.reduce((n,r)=>n+r.latencyMs,0),tokens:0},cases:results};
 }finally{await store.close();const owned=resolve(folder);if(dirname(owned)!==resolve(tmpdir())||!basename(owned).startsWith('chx-evolution-benchmark-'))throw new Error('Ruta temporal no propia');rmSync(owned,{recursive:true,force:true});}
}
if(process.argv.includes('--run')){
 const regression=JSON.parse(readFileSync('tests/fixtures/evolution-regression.json','utf8')) as {disabledCaseIds:string[]};
 const result=await runBenchmark(regression.disabledCaseIds);mkdirSync('var',{recursive:true});writeFileSync('var/evolution-query-result.json',JSON.stringify(result)+'\n');console.log(JSON.stringify({metrics:result.metrics,deficiencies:detectDeficiencies(result)}));
}
