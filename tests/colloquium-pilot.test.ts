import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {KeyVault} from '../src/custody/vault.js';
import {fingerprint} from '../src/genesis/model.js';
import {LivePilot,makePilotPlan,pilotGrant,assessReply,PILOT_MODEL,PILOT_ENDPOINT,COMPARISON_MODEL,COMPARISON_MODEL_SHA,parseStructuredReply} from '../src/colloquium/pilot.js';
import {LocalConversationProvider,type ConversationProvider,type ConversationInput} from '../src/conscience/providers.js';
import {requireReconciledBudget} from '../src/conscience/inference-hold.js';

const question='Describe las funciones de los doce agentes y los limites actuales.';
const result=()=>({model:PILOT_MODEL,inputTokens:800,outputTokens:100,text:JSON.stringify({answer:'Los doce contratos tienen roles distintos.',evidenceIds:['S1']}),finishReason:'stop'});
async function fixture(run:(context:{pilot:LivePilot;store:IntegrityStore;human:KeyVault;provider:ConversationProvider;authorize:()=>Promise<void>})=>Promise<void>,methods:Pick<ConversationProvider,'count'|'chat'>){
 const dir=mkdtempSync(join(tmpdir(),'chx-pilot-'));const human=KeyVault.create(join(dir,'human.pem'),'test-pilot-passphrase-only-1234');
 const store=new IntegrityStore(new SQLiteStore(join(dir,'db.sqlite')),join(dir,'anchor'),fingerprint(human.publicKey));
 const provider={endpoint:PILOT_ENDPOINT,...methods};const pilot=new LivePilot(store,human.publicKey,provider);
 const authorize=async()=>{const plan=makePilotPlan(question);await pilot.authorize(plan,human.signed(pilotGrant(plan,'TEST-1')));};
 try{await run({pilot,store,human,provider,authorize});}finally{await pilot.close();await store.close();rmSync(dir,{recursive:true,force:true});}
}

test('pilot requires signed question-specific grant; reserve and attempt precede contact; receipt is independent',async()=>{
 let counts=0,chats=0,observe:()=>Promise<Awaited<ReturnType<LivePilot['view']>>>;
 await fixture(async({pilot,store,authorize,provider,human})=>{
  observe=()=>pilot.view();await assert.rejects(pilot.run(),/not authorized/);assert.equal(counts,0);
  const plan=makePilotPlan(question),grant=pilotGrant(plan,'BAD');
  await assert.rejects(pilot.authorize(makePilotPlan('A different question about the project.'),human.signed(grant)),/Invalid/);
  await authorize();assert.equal(counts,0);assert.equal(chats,0);
  const requests=await Promise.allSettled([pilot.run(),pilot.run()]);
  assert.equal(requests.filter(r=>r.status==='fulfilled').length,1);
  const v=await pilot.view();assert.equal(v.status,'completed');assert.equal(v.knownTokens,900);assert.equal(v.heldTokens,0);assert.deepEqual(v.accounting.map(e=>e.kind),['reservation','attempt','receipt']);
  assert.equal(v.reply?.evidenceIds[0],'S1');assert.equal(counts,1);assert.equal(chats,1);
  const reopened=new LivePilot(store,human.publicKey,provider);await assert.rejects(reopened.run(),/not authorized/);assert.equal((await reopened.view()).knownTokens,900);
  assert.equal(await store.read('chx009t-colloquium'),undefined);
  assert.throws(requireReconciledBudget,/hist/);
 },{count:async()=>{counts++;const v=await observe();assert.equal(v.heldTokens,1912);assert.equal(v.attempted,false);return 800;},chat:async()=>{chats++;const v=await observe();assert.equal(v.attempted,true);assert.equal(v.accounting.at(-1)?.kind,'attempt');return result();}});
});

