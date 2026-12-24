import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import loginHandler from '../api/auth/login.js';
import {admitDistributedLoginAttempt,distributedIdentityKey} from '../src/platform/rate-limit.js';
import {identityHash} from '../src/platform/auth.js';
import type {PlatformRequest,PlatformResponse} from '../src/platform/http.js';

const envKeys=['CHX018_RATE_LIMIT_URL','CHX018_RATE_LIMIT_TOKEN','CHX018_RATE_LIMIT_HASH_SECRET','CHX018_ADMIN_PASSWORD_HASH','CHX018_SESSION_SECRET'] as const;
const hashSecret='test-hash-pepper-with-more-than-thirty-two-bytes';
function setEnv(values:Partial<Record<(typeof envKeys)[number],string|undefined>>):()=>void{
 const previous=Object.fromEntries(envKeys.map(key=>[key,process.env[key]])) as Record<string,string|undefined>;
 for(const key of envKeys){const value=values[key];if(value===undefined)delete process.env[key];else process.env[key]=value;}
 return()=>{for(const key of envKeys){const value=previous[key];if(value===undefined)delete process.env[key];else process.env[key]=value;}};
}
function responseFixture(){
 let statusCode=0;let body:unknown;const headers:Record<string,string>={};
 const response:PlatformResponse={status(code){statusCode=code;return response;},json(value){body=value;},setHeader(name,value){headers[name]=value;}};
 return{response,get statusCode(){return statusCode;},get body(){return body;},headers};
}
function request():PlatformRequest{return{method:'POST',headers:{'x-vercel-forwarded-for':'203.0.113.17'},body:{password:'not-a-valid-admin-password'}};}
function stubFetch(handler:(input:RequestInfo|URL,init?:RequestInit)=>Promise<Response>):()=>void{
 const original=globalThis.fetch;globalThis.fetch=handler as typeof fetch;return()=>{globalThis.fetch=original;};
}

test('public login fails closed before password verification when shared limiter is not configured',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:undefined,CHX018_RATE_LIMIT_TOKEN:undefined,CHX018_ADMIN_PASSWORD_HASH:undefined,CHX018_SESSION_SECRET:undefined});
 let called=false;const restoreFetch=stubFetch(async()=>{called=true;throw new Error('fetch must not be called without configuration');});
 try{const res=responseFixture();await loginHandler(request(),res.response);assert.equal(res.statusCode,503);assert.equal(called,false);assert.deepEqual(res.body,{error:'Autenticación no configurada'});}
 finally{restoreFetch();restoreEnv();}
});

test('distributed limiter receives a keyed pseudonym, never the raw caller identity',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'https://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:hashSecret,CHX018_ADMIN_PASSWORD_HASH:undefined,CHX018_SESSION_SECRET:undefined});
 let calledUrl='';let calledInit:RequestInit|undefined;
 const restoreFetch=stubFetch(async(input,init)=>{calledUrl=String(input);calledInit=init;return{ok:true,json:async()=>({allowed:true,retryAfterSeconds:0})} as Response;});
 try{
  const res=responseFixture();await loginHandler(request(),res.response);
  assert.equal(res.statusCode,401);assert.equal(calledUrl,'https://limiter.example/admit');
  assert.equal(calledInit?.method,'POST');
  const headers=calledInit?.headers as Record<string,string>;assert.equal(headers.authorization,'Bearer test-shared-token');
  const rawIdentity='203.0.113.17';const payload=JSON.parse(String(calledInit?.body)) as {key:string};
  assert.equal(payload.key,createHmac('sha256',hashSecret).update(rawIdentity,'utf8').digest('hex'));
  assert.equal(payload.key,distributedIdentityKey(rawIdentity,hashSecret));assert.notEqual(payload.key,identityHash(rawIdentity));
  assert.match(payload.key,/^[a-f0-9]{64}$/);
  const requestBody=String(calledInit?.body),requestHeaders=JSON.stringify(calledInit?.headers);
  assert.equal(requestBody.includes(rawIdentity),false);assert.equal(requestBody.includes(hashSecret),false);
  assert.equal(requestHeaders.includes(rawIdentity),false);assert.equal(requestHeaders.includes(hashSecret),false);
  assert.equal(calledInit?.redirect,'error');
 }finally{restoreFetch();restoreEnv();}
});

test('distributed denial returns 429 and a bounded Retry-After header',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'https://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:hashSecret,CHX018_ADMIN_PASSWORD_HASH:undefined,CHX018_SESSION_SECRET:undefined});
 const restoreFetch=stubFetch(async()=>({ok:true,json:async()=>({allowed:false,retryAfterSeconds:42})} as Response));
 try{const res=responseFixture();await loginHandler(request(),res.response);assert.equal(res.statusCode,429);assert.equal(res.headers['Retry-After'],'42');assert.deepEqual(res.body,{error:'Demasiados intentos. Inténtalo más tarde.'});}
 finally{restoreFetch();restoreEnv();}
});

