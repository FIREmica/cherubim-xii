import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { startConsole } from '../src/console/server.js';
async function fixture(){const folder=mkdtempSync(join(tmpdir(),'chx-console-'));const app=await startConsole({directory:folder,port:0});return{...app,folder,cleanup:async()=>{await app.close();rmSync(folder,{recursive:true,force:true});}};}
const password='synthetic-console-test-passphrase-only';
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
  assert.equal(state.agents.length,12);assert.equal(state.missions[0]?.status,'completada');assert.equal(state.missions[0]?.outputs.length,1);assert.equal(state.budget.modelTokens,0);assert.ok(!JSON.stringify(state).includes('PRIVATE KEY'));
  const observer=await post('/api/login',{passphrase:password,readOnly:true});const oc=observer.headers.get('set-cookie')!.split(';')[0]!;const oa=await observer.json() as {csrf:string};assert.equal((await post('/api/action',{kind:'suspend'},oc,oa.csrf)).status,403);
  await post('/api/logout',{},cookie,auth.csrf);assert.equal((await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).status,401);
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