test('pilot fails closed after a provider error and preserves unknown usage across reopen',async()=>{
 await fixture(async({pilot,store,human,provider,authorize})=>{await authorize();await pilot.run();const v=await pilot.view();assert.equal(v.status,'indeterminate');assert.equal(v.heldTokens,1912);assert.equal(v.usageUnknown,true);assert.equal(v.accounting.at(-1)?.kind,'error');assert.equal(v.knownTokens,0);const reopened=new LivePilot(store,human.publicKey,provider);await reopened.recover();await assert.rejects(reopened.run(),/not authorized/);assert.equal((await reopened.view()).heldTokens,1912);},{count:async()=>800,chat:async()=>{throw new Error('unknown provider outcome');}});
});

test('oversized pretokenization never generates and expired grants are rejected',async()=>{
 let chats=0;
 await fixture(async({pilot,authorize,human})=>{
  const p=makePilotPlan(question);await assert.rejects(pilot.authorize(p,human.signed(pilotGrant(p,'OLD',Date.now()-700000))),/Invalid/);
  await authorize();await pilot.run();const v=await pilot.view();assert.equal(v.status,'cancelled');assert.equal(v.knownTokens,0);assert.equal(v.heldTokens,0);assert.equal(v.attempted,false);assert.equal(chats,0);assert.equal(v.accounting.at(-1)?.reason,'proven-not-started');
 },{count:async()=>1401,chat:async()=>{chats++;return result();}});
});

test('cancellation while generating holds unknown usage and cannot be reset',async()=>{
 let entered!:()=>void;const started=new Promise<void>(r=>{entered=r;});
 await fixture(async({pilot,authorize})=>{await authorize();const running=pilot.run();await started;await pilot.cancel();await running;const v=await pilot.view();assert.equal(v.status,'indeterminate');assert.equal(v.usageUnknown,true);assert.equal(v.heldTokens,1912);assert.equal(v.reply,null);await assert.rejects(pilot.run(),/not authorized/);},{count:async()=>800,chat:async()=>{entered();return new Promise(()=>{});}});
});

test('bad citations or inconsistent token receipts are charged but never accepted',async()=>{
 for(const response of [{...result(),text:JSON.stringify({answer:'untrusted',evidenceIds:['S99']})},{...result(),inputTokens:801}]){
  await fixture(async({pilot,authorize})=>{await authorize();await pilot.run();const v=await pilot.view();assert.equal(v.status,'rejected');assert.equal(v.reply,null);assert.equal(v.knownTokens,response.inputTokens+response.outputTokens);assert.equal(v.heldTokens,0);},{count:async()=>800,chat:async()=>response});
 }
});

test('local conversation adapter uses same template and closed schema, with no tools or redirects',async(t)=>{
 assert.throws(()=>new LocalConversationProvider('https://example.com/'),/local/);
 const input:ConversationInput=makePilotPlan(question).input;
 const requests:{url:string;body:Record<string,unknown>;redirect:RequestRedirect|undefined}[]=[];
 const replies=[{prompt:'formatted'},{tokens:[1,2,3]},{model:PILOT_MODEL,choices:[{message:{content:result().text},finish_reason:'stop'}],usage:{prompt_tokens:3,completion_tokens:100}}];
 t.mock.method(globalThis,'fetch',async(url:URL,options:RequestInit)=>{requests.push({url:url.href,body:JSON.parse(String(options.body)),redirect:options.redirect});return new Response(JSON.stringify(replies.shift()),{status:200});});
 const p=new LocalConversationProvider(PILOT_ENDPOINT,'a'.repeat(64)),signal=new AbortController().signal;
 await assert.rejects(new LocalConversationProvider(PILOT_ENDPOINT).count(input,signal),/not configured/);
 assert.equal(requests.length,0);
 assert.equal(await p.count(input,signal),3);assert.equal((await p.chat(input,signal)).inputTokens,3);
 assert.deepEqual(requests.map(r=>new URL(r.url).pathname),['/apply-template','/tokenize','/v1/chat/completions']);assert.ok(requests.every(r=>r.redirect==='error'&&r.url.startsWith(PILOT_ENDPOINT)));
 assert.deepEqual(requests[0]?.body.messages,requests[2]?.body.messages);assert.equal(requests[2]?.body.max_tokens,512);assert.equal(Object.hasOwn(requests[2]!.body,'tools'),false);
});

