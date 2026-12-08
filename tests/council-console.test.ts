import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import {ConsoleService} from '../src/console/service.js';
import {ConsoleOperation} from '../src/console/operation.js';
import {executionPlan} from '../src/council/model.js';
import {validateSpec} from '../src/operation/tasks.js';

async function fixture(){
 mkdirSync('var',{recursive:true});const directory=mkdtempSync(join(resolve('var'),'council-test-')),service=new ConsoleService(directory),phrase='synthetic-council-console-passphrase';
 await service.setup(phrase);const keys=service.unlock(phrase),id='ALBEDRIO-T-'+randomUUID().slice(0,12).toUpperCase();
 const act=(input:Record<string,unknown>)=>service.action(input,keys);
 await act({kind:'council-open'});await act({kind:'council-observe',id,scenario:'real',strategy:'council'});
 const c=(await service.state(false)).council!.cycles.find(x=>x.cycle.id===id)!.cycle,p=c.proposals[0]!,plan=executionPlan(id,p);
 return{service,keys,id,p,plan,act,close:async()=>{await service.close();rmSync(directory,{recursive:true,force:true});const report=join('var/console/reports',plan.missionId+'.md');if(existsSync(report))rmSync(report);}};
}
test('Consejo usa trabajador, autorización humana separada y Memory con cuarentena/admisión',async()=>{
 const f=await fixture();try{
  assert.equal((await f.service.state(false)).operation.queue?.jobs[f.plan.missionId],undefined);
  await assert.rejects(f.act({kind:'council-learn',id:f.id}));
  await f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id});
  await f.act({kind:'operation-start'});
  for(let n=0;n<150;n++){if((await f.service.state(false)).operation.queue?.jobs[f.plan.missionId]?.status==='completed')break;await pause(50);}
  const completed=await f.service.state(false),job=completed.operation.queue!.jobs[f.plan.missionId]!;
  assert.equal(job.status,'completed');assert.equal(job.attempts,1);assert.equal(job.result!.collective!.model.tokens,0);assert.equal(await f.service.store.read('chx008-inference'),undefined);
  await f.act({kind:'council-learn',id:f.id});
  assert.equal((await f.service.state(false)).council!.cycles.find(c=>c.cycle.id===f.id)!.learning!.status,'quarantine');
  await f.act({kind:'council-admit',id:f.id});
  assert.equal((await f.service.state(false)).council!.cycles.find(c=>c.cycle.id===f.id)!.learning!.status,'valid');
  await f.act({kind:'council-observe',id:f.id+'-NEXT',scenario:'real',strategy:'council'});
  assert.equal((await f.service.state(false)).council!.cycles.find(c=>c.cycle.id===f.id+'-NEXT')!.cycle.proposals.length,0);
  if(job.spec.kind!=='collective-mission')throw new Error('Esperada misión colectiva');const {council: _link,...stripped}=job.spec;assert.equal(validateSpec(stripped),false);
 }finally{await f.close();}
});
test('cancelación, parada y recuperación no reautorizan ni duplican ejecución',async()=>{
 const f=await fixture();try{
  await f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id});await f.act({kind:'council-cancel',id:f.id});
  await f.act({kind:'operation-stop'});await f.act({kind:'suspend'});await f.act({kind:'recover'});await f.act({kind:'operation-resume'});
  await assert.rejects(f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id}));
  const state=await f.service.state(false);assert.equal(state.operation.queue!.jobs[f.plan.missionId]!.status,'cancelled');assert.equal(state.operation.queue!.jobs[f.plan.missionId]!.result,null);assert.equal(state.operation.queue!.units,0);
 }finally{await f.close();}
});
test('autorización interrumpida se recupera con la misma concesión y cola, sin reiniciar permisos',async t=>{
 const f=await fixture();try{
  const original=ConsoleOperation.prototype.proposeCollective;
  const intercepted=t.mock.method(ConsoleOperation.prototype,'proposeCollective',async()=>{throw new Error('Interrupción sintética antes de proponer en cola');});
  await assert.rejects(f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id}));intercepted.mock.restore();
  assert.equal(ConsoleOperation.prototype.proposeCollective,original);
  const before=(await f.service.state(false)).council!.cycles.find(c=>c.cycle.id===f.id)!.authorization;
  await f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id});
  const after=await f.service.state(false);assert.deepEqual(after.council!.cycles.find(c=>c.cycle.id===f.id)!.authorization,before);
  await f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id});assert.equal(Object.keys(after.operation.queue!.jobs).length,1);
  await f.act({kind:'operation-open'});await assert.rejects(f.act({kind:'council-authorize',id:f.id,proposalId:f.p.id}));
 }finally{await f.close();}
});
