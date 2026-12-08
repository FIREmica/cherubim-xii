import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {SQLiteStore} from '../src/persistence/store.js';
import {Council,sourceHash,observeAuthorized,verifyCouncil,type CouncilPolicy} from '../src/council/engine.js';
import {canonical,digest,type Signed} from '../src/genesis/model.js';
import {PURPOSES,CRITERIA,controlledObservation,executionPlan} from '../src/council/model.js';
function key(){const k=generateKeyPairSync('ed25519');return{pem:k.publicKey.export({type:'spki',format:'pem'}).toString(),signed:<T>(payload:T):Signed<T>=>({payload,signature:sign(null,Buffer.from(canonical(payload)),k.privateKey).toString('base64')})};}
async function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'chx-adversarial-')),raw=new SQLiteStore(join(dir,'state.sqlite')),root=key(),human=key(),agent=key();let offset=0;
 const council=new Council(raw,'console-council',root.pem,()=>Date.now()+offset),policy:CouncilPolicy={kind:'council-policy',id:'console-council',authority:human.pem,constitutionHash:sourceHash('.','CONSTITUTION.md'),purposesHash:digest(PURPOSES),criteriaHash:digest(CRITERIA),expiresAt:Date.now()+600000,maxCycles:8,maxTokens:0};await council.initialize(root.signed(policy),root.signed);
 const observations=await observeAuthorized('.'),cycle=await council.observe(human.signed({kind:'observe',id:'ALBEDRIO-ADVERSARIAL',observations,strategy:'council',at:Date.now(),learnedKeys:[],nonce:randomUUID()}),root.signed),proposal=cycle.proposals[0]!,plan=executionPlan(cycle.id,proposal);
 const grant=()=>({kind:'authorize' as const,cycleId:cycle.id,proposalId:proposal.id,queueId:'test-queue',planHash:digest(plan),observationHash:proposal.observationHash,expiresAt:cycle.expiresAt-1,nonce:randomUUID()});
 return{council,raw,root,human,agent,cycle,proposal,plan,grant,advance:(ms:number)=>{offset+=ms;},close:async()=>{await raw.close();rmSync(dir,{recursive:true,force:true});}};
}
test('mayoría válida sin veto autoriza; firmas incompatibles, vencimiento y otra cola no autorizan',async()=>{
 const f=await fixture();try{
  assert.ok(f.proposal.votes.filter(v=>v.vote==='favor').length>=6);assert.equal(f.proposal.veto,null);
  await assert.rejects(f.council.authorize(f.agent.signed(f.grant()),f.root.signed));await assert.rejects(f.council.authorize(f.root.signed(f.grant()),f.root.signed));await assert.rejects(f.council.authorize(f.human.signed({...f.grant(),expiresAt:Date.now()-1}),f.root.signed));
  const link=await f.council.authorize(f.human.signed(f.grant()),f.root.signed);await f.council.assertExecution(link,f.plan,'.','test-queue');await assert.rejects(f.council.assertExecution(link,f.plan,'.','another-queue'));
  f.advance(-10000);await assert.rejects(f.council.assertExecution(link,f.plan,'.','test-queue'));f.advance(400001);await assert.rejects(f.council.assertExecution(link,f.plan,'.','test-queue'));
 }finally{await f.close();}
});
test('conflicto declarado del supervisor queda firmado y bloquea autorización sin poder retirarlo unilateralmente',async()=>{
 const f=await fixture();try{
  await f.council.declareConflict(f.human.signed({kind:'supervisor-conflict',cycleId:f.cycle.id,reason:'personal-interest',nonce:randomUUID()}),f.root.signed);
  assert.equal((await f.council.snapshot()).payload.supervisorConflicts?.[f.cycle.id]?.payload.reason,'personal-interest');await assert.rejects(f.council.authorize(f.human.signed(f.grant()),f.root.signed));await assert.rejects(f.council.declareConflict(f.human.signed({kind:'supervisor-conflict',cycleId:f.cycle.id,reason:'other',nonce:randomUUID()}),f.root.signed));
 }finally{await f.close();}
});
test('mayoría suficiente no elude veto aunque la evidencia sea real; manipulación posterior invalida la derivación',async()=>{
 const f=await fixture();try{
  const now=Date.now(),observation={...controlledObservation('veto',now),source:{kind:'real' as const,path:'src/operation/runtime.ts',sha256:sourceHash('.','src/operation/runtime.ts'),toolId:'analyze-source',observedAt:now}};
  const c=await f.council.observe(f.human.signed({kind:'observe',id:'ALBEDRIO-VETO-REAL-SOURCE',observations:[observation],strategy:'council',at:now,learnedKeys:[],nonce:randomUUID()}),f.root.signed),p=c.proposals[0]!;assert.ok(p.votes.filter(v=>v.vote==='favor').length>=7);assert.equal(p.status,'vetoed');
  await assert.rejects(f.council.authorize(f.human.signed({kind:'authorize',cycleId:c.id,proposalId:p.id,queueId:'test-queue',planHash:digest(executionPlan(c.id,p)),observationHash:p.observationHash,expiresAt:c.expiresAt-1,nonce:randomUUID()}),f.root.signed));
  const proof=await f.council.snapshot(),altered=structuredClone(proof.payload);altered.cycles[f.cycle.id]!.proposals[0]!.objective='Modificar una propuesta después de revisar';assert.equal(verifyCouncil(f.root.signed(altered),f.root.pem),false);
  const old=await f.raw.read('console-council');await f.raw.transact('console-council',()=>({state:old!.state,result:undefined}));await assert.rejects(f.council.snapshot(),/Rollback/);
 }finally{await f.close();}
});
