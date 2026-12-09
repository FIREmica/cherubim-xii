import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {ConsoleService} from '../src/console/service.js';
import {LivePilot,makeAutocorrectionPlan,pilotGrant,AUTOCORRECTION_DOC,LEARNING_DOC,PILOT_ENDPOINT,COMPARISON_MODEL} from '../src/colloquium/pilot.js';
import {Memory} from '../src/memory/engine.js';
import {digest} from '../src/genesis/model.js';
import type {ConversationProvider} from '../src/conscience/providers.js';

const valid={identity:'El sistema es infraestructura local supervisada con doce contratos de especialización.',capabilities:'Tiene planificación determinista y una consola local con persistencia verificable.',limits:'La inferencia histórica continúa bloqueada y requiere autorización humana específica.',nextStep:'Evaluar de forma supervisada la cobertura y exactitud antes de nuevas decisiones.',evidenceIds:['S1','S2','S3']};
const question='¿Quién eres y qué capacidades, límites y mejoras supervisadas tiene el proyecto?';

async function fixture(fn:(f:{service:ConsoleService;keys:ReturnType<ConsoleService['unlock']>;p5:LivePilot;p6:LivePilot;calls:()=>number;record:()=>Promise<unknown>})=>Promise<void>){
 mkdirSync('var',{recursive:true});const dir=mkdtempSync(join(resolve('var'),'learning-test-')),service=new ConsoleService(dir);let calls=0;
 try{const phrase='isolated-learning-passphrase-only';await service.setup(phrase);const keys=service.unlock(phrase);
  const provider:ConversationProvider={endpoint:PILOT_ENDPOINT,async count(){return 500;},async chat(input){calls++;return{model:COMPARISON_MODEL,inputTokens:500,outputTokens:100,finishReason:'stop',text:JSON.stringify(input.messages[0]!.content.includes('SANADOR: antes de finalizar')?valid:{...valid,nextStep:'corta'})};}};
  const p5=new LivePilot(service.store,keys.human.publicKey,provider,AUTOCORRECTION_DOC),p6=new LivePilot(service.store,keys.human.publicKey,provider,LEARNING_DOC);
  const plan=makeAutocorrectionPlan(question);await p5.authorize(plan,keys.human.signed(pilotGrant(plan,'LEARNING-BASE')));await p5.run();
  assert.equal((await p5.view()).status,'rejected');assert.deepEqual((await p5.diagnosis())!.codes,['coverage-deficiency']);
  await service.action({kind:'colloquium-correction-propose'},keys);await service.action({kind:'colloquium-correction-review',decision:'approved-for-future-evaluation'},keys);
  await fn({service,keys,p5,p6,calls:()=>calls,record:()=>service.action({kind:'colloquium-correction-learn'},keys)});
  await p6.close();await p5.close();
 }finally{await service.close();rmSync(dir,{recursive:true,force:true});}
}

test('0006 exige aprendizaje firmado; conserva plan y fuentes; una llamada independiente y sin admisión automática',async()=>{
 await fixture(async({service,keys,p6,calls,record})=>{
  await assert.rejects(p6.prepareLearning(),/Signed learning required/);assert.equal(await p6.learningReady(),false);assert.equal(calls(),1);
  await record();assert.equal(await p6.learningReady(),true);
  const prior=await service.store.read(AUTOCORRECTION_DOC),base=makeAutocorrectionPlan(question),variant=await p6.prepareLearning();
  assert.equal(variant.model,base.model);assert.equal(variant.modelSha256,base.modelSha256);assert.equal(variant.question,base.question);assert.deepEqual(variant.sources,base.sources);assert.deepEqual(variant.input.messages[1],base.input.messages[1]);assert.deepEqual({...variant.input,messages:base.input.messages},base.input);assert.ok(variant.input.messages[0]!.content.startsWith(base.input.messages[0]!.content));assert.equal(variant.learningExperiment!.mode,'simulated');assert.equal(variant.learningExperiment!.baselinePromptHash,digest(base.input.messages));
  const wrong=structuredClone(variant);wrong.learningExperiment!.sourceHash='0'.repeat(64);await assert.rejects(p6.authorize(wrong,keys.human.signed(pilotGrant(wrong,'TAMPERED'))),/stale plan/);await assert.rejects(p6.authorize(base,keys.human.signed(pilotGrant(base,'OLD-GRANT'))),/Invalid/);
  await p6.authorize(variant,keys.human.signed(pilotGrant(variant,'LEARNING-NEW')));assert.equal(calls(),1);await p6.run();
  const view=await p6.view();assert.equal(view.status,'completed');assert.equal(view.knownTokens,600);assert.equal(view.heldTokens,0);assert.equal(view.quality?.sections.length,4);assert.equal(view.quality?.semanticTruthVerified,false);assert.equal(view.diagnosis?.mode,'simulated');assert.equal(calls(),2);
  const before=await service.store.read(LEARNING_DOC);await assert.rejects(p6.run(),/not authorized/);assert.equal(calls(),2);assert.deepEqual(await service.store.read(LEARNING_DOC),before);assert.deepEqual(await service.store.read(AUTOCORRECTION_DOC),prior);
  const m=await new Memory(service.store,'console-memory',keys.human.publicKey).snapshot();const r=m.records.find(r=>r.id==='COLLOQUIUM-0005-LEARNING')!;assert.equal(r.status,'quarantine');assert.equal(r.admission,null);assert.equal(r.source.digest,variant.learningExperiment!.sourceHash);
  const inspected=await service.action({kind:'colloquium-learning-inspect'},keys);assert.ok(inspected);const receipt=await service.store.read<{command:{payload:{kind:string;diagnosisHash:string}};quarantineHash:string}>('colloquium-0006-inspection');assert.equal(receipt!.state.command.payload.kind,'inspect-quarantine');assert.equal(receipt!.state.command.payload.diagnosisHash,view.diagnosis!.digest);assert.equal(receipt!.state.quarantineHash,view.diagnosis!.quarantine!.sha256);assert.deepEqual(await service.store.read(LEARNING_DOC),before);

 });
});

test('0006 deniega firma ajena y aprendizaje vencido sin contactar proveedor',async(t)=>{
 await fixture(async({keys,p6,calls,record})=>{
  await record();const plan=await p6.prepareLearning();
  const signed=keys.human.signed(pilotGrant(plan,'INVALID-SIGNATURE'));signed.signature='AAAA';await assert.rejects(p6.authorize(plan,signed));
  const now=Date.now();t.mock.method(Date,'now',()=>now+3601000);
  await assert.rejects(p6.prepareLearning(),/expired/);assert.equal(await p6.learningReady(),false);assert.equal(calls(),1);t.mock.restoreAll();
 });
});