test('COLLOQUIUM-0002 needs a completed baseline; its grant and ledger cannot be reused across pilots',async()=>{
 let counts=0,chats=0;
 await fixture(async({pilot,store,human,provider,authorize})=>{
  const cp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0002');
  await assert.rejects(cp.prepareCoordinated(),/Completed baseline/);
  await assert.rejects(cp.run(),/not authorized/);
  assert.equal(counts,0);
  await authorize();await pilot.run();
  const original=await store.read('chx009t-live-pilot');
  const plan=await cp.prepareCoordinated();
  assert.equal(plan.question,question);
  assert.equal(plan.coordination?.baseline.knownTokens,900);
  assert.equal(plan.coordination?.knowledge.roles.length,12);
  assert.equal(plan.coordination?.review.rolesVerified,12);
  assert.equal(plan.coordination?.review.scope,'structural-only');
  assert.deepEqual(plan.coordination?.knowledge.sourceHashes.map(x=>x.id),['S1','S2','S3']);
  const grant=human.signed(pilotGrant(plan,'COORDINATED-1'));
  assert.equal(grant.payload.conversationId,'COLLOQUIUM-0002');
  await assert.rejects(pilot.authorize(plan,grant),/Invalid/);
  const changed=structuredClone(plan);changed.coordination!.knowledge.roles.pop();
  await assert.rejects(cp.authorize(changed,grant),/Invalid/);
  await cp.authorize(plan,grant);
  assert.equal(chats,1);
  const outcomes=await Promise.allSettled([cp.run(),cp.run()]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
  const v=await cp.view();
  assert.equal(v.status,'completed');
  assert.equal(v.quality?.status,'insufficient');
  assert.equal(v.quality?.semanticTruthVerified,false);
  assert.equal(v.knownTokens,900);
  assert.equal(v.heldTokens,0);
  assert.deepEqual(v.accounting.map(e=>e.callId),Array(3).fill('COLLOQUIUM-0002-CALL-1'));
  assert.equal(chats,2);
  await pilot.cancel(true);await pilot.recover();
  assert.deepEqual(await store.read('chx009t-live-pilot'),original);
  const reopened=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0002');
  assert.equal((await reopened.view()).quality?.status,'insufficient');
  await assert.rejects(reopened.run(),/not authorized/);
 },{count:async()=>{counts++;return 800;},chat:async()=>{chats++;return result();}});
});

test('COLLOQUIUM-0002 blocks unknown baseline consumption',async()=>{
 await fixture(async({pilot,store,human,provider,authorize})=>{
  await authorize();await pilot.run();assert.equal((await pilot.view()).usageUnknown,true);
  const cp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0002');
  await assert.rejects(cp.prepareCoordinated(),/Completed baseline/);
  assert.equal(await store.read('chx009t-live-pilot-0002'),undefined);
 },{count:async()=>800,chat:async()=>{throw new Error('unknown usage');}});
});

test('JUSTICIA checks section coverage and citations without certifying semantic truth',()=>{
 const short=assessReply({answer:'CHX-09 MENSAJERO: Comunicacion y coordinacion',evidenceIds:['S1','S2']});
 assert.equal(short.rolesMentioned,1);
 assert.equal(short.status,'insufficient');
 const answer='IDENTIDAD: Un sistema de infraestructura local supervisada. CAPACIDADES: Tiene contratos y cola persistente. LIMITES: No existe autonomia operativa permanente. SIGUIENTE: Revisar resultados antes de autorizar cambios.';
 const report=assessReply({answer,evidenceIds:['S1','S3']});
 assert.deepEqual(report.sections,['IDENTIDAD','CAPACIDADES','LIMITES','SIGUIENTE']);
 assert.equal(report.status,'human-review-required');
 assert.equal(report.semanticTruthVerified,false);
 assert.equal(assessReply({answer,evidenceIds:['S2']}).status,'insufficient');
 assert.equal(assessReply({answer:'IDENTIDAD: A CAPACIDADES: B LIMITES: C SIGUIENTE: D',evidenceIds:['S1','S3']}).status,'insufficient');
 assert.equal(assessReply({answer:answer+' IDENTIDAD: Repetida con palabras suficientes',evidenceIds:['S1','S3']}).status,'insufficient');
});
test('COLLOQUIUM-0003 freezes the signed 0002 input, changes only the model, and retains both earlier ledgers',async()=>{
 let calls=0;
 await fixture(async({pilot,store,human,provider,authorize})=>{
  const cp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0002');
  const cmp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0003');
  await assert.rejects(cmp.prepareComparison(),/Completed coordinated baseline/);
  await authorize();await pilot.run();
  const plan=await cp.prepareCoordinated(),grant=human.signed(pilotGrant(plan,'COORD-2'));
  await cp.authorize(plan,grant);await cp.run();
  const before1=await store.read('chx009t-live-pilot'),before2=await store.read('chx009t-live-pilot-0002');
  const next=await cmp.prepareComparison();
  assert.equal(next.model,COMPARISON_MODEL);
  assert.equal(next.modelSha256,COMPARISON_MODEL_SHA);
  assert.deepEqual(next.input,{...plan.input,model:COMPARISON_MODEL});
  assert.deepEqual(next.sources,plan.sources);
  assert.deepEqual(next.coordination,plan.coordination);
  assert.equal(next.comparison?.knownTokens,900);
  await assert.rejects(cmp.authorize(plan,grant),/Invalid/);
  const nextGrant=human.signed(pilotGrant(next,'COMPARE-3'));
  const altered=structuredClone(next);altered.input={...altered.input,messages:[{role:'system',content:'altered prompt'}]};
  await assert.rejects(cmp.authorize(altered,human.signed(pilotGrant(altered,'ALTERED'))),/stale plan/);
  await cmp.authorize(next,nextGrant);assert.equal(calls,2);
  await cmp.run();const v=await cmp.view();assert.equal(v.status,'completed');assert.equal(v.knownTokens,900);assert.equal(v.quality?.status,'insufficient');assert.equal(v.heldTokens,0);assert.equal(v.comparison?.knownTokens,900);assert.equal(calls,3);
  assert.deepEqual(v.accounting.map(e=>e.callId),Array(3).fill('COLLOQUIUM-0003-CALL-1'));
  await cmp.cancel();await cmp.recover();await assert.rejects(cmp.run(),/not authorized/);
  assert.deepEqual(await store.read('chx009t-live-pilot'),before1);assert.deepEqual(await store.read('chx009t-live-pilot-0002'),before2);
 },{count:async()=>800,chat:async input=>{calls++;return {...result(),model:input.model};}});
});

test('a configured 0.5B runtime cannot tokenize or generate a 1.5B comparison request',async(t)=>{
 const calls:string[]=[];
 t.mock.method(globalThis,'fetch',async(url:URL)=>{calls.push(url.href);throw new Error('unexpected network');});
 const p=new LocalConversationProvider(PILOT_ENDPOINT,'b'.repeat(64),PILOT_MODEL),input={...makePilotPlan(question).input,model:COMPARISON_MODEL},signal=new AbortController().signal;
 assert.equal(p.supports(COMPARISON_MODEL),false);
 await assert.rejects(p.count(input,signal),/not configured for model/);
 await assert.rejects(p.chat(input,signal),/not configured for model/);
 assert.deepEqual(calls,[]);
});
const structuredResponse={identity:'Es un sistema de infraestructura local supervisado.',capabilities:'Administra contratos, colas persistentes y memoria autorizada.',limits:'No permite acciones externas sin autorización humana.',nextStep:'Evaluar las respuestas antes de conceder nuevas acciones.',evidenceIds:['S1','S2','S3']};

test('ARQUITECTO decomposes the fourth pilot into required sections; one call and immutable prior ledgers',async()=>{
 let calls=0;
 await fixture(async({pilot,store,human,provider,authorize})=>{
  const cp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0002');
  const cmp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0003');
  const sp=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0004');
  await assert.rejects(sp.prepareStructured(),/Completed comparison baseline/);
  await authorize();await pilot.run();
  const plan2=await cp.prepareCoordinated();await cp.authorize(plan2,human.signed(pilotGrant(plan2,'STRUCT-2')));await cp.run();
  const plan3=await cmp.prepareComparison();const grant3=human.signed(pilotGrant(plan3,'STRUCT-3'));await cmp.authorize(plan3,grant3);await cmp.run();
  const ids=['chx009t-live-pilot','chx009t-live-pilot-0002','chx009t-live-pilot-0003'];
  const prior=await Promise.all(ids.map(id=>store.read(id)));
  const plan4=await sp.prepareStructured();assert.equal(plan4.model,plan3.model);assert.equal(plan4.question,plan3.question);assert.deepEqual(plan4.sources,plan3.sources);assert.deepEqual(plan4.coordination,plan3.coordination);assert.equal(plan4.input.responseShape,'sections-v1');
  assert.equal(plan4.structured?.architect.agentId,'CHX-08');assert.equal(plan4.structured?.architect.tasks.length,4);
  await assert.rejects(sp.authorize(plan3,grant3),/Invalid/);
  const changed=structuredClone(plan4);changed.structured!.architect.tasks.pop();
  await assert.rejects(sp.authorize(changed,human.signed(pilotGrant(changed,'ALTERED-4'))),/stale plan/);
  await sp.authorize(plan4,human.signed(pilotGrant(plan4,'STRUCT-4')));
  assert.equal(calls,3);
  await sp.run();
  const v=await sp.view();assert.equal(v.status,'completed');assert.equal(v.quality?.sections.length,4);assert.equal(v.quality?.status,'human-review-required');assert.equal(v.quality?.semanticTruthVerified,false);assert.equal(v.knownTokens,900);assert.equal(v.heldTokens,0);assert.equal(calls,4);
  assert.deepEqual(v.accounting.map(e=>e.callId),Array(3).fill('COLLOQUIUM-0004-CALL-1'));
  await assert.rejects(sp.run(),/not authorized/);
  assert.deepEqual(await Promise.all(ids.map(id=>store.read(id))),prior);
  const reopened=new LivePilot(store,human.publicKey,provider,'chx009t-live-pilot-0004');assert.deepEqual((await reopened.view()).reply,v.reply);
 },{count:async()=>800,chat:async input=>{calls++;return {...result(),model:input.model,text:input.responseShape==='sections-v1'?JSON.stringify(structuredResponse):result().text};}});
});

test('JUSTICIA refuses missing, duplicate, empty or nested section labels and unknown references',()=>{
 const ids=['S1','S2','S3'];
 const reply=parseStructuredReply(JSON.stringify(structuredResponse),ids);
 assert.equal(assessReply(reply).sections.length,4);
 for(const bad of [{...structuredResponse,limits:undefined},{...structuredResponse,identity:''},{...structuredResponse,limits:structuredResponse.identity},{...structuredResponse,limits:'IDENTIDAD: Otra etiqueta inyectada en el campo.'},{...structuredResponse,evidenceIds:['S99']},{...structuredResponse,unexpected:true}]){
  assert.throws(()=>parseStructuredReply(JSON.stringify(bad),ids));
 }
});

test('structured provider requests all four mandatory fields, not a free-form answer',async(t)=>{
 const input={...makePilotPlan(question).input,model:COMPARISON_MODEL,responseShape:'sections-v1' as const};
 let body:Record<string,unknown>|undefined;
 t.mock.method(globalThis,'fetch',async(_url:URL,options:RequestInit)=>{body=JSON.parse(String(options.body));return new Response(JSON.stringify({model:COMPARISON_MODEL,choices:[{message:{content:JSON.stringify(structuredResponse)},finish_reason:'stop'}],usage:{prompt_tokens:700,completion_tokens:140}}),{status:200});});
 const provider=new LocalConversationProvider(PILOT_ENDPOINT,'a'.repeat(64),COMPARISON_MODEL);
 await provider.chat(input,new AbortController().signal);
 const format=body?.['response_format'] as {json_schema:{schema:{required:string[];additionalProperties:boolean}}};
 assert.deepEqual(format.json_schema.schema.required,['identity','capabilities','limits','nextStep','evidenceIds']);assert.equal(format.json_schema.schema.additionalProperties,false);assert.equal(Object.hasOwn(body!,'tools'),false);
});