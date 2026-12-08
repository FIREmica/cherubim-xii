import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ConsoleService} from '../src/console/service.js';
import {Conscience} from '../src/conscience/engine.js';
import {LocalProvider} from '../src/conscience/providers.js';
import {SQLiteStore} from '../src/persistence/store.js';

test('CHX-008-R: autorizar y recuperar una misión determinista no crea concesiones IA', async()=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-hold-'));
 const service=new ConsoleService(directory), passphrase='synthetic-hold-test-passphrase-only';
 try {
  await service.setup(passphrase);const keys=service.unlock(passphrase);
  await service.action({kind:'operation-open'},keys);
  await service.action({kind:'operation-collective-propose',id:'CHX008-HOLD',objective:'Diagnosticar recursos del equipo y el estado del repositorio'},keys);
  await service.action({kind:'operation-authorize',id:'CHX008-HOLD'},keys);
  assert.equal(await service.store.read('chx008-inference'),undefined);
  await service.action({kind:'suspend'},keys);await service.action({kind:'recover'},keys);
  assert.equal(await service.store.read('chx008-inference'),undefined);
  const state=await service.state(false);
  assert.equal(state.budget.inferenceEnabled,false);
  assert.equal(state.agents.every(a=>!a.modelConnected),true);
 } finally {await service.close();rmSync(directory,{recursive:true,force:true});}
});

test('CHX-008-R: proveedor real queda bloqueado antes de reservar o contactar red', async t=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-hold-provider-'));
 const store=new SQLiteStore(join(directory,'test.sqlite'));
 const network=t.mock.method(globalThis,'fetch',async()=>{throw new Error('No debe contactar red');});
 try {
  const engine=new Conscience(store,'historical-ledger','unused-root',new LocalProvider('llama-cpp','http://127.0.0.1:11435'));
  await assert.rejects(engine.infer({id:'hold',missionId:'CONSCIENCIA-HOLD',agentId:'CHX-11',evidence:{id:'FIX-HOLD',text:'Synthetic'}}),/presupuesto histórico sin conciliar/);
  assert.equal(network.mock.callCount(),0);
  assert.equal(await store.read('historical-ledger'),undefined);
 } finally {await store.close();rmSync(directory,{recursive:true,force:true});}
});
