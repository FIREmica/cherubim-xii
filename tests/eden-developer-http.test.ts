import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startConsole } from '../src/console/server.js';
const passphrase='synthetic-developer-http-test-passphrase';
async function fixture(){
 const folder=mkdtempSync(join(tmpdir(),'chx-developer-http-'));
 const app=await startConsole({directory:folder,port:0});
 return{...app,folder,cleanup:async()=>{await app.close();rmSync(folder,{recursive:true,force:true});}};
}
test('Developer HTTP scan requires CSRF and supervisor, stores signed redacted report only',async()=>{
 const f=await fixture();
 try{
  const post=async(path:string,body:unknown,cookie='',csrf='')=>fetch(f.origin+path,{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:cookie,'X-CSRF-Token':csrf},body:JSON.stringify(body)});
  await post('/api/setup',{passphrase});
  const login=await post('/api/login',{passphrase}),cookie=login.headers.get('set-cookie')!.split(';')[0]!,auth=await login.json() as {csrf:string};
  const code='const password = "private-value-must-not-persist";\nconsole.log("TODO");';
  const denied=await post('/api/developer/scan',{code,fileName:'sample.ts',language:'typescript'},cookie,'wrong');assert.equal(denied.status,403);
  const response=await post('/api/developer/scan',{code,fileName:'sample.ts',language:'typescript'},cookie,auth.csrf);assert.equal(response.status,201);
  const result=await response.json() as {scan:{id:string;sourceHash:string;reportMarkdown:string;engineUsed:boolean;findings:unknown[]}};
  assert.match(result.scan.id,/^DEV-SCAN-/);assert.match(result.scan.sourceHash,/^[a-f0-9]{64}$/);assert.equal(result.scan.engineUsed,false);assert.ok(result.scan.findings.length);assert.doesNotMatch(result.scan.reportMarkdown,/private-value-must-not-persist/);
  const state=await(await fetch(f.origin+'/api/state',{headers:{Cookie:cookie}})).json() as {developerScans:{scans:{id:string}[]}};
  assert.equal(state.developerScans.scans[0]?.id,result.scan.id);
  const stored=await f.service.store.read('eden-developer-scans');assert.ok(stored);assert.ok(!JSON.stringify(stored?.state).includes('private-value-must-not-persist'));
  const observer=await post('/api/login',{passphrase,readOnly:true}),observerCookie=observer.headers.get('set-cookie')!.split(';')[0]!,observerAuth=await observer.json() as {csrf:string};
  assert.equal((await post('/api/developer/scan',{code,fileName:'sample.ts',language:'typescript'},observerCookie,observerAuth.csrf)).status,403);
  assert.equal((await post('/api/developer/scan',{code:'x'.repeat(400001),fileName:'large.ts',language:'typescript'},cookie,auth.csrf)).status,400);
 }finally{await f.cleanup();}
});
