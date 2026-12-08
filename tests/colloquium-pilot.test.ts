import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SQLiteStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';
import {KeyVault} from '../src/custody/vault.js';
import {fingerprint} from '../src/genesis/model.js';
import {LivePilot,makePilotPlan,pilotGrant,PILOT_MODEL,PILOT_ENDPOINT} from '../src/colloquium/pilot.js';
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
