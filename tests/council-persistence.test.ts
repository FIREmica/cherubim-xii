import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,copyFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {canonical,digest,type Signed} from '../src/genesis/model.js';
import {SQLiteStore,PostgresStore,type DocumentStore} from '../src/persistence/store.js';
import {Council,sourceHash,observeAuthorized,verifyCouncil,type CouncilPolicy} from '../src/council/engine.js';
import {PURPOSES,CRITERIA,executionPlan,controlledObservation} from '../src/council/model.js';
function key(){const p=generateKeyPairSync('ed25519'),pem=p.publicKey.export({type:'spki',format:'pem'}).toString();return{pem,signed:<T>(payload:T):Signed<T>=>({payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')})};}
async function setup(store:DocumentStore,id='console-council'){
 const root=key(),human=key(),agent=key();const now=Date.now();let offset=0;
 const council=new Council(store,id,root.pem,()=>Date.now()+offset);
 const policy:CouncilPolicy={kind:'council-policy',id,authority:human.pem,constitutionHash:sourceHash('.','CONSTITUTION.md'),purposesHash:digest(PURPOSES),criteriaHash:digest(CRITERIA),expiresAt:now+600000,maxCycles:8,maxTokens:0};
 await council.initialize(root.signed(policy),root.signed);
 const observe=async(cycleId:string)=>{const observations=await observeAuthorized('.');return council.observe(human.signed({kind:'observe',id:cycleId,observations,strategy:'council',at:Date.now(),learnedKeys:[],nonce:randomUUID()}),root.signed);};
 return{council,root,human,agent,observe,advance:(ms:number)=>{offset+=ms;}};
}
test('Consejo persistente rechaza autoautorización y conserva propósitos, decisiones y firmas al reabrir',async()=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-council-'));let store=new SQLiteStore(join(directory,'state.sqlite'));
 try{
  const f=await setup(store),cycle=await f.observe('ALBEDRIO-PERSIST');const p=cycle.proposals[0]!;
  assert.equal(p.status,'recommended');assert.equal((await f.council.snapshot()).payload.grants[cycle.id],undefined);
  const auth={kind:'authorize' as const,cycleId:cycle.id,proposalId:p.id,queueId:'test-queue',planHash:digest(executionPlan(cycle.id,p)),observationHash:p.observationHash,expiresAt:cycle.expiresAt-1,nonce:randomUUID()};
  await assert.rejects(f.council.authorize(f.agent.signed(auth),f.root.signed));
  const link=await f.council.authorize(f.human.signed(auth),f.root.signed);
  await f.council.assertExecution(link,executionPlan(cycle.id,p),'.','test-queue');
  const before=await f.council.snapshot();assert.equal(verifyCouncil(before,f.root.pem),true);
  const tampered=structuredClone(before);tampered.payload.purposes=[];assert.equal(verifyCouncil(tampered,f.root.pem),false);
  await store.close();store=new SQLiteStore(join(directory,'state.sqlite'));
  const reopened=new Council(store,'console-council',f.root.pem);assert.deepEqual(await reopened.snapshot(),before);
  await reopened.assertExecution(link,executionPlan(cycle.id,p),'.','test-queue');
  await reopened.control(f.human.signed({kind:'cancel',cycleId:cycle.id,nonce:randomUUID()}),f.root.signed);
  await assert.rejects(reopened.assertExecution(link,executionPlan(cycle.id,p),'.','test-queue'));
 }finally{await store.close();rmSync(directory,{recursive:true,force:true});}
});
test('veto, fuentes cambiadas y caducidad no se eluden con firma humana',async()=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-veto-')),store=new SQLiteStore(join(directory,'state.sqlite'));
 try{
  const f=await setup(store),now=Date.now();
  const veto=await f.council.observe(f.human.signed({kind:'observe',id:'ALBEDRIO-VETO',observations:[controlledObservation('veto',now)],strategy:'council',at:now,learnedKeys:[],nonce:randomUUID()}),f.root.signed);
  const v=veto.proposals[0]!;
  await assert.rejects(f.council.authorize(f.human.signed({kind:'authorize',cycleId:veto.id,proposalId:v.id,queueId:'test-queue',planHash:'0'.repeat(64),observationHash:v.observationHash,expiresAt:now+10000,nonce:randomUUID()}),f.root.signed));
  const c=await f.observe('ALBEDRIO-SOURCE'),p=c.proposals[0]!;
  const link=await f.council.authorize(f.human.signed({kind:'authorize',cycleId:c.id,proposalId:p.id,queueId:'test-queue',planHash:digest(executionPlan(c.id,p)),observationHash:p.observationHash,expiresAt:c.expiresAt-1,nonce:randomUUID()}),f.root.signed);
  mkdirSync(join(directory,'src/operation'),{recursive:true});copyFileSync('src/operation/runtime.ts',join(directory,'src/operation/runtime.ts'));copyFileSync('CONSTITUTION.md',join(directory,'CONSTITUTION.md'));
  appendFileSync(join(directory,'src/operation/runtime.ts'),'\n// changed');
  await assert.rejects(f.council.assertExecution(link,executionPlan(c.id,p),directory,'test-queue'));
  f.advance(300001);await assert.rejects(f.council.assertExecution(link,executionPlan(c.id,p),'.','test-queue'));
 }finally{await store.close();rmSync(directory,{recursive:true,force:true});}
});
test('SQLite: dos escritores no duplican el mismo ciclo ni sus propuestas',async()=>{
 const directory=mkdtempSync(join(tmpdir(),'chx-dedupe-')),store=new SQLiteStore(join(directory,'state.sqlite'));
 try{const f=await setup(store);const results=await Promise.allSettled([f.observe('ALBEDRIO-RACE'),f.observe('ALBEDRIO-RACE')]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(Object.keys((await f.council.snapshot()).payload.cycles).length,1);}finally{await store.close();rmSync(directory,{recursive:true,force:true});}
});
test('PostgreSQL aislado conserva contrato del Consejo y doce decisiones',{skip:!process.env['CHX_TEST_PG_URL']},async()=>{
 const store=await PostgresStore.open(process.env['CHX_TEST_PG_URL']!);
 try{const f=await setup(store,'council-'+randomUUID());const c=await f.observe('ALBEDRIO-PG');assert.equal(c.decisions.length,12);assert.equal(verifyCouncil(await f.council.snapshot(),f.root.pem),true);}finally{await store.close();}
});