test('malformed shared limiter responses fail closed with 503',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'https://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:hashSecret,CHX018_ADMIN_PASSWORD_HASH:undefined,CHX018_SESSION_SECRET:undefined});
 const restoreFetch=stubFetch(async()=>({ok:true,json:async()=>({allowed:'yes',retryAfterSeconds:42})} as unknown as Response));
 try{const res=responseFixture();await loginHandler(request(),res.response);assert.equal(res.statusCode,503);assert.deepEqual(res.body,{error:'Autenticación no configurada'});}
 finally{restoreFetch();restoreEnv();}
});

test('shared limiter network failures fail closed with 503',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'https://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:hashSecret,CHX018_ADMIN_PASSWORD_HASH:undefined,CHX018_SESSION_SECRET:undefined});
 const restoreFetch=stubFetch(async()=>{throw new Error('simulated shared limiter outage');});
 try{const res=responseFixture();await loginHandler(request(),res.response);assert.equal(res.statusCode,503);assert.deepEqual(res.body,{error:'Autenticación no configurada'});}
 finally{restoreFetch();restoreEnv();}
});

test('distributed limiter rejects non-HTTPS endpoints before making a request',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'http://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:hashSecret});
 let called=false;const restoreFetch=stubFetch(async()=>{called=true;throw new Error('fetch must not be called for non-HTTPS endpoint');});
 try{await assert.rejects(admitDistributedLoginAttempt('203.0.113.17'),/no configurado/);assert.equal(called,false);}
 finally{restoreFetch();restoreEnv();}
});


test('distributed identity pseudonym changes when the private application hash secret rotates',()=>{
 const identity='203.0.113.17';const nextSecret='rotated-hash-pepper-that-is-also-over-thirty-two-bytes';
 const first=distributedIdentityKey(identity,hashSecret),rotated=distributedIdentityKey(identity,nextSecret);
 assert.match(first,/^[a-f0-9]{64}$/);assert.match(rotated,/^[a-f0-9]{64}$/);assert.notEqual(first,rotated);
});

test('distributed limiter requires a dedicated application-only pseudonym secret',async()=>{
 for(const value of [undefined,'too-short']){
  const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'https://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:value});
  let called=false;const restoreFetch=stubFetch(async()=>{called=true;throw new Error('fetch must not be called without a valid pseudonym secret');});
  try{await assert.rejects(admitDistributedLoginAttempt('203.0.113.17'),/no configurado/);assert.equal(called,false);}
  finally{restoreFetch();restoreEnv();}
 }
});

test('distributed identity key rejects empty, oversized and short-secret input',()=>{
 assert.throws(()=>distributedIdentityKey('',hashSecret),/invalido/);
 assert.throws(()=>distributedIdentityKey('x'.repeat(129),hashSecret),/invalido/);
 assert.throws(()=>distributedIdentityKey('203.0.113.17','short'),/invalido/);
});


test('public login fails closed before password verification when the HMAC secret is missing',async()=>{
 const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:'https://limiter.example/admit',CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:undefined,CHX018_ADMIN_PASSWORD_HASH:'configured-hash-must-not-be-checked',CHX018_SESSION_SECRET:'configured-session-secret-that-is-long-enough'});
 let called=false;const restoreFetch=stubFetch(async()=>{called=true;throw new Error('fetch must not be called without the HMAC secret');});
 try{const res=responseFixture();await loginHandler(request(),res.response);assert.equal(res.statusCode,503);assert.equal(called,false);assert.deepEqual(res.body,{error:'Autenticación no configurada'});}
 finally{restoreFetch();restoreEnv();}
});

test('distributed limiter rejects HTTPS endpoints with userinfo or fragments',async()=>{
 for(const endpoint of ['https://user:password@limiter.example/admit','https://limiter.example/admit#fragment']){
  const restoreEnv=setEnv({CHX018_RATE_LIMIT_URL:endpoint,CHX018_RATE_LIMIT_TOKEN:'test-shared-token',CHX018_RATE_LIMIT_HASH_SECRET:hashSecret});
  let called=false;const restoreFetch=stubFetch(async()=>{called=true;throw new Error('fetch must not be called for an unsafe endpoint URL');});
  try{await assert.rejects(admitDistributedLoginAttempt('203.0.113.17'),/no configurado/);assert.equal(called,false);}
  finally{restoreFetch();restoreEnv();}
 }
});
