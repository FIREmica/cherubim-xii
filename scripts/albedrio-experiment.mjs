import assert from 'node:assert/strict';
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {performance} from 'node:perf_hooks';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from '@playwright/test';
import {startConsole} from '../dist/src/console/server.js';
import {compare,comparableInput} from '../dist/src/council/benchmark.js';
import {executionPlan} from '../dist/src/council/model.js';
import {digest} from '../dist/src/genesis/model.js';
import {SQLiteStore} from '../dist/src/persistence/store.js';
import {KeyVault} from '../dist/src/custody/vault.js';
import {OperationQueue} from '../dist/src/operation/queue.js';
import {FileStop} from '../dist/src/operation/stop.js';
import {makeSpec,executeSpec} from '../dist/src/operation/tasks.js';
import {launchWorker} from '../dist/src/operation/runtime.js';

const directory=resolve('var/albedrio-0001');
if(existsSync(directory))throw new Error('ALBEDRIO-0001 ya iniciado: recuperar, no repetir el experimento');
mkdirSync(directory,{recursive:true});writeFileSync(join(directory,'run.lock'),'CHX-009 · una ejecución\n',{flag:'wx'});
let browser,app,keys,networkRequests=0;const canaries=[],pids=new Set();let stopped=false;
async function canary(port){const server=createServer((req,res)=>{networkRequests++;req.resume();res.writeHead(503);res.end('Inferencia bloqueada');});await new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',ok);});canaries.push(server);}
async function exerciseRecovery(){
 const folder=join(directory,'recovery');mkdirSync(folder,{recursive:true});
 writeFileSync(join(folder,'operation-root.public.pem'),keys.root.publicKey);
 const store=new SQLiteStore(join(folder,'operation.sqlite'));
 const queue=new OperationQueue(store,'ALBEDRIO-RECOVERY',keys.root.publicKey,new FileStop(join(folder,'operation-stop/ALBEDRIO-RECOVERY')));
 const workers=[];let result;
 try{
  const now=Date.now(),certificate=JSON.parse(readFileSync(join(directory,'public.json'),'utf8')).certificate;
  await queue.initialize(certificate,keys.human.signed({kind:'operation-policy',id:'OPERACION-ALBEDRIO-RECOVERY',storeId:'ALBEDRIO-RECOVERY',repository:process.cwd(),opensAt:now-1,endsAt:now+30000,leaseMs:250,unitLimit:3,maxJobs:3,maxAttempts:3,maxTokens:0,testMode:true}));
  const registered=[];
  for(const workerId of ['recovery-a','recovery-b','recovery-c']){const passphrase=randomBytes(32).toString('hex'),key=KeyVault.create(join(folder,'workers',workerId+'.pem'),passphrase);await queue.register(keys.human.signed({kind:'register-worker',workerId,agentId:'CHX-05',publicKey:key.publicKey,nonce:randomUUID()}));registered.push({workerId,passphrase,key});}
  const propose=async id=>{const spec=makeSpec(id,'synthetic-priority',process.cwd());await queue.propose(keys.human.signed({kind:'propose-job',spec,nonce:randomUUID()}));await queue.authorize(keys.human.signed({kind:'authorize-job',jobId:id,specHash:digest(spec),epoch:1,expiresAt:now+25000,maxAttempts:2,nonce:randomUUID()}));return spec;};
  const run=(index,holdMs)=>{const b=registered[index],w=launchWorker({directory:folder,database:'operation.sqlite',queueId:'ALBEDRIO-RECOVERY',workerId:b.workerId,passphrase:b.passphrase,holdMs});workers.push(w);pids.add(w.pid);return w;};
  const spec=await propose('OPERACION-ALBEDRIO-RECOVER');
  const a=run(0,1500),claim=await a.waitFor(e=>e.claimed===spec.id);a.stop();await a.done;await pause(350);
  const b=run(1,0);await b.done;
  await assert.rejects(queue.complete(registered[0].key.signed({kind:'complete',workerId:'recovery-a',jobId:spec.id,fence:claim.fence,nonce:randomUUID(),result:executeSpec(spec,process.cwd())})));
  const cancelled=await propose('OPERACION-ALBEDRIO-CANCEL');const c=run(2,1500);await c.waitFor(e=>e.claimed===cancelled.id);
  await queue.control(keys.human.signed({kind:'cancel',jobId:cancelled.id,nonce:randomUUID()}));await queue.emergencyStop(keys.root.signed({kind:'emergency-stop',nonce:randomUUID()}));await c.done;
  await queue.control(keys.human.signed({kind:'resume',nonce:randomUUID()}));
  const state=await queue.snapshot();assert.equal(state.jobs[spec.id].status,'completed');assert.equal(state.jobs[spec.id].attempts,2);assert.equal(state.jobs[cancelled.id].status,'cancelled');assert.equal(state.jobs[cancelled.id].result,null);
  result={controlled:true,state,staleRejected:true,singleCommittedResult:Object.values(state.jobs).filter(j=>j.result).length===1,processReceipts:await Promise.all(workers.map(async w=>({pid:w.pid,events:w.events,exit:await w.done,alive:w.alive}))),tokens:0};
 }finally{for(const w of workers)w.stop();await Promise.all(workers.map(w=>w.done));await store.close();}
 const reopened=new SQLiteStore(join(folder,'operation.sqlite'));try{const q=new OperationQueue(reopened,'ALBEDRIO-RECOVERY',keys.root.publicKey,new FileStop(join(folder,'operation-stop/ALBEDRIO-RECOVERY')));assert.deepEqual(await q.snapshot(),result.state);result.reopened=true;}finally{await reopened.close();}
 return result;
}
try{
 await canary(11434);await canary(11435);
 const passphrase=randomBytes(32).toString('hex');app=await startConsole({directory,port:3187});
 browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill(passphrase);await page.getByRole('button',{name:'Crear autoridad local',exact:true}).click();
 await page.locator('[data-module="council"]').click();await page.getByTestId('council-open').click();
 const snapshot=async()=>{const response=await page.request.get(app.origin+'/api/state');assert.equal(response.status(),200);return response.json();};
 const cycle=async(id,scenario,strategy='council')=>{await page.locator('input[name="councilId"]').fill(id);await page.locator('select[name="councilScenario"]').selectOption(scenario);await page.locator('select[name="councilStrategy"]').selectOption(strategy);await page.getByRole('button',{name:'Observar y evaluar',exact:true}).click();await page.locator(`[data-cycle="${id}"]`).waitFor();const state=await snapshot();return state.council.cycles.find(x=>x.cycle.id===id);};
 const cases=[],executions=[];
 for(const strategy of ['council','conventional']){
  const id=strategy==='council'?'ALBEDRIO-0001-REAL':'ALBEDRIO-0001-REFERENCE',start=performance.now();
  const item=await cycle(id,'real',strategy);assert.equal(item.job,null);assert.equal(item.authorization,null);
  const p=item.cycle.proposals.find(p=>p.status==='recommended');assert.ok(p);
  // No hay ejecución hasta el clic humano delegado expresamente por la orden CHX-009.
  assert.equal((await snapshot()).operation.queue.jobs[executionPlan(id,p).missionId],undefined);
  await page.locator(`[data-cycle="${id}"]`).getByRole('button',{name:'Autorizar iniciativa',exact:true}).click();
  await page.getByRole('button',{name:'Iniciar trabajador independiente',exact:true}).click();
  for(let n=0;n<200;n++){const state=await snapshot();for(const process of state.operation.processes)pids.add(process.pid);if(state.operation.queue.jobs[executionPlan(id,p).missionId]?.status==='completed'&&state.operation.processes.every(p=>!p.alive))break;await pause(50);}
  await page.getByRole('button',{name:'Actualizar',exact:true}).click();const state=await snapshot(),completed=state.council.cycles.find(c=>c.cycle.id===id);assert.equal(completed.job.status,'completed');assert.equal(completed.job.attempts,1);assert.equal(completed.job.result.collective.model.tokens,0);
  executions.push({strategy,cycleId:id,elapsedMs:performance.now()-start,verifiedResults:1,toolCalls:completed.job.result.collective.tasks.reduce((n,t)=>n+t.tools.length,0),queueAttempts:completed.job.attempts});
  if(strategy==='council')cases.push({scenario:'real',cycle:item.cycle});
 }
 const state=await snapshot();assert.equal(comparableInput(state.council.cycles[0].cycle),comparableInput(state.council.cycles[1].cycle));
 for(const scenario of ['insufficient','healthy','veto','costly']){const item=await cycle('ALBEDRIO-0001-'+scenario.toUpperCase(),scenario);cases.push({scenario,cycle:item.cycle});}
 const realCard=page.locator('[data-cycle="ALBEDRIO-0001-REAL"]');await realCard.getByRole('button',{name:'Verificar y proponer aprendizaje',exact:true}).click();assert.equal((await snapshot()).council.cycles[0].learning.status,'quarantine');await realCard.getByRole('button',{name:'Admitir aprendizaje revisado',exact:true}).click();assert.equal((await snapshot()).council.cycles[0].learning.status,'valid');
 await page.screenshot({path:join(directory,'consejo-desktop.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'EN',exact:true}).click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));await page.screenshot({path:join(directory,'consejo-mobile.png'),fullPage:true});
 await page.getByRole('button',{name:'Emergency stop',exact:true}).click();
 keys=app.service.unlock(passphrase);const recovery=await exerciseRecovery();
 const exported=await(await page.request.get(app.origin+'/api/evidence')).json();
 const comparison=compare(cases);assert.ok(comparison.rows.every(row=>row.falsePositives===0));assert.equal(networkRequests,0);
 await browser.close();browser=undefined;await app.close();app=undefined;
 const alive=[];for(const pid of pids){try{process.kill(pid,0);alive.push(pid);}catch{}}
 assert.equal(alive.length,0);stopped=true;
 const payload={schema:'CHX-ALBEDRIO-1',experiment:'ALBEDRIO-0001',order:'CHX-009',consoleEvidence:exported,comparison,executions,recovery,modelCanaryRequests:networkRequests,modelCalls:0,inferenceTokens:0,processesStopped:stopped,consoleStopped:true,ownedPids:[...pids],error:null};
 const proof=keys.root.signed(payload);writeFileSync(join(directory,'ALBEDRIO-0001.json'),JSON.stringify(proof)+'\n');writeFileSync(join(directory,'ALBEDRIO_ROOT.public.pem'),keys.root.publicKey);
 console.log(JSON.stringify({experiment:payload.experiment,cycles:exported.payload.council.cycles.length,executed:executions.length,decisions:exported.payload.council.cycles.filter(c=>c.cycle.strategy==='council').reduce((n,c)=>n+c.cycle.decisions.length,0),modelCanaryRequests:networkRequests,inferenceTokens:0,processesStopped:stopped,result:'completed'}));
}catch(error){writeFileSync(join(directory,'failure.json'),JSON.stringify({error:error instanceof Error?error.message:'error desconocido',networkRequests,doNotRepeat:true})+'\n');throw error;}
finally{if(browser)await browser.close();if(app)await app.close();for(const server of canaries)await new Promise(resolve=>server.close(resolve));}
