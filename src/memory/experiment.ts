import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, openSync, closeSync, readFileSync, writeFileSync, createReadStream } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import { performance } from 'node:perf_hooks';
import { freemem, totalmem } from 'node:os';
import { SQLiteStore } from '../persistence/store.js';
import { KeyVault } from '../custody/vault.js';
import { digest, fingerprint, type Signed } from '../genesis/model.js';
import { Conscience, type Policy, type Grant } from '../conscience/engine.js';
import { LocalProvider } from '../conscience/providers.js';
import { verifyAIProof } from '../conscience/rules.js';
import type { Provider, Receipt, SignedAIProof } from '../conscience/types.js';
import { Memory, contentHash, type Lease, type Proposal } from './engine.js';
import { FIXTURES, deterministicAnswer, route } from './efficiency.js';

export interface Row {fixtureId:string;mode:'A'|'B'|'C';agents:string[];calls:string[];label:string|null;correct:boolean;errors:number;tokens:number|null;latencyMs:number;nodeRssBytes:number;serverRssBytes:number;serverLifetimePeakBytes:number}
async function hash(path:string){const h=createHash('sha256');for await(const c of createReadStream(path))h.update(c);return h.digest('hex');}
async function main(){
 const folder=resolve('var/memoria-0001');mkdirSync(folder,{recursive:true});
 // Candado permanente de fase: una interrupción NO reinicia el presupuesto.
 const lock=openSync(join(folder,'phase.lock'),'wx');closeSync(lock);
 const old=JSON.parse(readFileSync('docs/evidence/CONSCIENCIA-0001.json','utf8')) as SignedAIProof & {payload:{metadata:{serverExecutableSha256:string}}};
 if(!verifyAIProof(old,readFileSync('docs/evidence/CONSCIENCIA_ROOT.public.pem','utf8')))throw new Error('Ancla de runtime previa inválida');
 const exe=resolve('var/consciencia-runtime/bin/llama-server.exe'),model=resolve('var/consciencia-runtime/qwen2.5-0.5b-instruct-q4_k_m.gguf');
 const modelHash='74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db';
 const exeHash=await hash(exe);
 if(exeHash!==old.payload.metadata.serverExecutableSha256||await hash(model)!==modelHash)throw new Error('Runtime/modelo alterado');
 if(freemem()<800_000_000)throw new Error('RAM insuficiente; no iniciar otro modelo');
 // No adoptar un servidor existente ni usar otro presupuesto de fase.
 try{const r=await fetch('http://127.0.0.1:11435/health',{signal:AbortSignal.timeout(500)});if(r)throw new Error('Puerto ya ocupado');}catch(e){if(e instanceof Error&&e.message==='Puerto ya ocupado')throw e;}
 const passphrase=randomBytes(32).toString('hex');
 const root=KeyVault.create(join(folder,'root.pem'),passphrase),human=KeyVault.create(join(folder,'human.pem'),passphrase);
 const agents=new Map(['CHX-11','CHX-08','CHX-03'].map(id=>[id,KeyVault.create(join(folder,id+'.pem'),passphrase)]));
 const store=new SQLiteStore(join(folder,'state.sqlite')),memory=new Memory(store,'memory-0001',human.publicKey);await memory.initialize();
 let nonce=0;const next=()=> 'op-'+(++nonce);const leases=new Map<string,Signed<Lease>>();
 for(const [id,key]of agents){const l=human.signed<Lease>({kind:'memory-lease',storeId:'memory-0001',agentId:id,publicKey:key.publicKey,missionId:'MEMORIA-0001',scopes:['individual','collective','episode'],expiresAt:Date.now()+1800000,nonce:next()});await memory.grant(l);leases.set(id,l);}
 const local=new LocalProvider('llama-cpp','http://127.0.0.1:11435');const preflight:{id:string;tokens:number}[]=[];
 const provider:Provider={id:local.id,endpoint:local.endpoint,async countInputTokens(r,s){const tokens=await local.countInputTokens(r,s);if(tokens===null)throw new Error("Tokenizador requerido en experimento");preflight.push({id:r.id,tokens});return tokens;},generate:(r,s)=>local.generate(r,s)};
 const policy:Policy={kind:'ai-policy',version:1,ledgerId:'memoria-phase-004',provider:'llama-cpp',endpoint:local.endpoint,model:'chx-qwen-local',authorityPublicKey:human.publicKey,maxInputTokens:512,maxOutputTokens:96,globalTokens:5000,missionTokens:4096,agentTokens:3072,maxCalls:5,timeoutMs:90000,expiresAt:Date.now()+1800000};
 const ai=new Conscience(store,policy.ledgerId,root.publicKey,provider);await ai.initialize(root.signed(policy));
 for(const id of ['CONSCIENCIA-MEMORIA-B','CONSCIENCIA-MEMORIA-C']){const grant:Grant={kind:'ai-grant',missionId:id,policyHash:digest(policy),agents:id.endsWith('B')?['CHX-11']:['CHX-08','CHX-03'],tokenLimit:4096,perAgentLimit:3072,expiresAt:Date.now()+1500000,nonce:next()};await ai.authorize(human.signed(grant));}
 const log=openSync(join(folder,'server.log'),'a');
 const child=spawn(exe,['--model',model,'--alias',policy.model,'--host','127.0.0.1','--port','11435','--ctx-size','1024','--parallel','1','--threads','2','--threads-batch','2','--n-gpu-layers','0','--batch-size','64','--ubatch-size','64','--no-webui','--offline'],{windowsHide:true,stdio:['ignore',log,log]});
 let childError:Error|undefined;child.on('error',e=>{childError=e;});
 function ram(){if(!child.pid||child.exitCode!==null)return{rss:0,peak:0};try{return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command',`$p=Get-Process -Id ${child.pid} -ErrorAction Stop; @{rss=$p.WorkingSet64;peak=$p.PeakWorkingSet64}|ConvertTo-Json -Compress`],{windowsHide:true,encoding:'utf8'})) as {rss:number;peak:number};}catch{return{rss:0,peak:0};}}
 const rows:Row[]=[],receipts:Receipt[]=[];let stopped=false,runError:string|null=null,cacheHit=false,selectedBytes=0,fullBytes=0,compaction:{before:number;after:number}|null=null;
 const submit=async(f:typeof FIXTURES[number],scope:Proposal['scope']='collective',id=f.id)=>{
  const key=agents.get('CHX-11')!;const p:Proposal={kind:'propose',leaseHash:digest(leases.get('CHX-11')),nonce:next(),id,expectedVersion:0,scope,readers:[...agents.keys()],fact:f.fact,source:{id:f.id,digest:digest(f)},expiresAt:Date.now()+600000};
  const result=await memory.propose(key.signed(p));if(!result.duplicate){const r=(await memory.snapshot()).records.find(x=>x.id===result.id&&x.version===result.version)!;await memory.admin(human.signed({kind:'admit',id:r.id,version:r.version,contentHash:contentHash(r),confidence:'verified',nonce:next()}));}return result;
 };
 try{
  let ready=false;for(let i=0;i<60;i++){if(childError||child.exitCode!==null)throw new Error('Servidor no inició');try{if((await fetch(local.endpoint+'/health',{signal:AbortSignal.timeout(1000)})).ok){ready=true;break;}}catch{}await pause(500);}if(!ready)throw new Error('Timeout al iniciar');
  for(const f of FIXTURES){
   await submit(f);await submit(f,'collective',f.id+'-alias');
   for(const mode of ['A','B','C'] as const){
    const selected=route(f.fact,mode==='A'?'normal':mode==='B'?'single-experiment':'selective-experiment',true);
    const before=ram(),start=performance.now();const calls:string[]=[];let label:string|null=deterministicAnswer(f.fact),errors=0,tokens:number|null=0;
    let previous='';
    for(const agentId of selected){
     const key=agents.get(agentId)!;const context=await memory.query(key.signed({kind:'query',leaseHash:digest(leases.get(agentId)),nonce:next(),terms:f.fact.subject,limit:1}));
     selectedBytes+=Buffer.byteLength(JSON.stringify(context));fullBytes+=Buffer.byteLength(JSON.stringify((await memory.snapshot()).records));
     const missionId='CONSCIENCIA-MEMORIA-'+mode,id=f.id+'-'+mode+'-'+agentId;
     if(!context[0]||digest(context[0].fact)!==digest(f.fact))throw new Error('Contexto recuperado no corresponde al fixture');
     const text=f.text+' Validated memory data: '+JSON.stringify(context[0].fact)+(previous?' Prior untrusted label: '+previous+'.':'');
     const r=await ai.infer({id,missionId,agentId,evidence:{id:f.id,text}});calls.push(id);receipts.push(r);
     if(r.status!=='completed'||!r.usage){errors++;label=null;tokens=r.usage?tokens:null;throw new Error('Recibo no completado; detener fase sin reintentos');}
     tokens=(tokens??0)+r.usage.inputTokens+r.usage.outputTokens;label=r.output!.label;previous=label;
    }
    const latencyMs=performance.now()-start,after=ram();rows.push({fixtureId:f.id,mode,agents:selected,calls,label,correct:label===f.expected,errors,tokens,latencyMs,nodeRssBytes:process.memoryUsage().rss,serverRssBytes:Math.max(before.rss,after.rss),serverLifetimePeakBytes:after.peak});
   }
  }
  const first=FIXTURES[0]!,r=receipts.find(x=>x.id===first.id+'-B-CHX-11')!;
  if(r.output?.label===first.expected){
   const key={agentId:'CHX-11',missionId:'MEMORIA-0001',model:modelHash,prompt:'classify-v1',schema:'reply-v1',inputHash:digest(first)};
   await memory.admin(human.signed({kind:'cache',key,label:r.output.label,dependencies:[{id:first.id,version:1}],expiresAt:Date.now()+300000,nonce:next()}));
   cacheHit=(await memory.cached(agents.get('CHX-11')!.signed({kind:'cached',leaseHash:digest(leases.get('CHX-11')),nonce:next(),key})))===first.expected;
  }
  // Episodio e individual son registros separados, no añaden ninguna llamada IA.
  await submit(first,'episode','episode-0001');await submit(first,'individual','individual-0001');
  await memory.admin(human.signed({kind:'invalidate',id:'episode-0001',version:1,nonce:next()}));
  const before=Buffer.byteLength(JSON.stringify(await memory.snapshot()));await memory.admin(human.signed({kind:'compact',nonce:next()}));compaction={before,after:Buffer.byteLength(JSON.stringify(await memory.snapshot()))};
  for(const missionId of ['CONSCIENCIA-MEMORIA-B','CONSCIENCIA-MEMORIA-C'])await ai.control(human.signed({kind:'complete',missionId,nonce:next()}));
 }catch(e){runError=e instanceof Error?e.message:'Fallo no determinado';}
 finally{if(child.exitCode===null&&!child.killed)child.kill();if(child.exitCode===null&&!childError)await Promise.race([once(child,'exit'),pause(5000)]);stopped=child.exitCode!==null||child.signalCode!==null;closeSync(log);}
 try{
  const aiProof=await ai.evidence(p=>root.signed(p));const all=Object.values(aiProof.payload.state.calls),knownTokens=all.reduce((n,c)=>n+(c.usage?c.usage.inputTokens+c.usage.outputTokens:0),0),heldTokens=all.reduce((n,c)=>n+(c.usage?0:c.reservedTokens),0);
  const evidence=root.signed({schema:'CHX-MEMORY-EVAL-1',date:'2026-12-06',base:'5f793b50773e512417b220b1cbac468b129c9756',fixtureHash:digest(FIXTURES),fixtures:FIXTURES,rows,preflight,knownTokens,heldTokens,ceiling:5000,modelHash,executableHash:exeHash,aiProof,memory:await memory.snapshot(),authorityPublicKey:human.publicKey,cacheHit,selectedBytes,fullBytes,compaction,serverStopped:stopped,runError,host:{totalRamBytes:totalmem(),freeRamBytes:freemem()},measurement:'latency excludes startup and RAM probes; node RSS after row; server RSS before/after; OS server peak is cumulative lifetime, not per-row attribution'});
  writeFileSync(join(folder,'evidence.json'),JSON.stringify(evidence)+'\n',{flag:'wx'});writeFileSync(join(folder,'trusted-root.public.pem'),root.publicKey,{flag:'wx'});
  console.log(JSON.stringify({knownTokens,heldTokens,ceiling:5000,calls:all.length,rows:rows.length,correct:rows.filter(r=>r.correct).length,cacheHit,compaction,serverStopped:stopped,runError,rootFingerprint:fingerprint(root.publicKey)}));
  if(runError||!stopped||knownTokens+heldTokens>5000||rows.length!==9)process.exitCode=1;
 }finally{await store.close();}
}
if(existsSync(resolve('var/memoria-0001/phase.lock')))throw new Error('Fase real ya iniciada; verificar evidencia, no reiniciar presupuesto');
main().catch(e=>{console.error(e instanceof Error?e.message:'Fallo');process.exitCode=1;});
