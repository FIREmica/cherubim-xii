import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SQLiteStore} from '../src/persistence/store.js';
import {KeyVault} from '../src/custody/vault.js';
import {LivePilot,HYBRID_DOC,COMPARISON_MODEL,PILOT_ENDPOINT,makeHybridPlan,pilotGrant,parseStructuredReply,assessReply} from '../src/colloquium/pilot.js';
import {composeHybrid} from '../src/colloquium/hybrid.js';
import {LocalConversationProvider,type ConversationProvider} from '../src/conscience/providers.js';

const generated={nextStep:'Revisar con supervisión humana las fuentes y pruebas antes de proponer una mejora concreta.',evidenceIds:['S2']};
async function fixture(fn:(f:{pilot:LivePilot;human:KeyVault;calls:()=>number;store:SQLiteStore})=>Promise<void>,text=JSON.stringify(generated),inputTokens=400,fail=false){
 const dir=mkdtempSync(join(tmpdir(),'chx-hybrid-')),store=new SQLiteStore(join(dir,'isolated.sqlite')),human=KeyVault.create(join(dir,'human.pem'),'synthetic-hybrid-keys-only');let calls=0;
 const provider:ConversationProvider={endpoint:PILOT_ENDPOINT,async count(){return inputTokens;},async chat(input){calls++;assert.equal(input.responseShape,'next-step-v1');if(fail)throw new Error('simulated interruption');return{model:COMPARISON_MODEL,inputTokens,outputTokens:90,finishReason:'stop',text};}};
 const pilot=new LivePilot(store,human.publicKey,provider,HYBRID_DOC);
 try{await fn({pilot,human,calls:()=>calls,store});}finally{await pilot.close();await store.close();rmSync(dir,{recursive:true,force:true});}
}
test('0007 referencia determinista completa, sin proveedor, procedencia separada y mismos mínimos',()=>{
 const a=makeHybridPlan(),b=makeHybridPlan();assert.deepEqual(a,b);assert.equal(a.hybrid!.architect.tasks.length,4);
 const reply=parseStructuredReply(JSON.stringify(a.hybrid!.facts),a.input.evidenceIds);assert.equal(assessReply(reply).status,'human-review-required');
 assert.equal(a.hybrid!.provenance.identity!.origin,'deterministic');assert.equal(a.hybrid!.provenance.nextStep!.origin,'model');
 assert.equal(a.model,COMPARISON_MODEL);assert.equal(a.input.maxOutputTokens,512);
 assert.throws(()=>parseStructuredReply(JSON.stringify({...a.hybrid!.facts,identity:'CHERUBIM XII'}),a.input.evidenceIds),/Invalid section/);
});
test('0007 firma independiente, una llamada concurrente, cuatro secciones y contabilidad persistente',async()=>fixture(async({pilot,human,calls,store})=>{
 const plan=makeHybridPlan();await assert.rejects(pilot.run());assert.equal(calls(),0);
 await pilot.authorize(plan,human.signed(pilotGrant(plan,'HYBRID-ONE')));const results=await Promise.allSettled([pilot.run(),pilot.run()]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const v=await pilot.view();assert.equal(calls(),1);assert.equal(v.status,'completed');assert.equal(v.knownTokens,490);assert.equal(v.heldTokens,0);assert.equal(v.quality!.sections.length,4);assert.equal(v.quality!.semanticTruthVerified,false);assert.deepEqual(v.accounting.map(e=>e.kind),['reservation','attempt','receipt']);assert.ok(v.metrics!.elapsedMs>=0);assert.ok(v.metrics!.rssBefore>0);
 const before=await store.read(HYBRID_DOC);await assert.rejects(pilot.run());await assert.rejects(pilot.authorize(plan,human.signed(pilotGrant(plan,'HYBRID-REPLAY'))));assert.deepEqual(await store.read(HYBRID_DOC),before);assert.equal(calls(),1);
 const reopened=new LivePilot(store,human.publicKey,undefined,HYBRID_DOC);assert.equal((await reopened.view()).knownTokens,490);
}));
test('0007 deniega plan alterado, firma inválida y concesión antigua sin llamadas',async()=>fixture(async({pilot,human,calls})=>{
 const p=makeHybridPlan(),altered=structuredClone(p);altered.hybrid!.facts.identity='Identidad falsa con cuatro palabras suficientes';await assert.rejects(pilot.authorize(altered,human.signed(pilotGrant(altered,'ALTERED'))),/stale plan/);
 const signature=human.signed(pilotGrant(p,'FOREIGN'));signature.signature='AAAA';await assert.rejects(pilot.authorize(p,signature));
 await assert.rejects(pilot.authorize(p,human.signed(pilotGrant(p,'EXPIRED',Date.now()-700000))));assert.equal(calls(),0);
}));
test('0007 MENSAJERO no puede sustituir identidad ni omitir fuentes o reducir mínimos',async(t)=>{
 for(const [name,value] of Object.entries({override:{...generated,identity:'fraude'},short:{...generated,nextStep:'corta'},missing:{nextStep:generated.nextStep},citation:{...generated,evidenceIds:['S999']},duplicate:{...generated,nextStep:makeHybridPlan().hybrid!.facts.identity}}))await t.test(name,()=>fixture(async({pilot,human,calls})=>{const p=makeHybridPlan();await pilot.authorize(p,human.signed(pilotGrant(p,'BAD')));await pilot.run();const v=await pilot.view();assert.equal(v.status,'rejected');assert.equal(v.knownTokens,490);assert.equal(v.reply,null);assert.equal(v.diagnosis!.quarantine!.available,true);assert.equal(calls(),1);},JSON.stringify(value)));
});
test('0007 conteo excesivo demuestra llamada no iniciada sin generar',async()=>fixture(async({pilot,human,calls})=>{const p=makeHybridPlan();await pilot.authorize(p,human.signed(pilotGrant(p,'OVER')));await pilot.run();assert.equal(calls(),0);const v=await pilot.view();assert.equal(v.heldTokens,0);assert.equal(v.attempted,false);assert.equal(v.knownTokens,0);},undefined,1401));
test('0007 interrupción conserva reserva indeterminada sin retry y cancelación deniega ejecución',async()=>{
 await fixture(async({pilot,human,calls})=>{const p=makeHybridPlan();await pilot.authorize(p,human.signed(pilotGrant(p,'FAIL')));await pilot.run();const v=await pilot.view();assert.equal(v.usageUnknown,true);assert.equal(v.heldTokens,1912);await assert.rejects(pilot.run());assert.equal(calls(),1);},undefined,400,true);
 await fixture(async({pilot,human,calls})=>{const p=makeHybridPlan();await pilot.authorize(p,human.signed(pilotGrant(p,'CANCEL')));await pilot.cancel(true);await assert.rejects(pilot.run());assert.equal(calls(),0);});
});
test('0007 composición no admite contenido fuera del encargo',()=>{const r=makeHybridPlan().hybrid!;assert.throws(()=>composeHybrid('null',r));assert.throws(()=>composeHybrid(JSON.stringify({...generated,tool_calls:[]}),r));});
test('0007 transporte simulado pide exclusivamente propuesta y citas, sin campos deterministas ni herramientas',async t=>{
 t.mock.method(globalThis,'fetch',async(_url:unknown,init:RequestInit)=>{const body=JSON.parse(String(init.body));const schema=body.response_format.json_schema.schema;assert.deepEqual(schema.required,['nextStep','evidenceIds']);assert.equal(schema.additionalProperties,false);assert.equal(body.temperature,0);assert.equal(body.tools,undefined);assert.equal(body.max_tokens,512);return new Response(JSON.stringify({model:COMPARISON_MODEL,choices:[{message:{content:JSON.stringify(generated)},finish_reason:'stop'}],usage:{prompt_tokens:400,completion_tokens:90}}));});
 const provider=new LocalConversationProvider(PILOT_ENDPOINT,'a'.repeat(64),COMPARISON_MODEL);assert.equal((await provider.chat(makeHybridPlan().input,new AbortController().signal)).inputTokens,400);
});
