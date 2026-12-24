import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { startConsole } from '../src/console/server.js';
async function fixture(){const folder=mkdtempSync(join(tmpdir(),'chx-console-'));const app=await startConsole({directory:folder,port:0});return{...app,folder,cleanup:async()=>{await app.close();rmSync(folder,{recursive:true,force:true});}};}
const password='synthetic-console-test-passphrase-only';
test('tema holográfico se sirve desde el servidor con tipo MIME correcto',async()=>{
 const f=await fixture();try{
  const response=await fetch(f.origin+'/holographic.css');
  assert.equal(response.status,200);
  assert.match(response.headers.get('content-type')??'',/^text\/css; charset=utf-8$/);
  const css=await response.text();assert.match(css,/\.constellation-node-ring/);assert.match(css,/\.constellation-core/);
 }finally{await f.cleanup();}
});
test('vista puntual de recursos usa sesión observadora sin consultar el estado operativo',async()=>{
 const f=await fixture();try{
  const post=async(path:string,body:unknown,cookie='',csrf='')=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
  const page=await fetch(f.origin+'/observability');assert.equal(page.status,200);const html=await page.text();assert.match(html,/Recursos del proceso local/);assert.doesNotMatch(html,/\/api\/state|src="\/client\.js"/);
  assert.equal((await fetch(f.origin+'/api/observability/resources')).status,401);
  await post('/api/setup',{passphrase:password});const login=await post('/api/login',{passphrase:password,readOnly:true});assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie')!.split(';')[0]!;const auth=await login.json() as {csrf:string;role:string};assert.equal(auth.role,'observer');
  const client=await fetch(f.origin+'/observability-client.js');assert.equal(client.status,200);assert.match(await client.text(),/api\/observability\/resources/);
  const response=await fetch(f.origin+'/api/observability/resources',{headers:{Cookie:cookie}});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
  const observation=await response.json() as {status:string;snapshot:{sources:{kind:string;integrity:string}[];resources:{scope:string;rssBytes:number;cpuUserMicros:number;cpuSystemMicros:number}[]}};
  assert.equal(observation.status,'available');assert.equal(observation.snapshot.sources[0]?.kind,'resource');assert.equal(observation.snapshot.sources[0]?.integrity,'unverified');assert.equal(observation.snapshot.resources.length,1);assert.equal(observation.snapshot.resources[0]?.scope,'process');assert.ok(observation.snapshot.resources[0]!.rssBytes>=0);assert.ok(observation.snapshot.resources[0]!.cpuUserMicros>=0);assert.ok(observation.snapshot.resources[0]!.cpuSystemMicros>=0);assert.doesNotMatch(JSON.stringify(observation),/"pid"/);
  await post('/api/logout',{},cookie,auth.csrf);assert.equal((await fetch(f.origin+'/api/observability/resources',{headers:{Cookie:cookie}})).status,401);
 }finally{await f.cleanup();}
});
test('consola autentica, limita origen/CSRF/rol y ejecuta solo misión autorizada',async()=>{
 const f=await fixture();try{
  const post=async(path:string,body:unknown,cookie='',csrf='')=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
  assert.equal((await fetch(f.origin+'/api/state')).status,401);
  const setup=await post('/api/setup',{passphrase:password});assert.equal(setup.status,201);
  const login=await post('/api/login',{passphrase:password});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie')!.split(';')[0]!;const auth=await login.json() as {csrf:string};
  assert.match(login.headers.get('set-cookie')!,/HttpOnly/);assert.match(login.headers.get('set-cookie')!,/SameSite=Strict/);
  assert.equal((await post('/api/action',{kind:'create',id:'MANIFESTACION-TEST',route:'identity'},cookie)).status,403);
  const external=await fetch(f.origin+'/api/action',{method:'POST',headers:{Origin:'https://evil.invalid','Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':auth.csrf},body:'{}'});assert.equal(external.status,403);
  assert.equal((await post('/api/action',{kind:'create',id:'MANIFESTACION-TEST',route:'identity'},cookie,auth.csrf)).status,200);
  assert.equal((await post('/api/action',{kind:'execute',id:'MANIFESTACION-TEST'},cookie,auth.csrf)).status,409);
  assert.equal((await post('/api/action',{kind:'authorize',id:'MANIFESTACION-TEST'},cookie,auth.csrf)).status,200);
  assert.equal((await post('/api/action',{kind:'execute',id:'MANIFESTACION-TEST'},cookie,auth.csrf)).status,200);
  const state=await(await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).json() as {missions:{id:string;status:string;outputs:unknown[]}[];agents:unknown[];budget:{modelTokens:number}};
  assert.equal(state.agents.length,12);assert.equal(state.missions[0]?.status,'completada');assert.equal(state.missions[0]?.outputs.length,1);assert.equal(state.budget.modelTokens,1077);assert.ok(!JSON.stringify(state).includes('PRIVATE KEY'));
  const observer=await post('/api/login',{passphrase:password,readOnly:true});const oc=observer.headers.get('set-cookie')!.split(';')[0]!;const oa=await observer.json() as {csrf:string};assert.equal((await post('/api/action',{kind:'suspend'},oc,oa.csrf)).status,403);
  await post('/api/logout',{},cookie,auth.csrf);assert.equal((await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).status,401);
 }finally{await f.cleanup();}
});
test('PRIMUM COLLOQUIUM se integra a la consola como conversación simulada persistida',async()=>{
 const f=await fixture();try{
  const post=async(path:string,body:unknown,cookie='',csrf='')=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
  await post('/api/setup',{passphrase:password});const login=await post('/api/login',{passphrase:password});const cookie=login.headers.get('set-cookie')!.split(';')[0]!;const auth=await login.json() as {csrf:string};
  const question='¿Quién eres, cuáles son las funciones de tus doce agentes, qué capacidades tienes actualmente y qué necesitas desarrollar para mejorar?';
  assert.equal((await post('/api/action',{kind:'colloquium-ask',question},cookie,auth.csrf)).status,200);
  const state=await(await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).json() as {colloquium:{conversationId:string;budget:{calls:number;reserved:number;realCalls:number;realInferenceEnabled:boolean};history:{participants:unknown[];evidence:unknown[];answer:string}[];providerStatus:string}};
  assert.equal(state.colloquium.conversationId,'COLLOQUIUM-0001');
  assert.equal(state.colloquium.budget.calls,1);
  assert.equal(state.colloquium.budget.reserved,512);
  assert.equal(state.colloquium.budget.realCalls,0);
  assert.equal(state.colloquium.budget.realInferenceEnabled,false);
  assert.equal(state.colloquium.providerStatus,'simulated-only');
  assert.equal(state.colloquium.history[0]?.participants.length,12);
  assert.ok(state.colloquium.history[0]?.evidence.length);
  assert.match(state.colloquium.history[0]!.answer,/Limitaciones actuales/);
  assert.equal((await post('/api/action',{kind:'colloquium-cancel'},cookie,auth.csrf)).status,200);
  assert.equal((await post('/api/action',{kind:'colloquium-propose',question:'Analizar documentación y preparar una propuesta'},cookie,auth.csrf)).status,200);
  assert.equal((await post('/api/action',{kind:'colloquium-authorize-real',nonce:'COLLOQUIUM-HUMAN-TEST'},cookie,auth.csrf)).status,200);
  const after=await(await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).json() as {colloquium:{realAuthorization:{conversationId:string}|null;realProviderContact:boolean}};
  assert.equal(after.colloquium.realAuthorization?.conversationId,'COLLOQUIUM-0001');
  assert.equal(after.colloquium.realProviderContact,false);
 }finally{await f.cleanup();}
});
test('suspensión persistente, recuperación explícita y memoria requieren controles humanos',async()=>{
 const f=await fixture();try{
  const send=async(path:string,body:unknown,cookie='',csrf='')=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
  await send('/api/setup',{passphrase:password});const r=await send('/api/login',{passphrase:password});const cookie=r.headers.get('set-cookie')!.split(';')[0]!;const {csrf}=await r.json() as {csrf:string};
  await send('/api/action',{kind:'suspend'},cookie,csrf);assert.equal((await send('/api/action',{kind:'create',id:'MANIFESTACION-SUSPEND',route:'identity'},cookie,csrf)).status,409);
  await send('/api/action',{kind:'recover'},cookie,csrf);
  assert.equal((await send('/api/action',{kind:'memory-propose',id:'console-fact',agentId:'CHX-11',scope:'collective',shared:false,subject:'storage server',state:'offline',impact:'blocked'},cookie,csrf)).status,200);
  assert.equal((await send('/api/action',{kind:'memory-admit',id:'console-fact'},cookie,csrf)).status,200);
  assert.equal((await send('/api/action',{kind:'review',id:'alias-normalizer'},cookie,csrf)).status,200);
  assert.equal((await send('/api/action',{kind:'apply-patch',id:'fixture-regression'},cookie,csrf)).status,400);
  assert.equal((await fetch(f.origin+'/var/root.pem')).status,404);assert.equal((await fetch(f.origin+'/')).headers.get('content-security-policy')?.includes("default-src 'self'"),true);
  const hostStatus=await new Promise<number>((resolve,reject)=>{const req=request(f.origin+'/api/state',{headers:{Cookie:cookie,Host:'evil.invalid'}},res=>{res.resume();resolve(res.statusCode!);});req.on('error',reject);req.end();});assert.equal(hostStatus,403);
 }finally{await f.cleanup();}
});
test('fronteras HTTP rechazan tamaño, formato, CSRF Unicode, atributos de rol y fuerza bruta',async()=>{
 const f=await fixture();try{
  const post=(path:string,body:unknown,headers:Record<string,string>={})=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  await post('/api/setup',{passphrase:password});const r=await post('/api/login',{passphrase:password});const cookie=r.headers.get('set-cookie')!.split(';')[0]!;const a=await r.json() as {csrf:string};
  assert.equal((await post('/api/action',{kind:'suspend'},{Cookie:cookie,'X-CSRF-Token':'ñ'.repeat(64)})).status,403);
  assert.equal((await post('/api/action',{kind:'suspend',role:'supervisor'},{Cookie:cookie,'X-CSRF-Token':a.csrf})).status,400);
  assert.equal((await post('/api/action',{padding:'x'.repeat(9000)},{Cookie:cookie,'X-CSRF-Token':a.csrf})).status,413);
  assert.equal((await post('/api/login',{passphrase:password},{'Content-Type':'text/plain'})).status,403);
  for(let n=0;n<5;n++)assert.equal((await post('/api/login',{passphrase:'invalid'})).status,401);
  assert.equal((await post('/api/login',{passphrase:password})).status,429);
 }finally{await f.cleanup();}
});
test('reinicio conserva suspensión y misiones y exige nuevo desbloqueo humano',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'chx-console-reopen-'));let app=await startConsole({directory:folder,port:0});
 const send=(path:string,body:unknown,cookie='',csrf='')=>fetch(app.origin+path,{method:'POST',headers:{Origin:app.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
 try{
  await send('/api/setup',{passphrase:password});let r=await send('/api/login',{passphrase:password});let cookie=r.headers.get('set-cookie')!.split(';')[0]!,auth=await r.json() as {csrf:string};
  await send('/api/action',{kind:'create',id:'MANIFESTACION-PERSISTENT',route:'identity'},cookie,auth.csrf);await send('/api/action',{kind:'suspend'},cookie,auth.csrf);await app.close();app=await startConsole({directory:folder,port:0});
  assert.equal((await fetch(app.origin+'/api/state',{headers:{Cookie:cookie}})).status,401);r=await send('/api/login',{passphrase:password});cookie=r.headers.get('set-cookie')!.split(';')[0]!;auth=await r.json() as {csrf:string};
  const s=await(await fetch(app.origin+'/api/state',{headers:{Cookie:cookie}})).json() as {suspended:boolean;missions:unknown[]};assert.equal(s.suspended,true);assert.equal(s.missions.length,1);await send('/api/action',{kind:'recover'},cookie,auth.csrf);
 }finally{await app.close();rmSync(folder,{recursive:true,force:true});}
});
test('evidencia protegida, cancelación, JSON inválido y caducidad de sesión fallan de forma cerrada',async t=>{
 const f=await fixture();try{
  const send=(path:string,body:unknown,cookie='',csrf='')=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
  assert.equal((await send('/api/setup',{passphrase:'short'})).status,401);await send('/api/setup',{passphrase:password});assert.equal((await send('/api/setup',{passphrase:password})).status,401);
  const r=await send('/api/login',{passphrase:password}),cookie=r.headers.get('set-cookie')!.split(';')[0]!,{csrf}=await r.json() as {csrf:string};
  const malformed=await fetch(f.origin+'/api/action',{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:'{'});assert.equal(malformed.status,400);
  await send('/api/action',{kind:'create',id:'MANIFESTACION-CANCEL',route:'all'},cookie,csrf);await send('/api/action',{kind:'authorize',id:'MANIFESTACION-CANCEL'},cookie,csrf);await send('/api/action',{kind:'cancel',id:'MANIFESTACION-CANCEL'},cookie,csrf);
  const evidence=await fetch(f.origin+'/api/evidence',{headers:{Cookie:cookie}});assert.equal(evidence.status,200);assert.ok(!(await evidence.text()).includes('PRIVATE KEY'));
  await send('/api/action',{kind:'memory-propose',id:'private',agentId:'CHX-07',scope:'individual',shared:false,subject:'notice',state:'notice',impact:'none'},cookie,csrf);
  const observer=await send('/api/login',{passphrase:password,readOnly:true}),oc=observer.headers.get('set-cookie')!.split(';')[0]!;
  assert.equal((await fetch(f.origin+'/api/evidence',{headers:{Cookie:oc}})).status,403);const state=await(await fetch(f.origin+'/api/state',{headers:{Cookie:oc}})).json() as {memory:unknown[]};assert.equal(state.memory.length,0);
  const now=Date.now(),clock=t.mock.method(Date,'now',()=>now+901000);assert.equal((await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).status,401);clock.mock.restore();
 }finally{await f.cleanup();}
});
