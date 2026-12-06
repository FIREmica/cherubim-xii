import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LocalProvider } from '../src/conscience/providers.js';
import type { ProviderRequest } from '../src/conscience/types.js';
const request:ProviderRequest={id:'call-1',missionId:'CONSCIENCIA-0001',agentId:'CHX-11',evidence:{id:'FIX-01',text:'Synthetic offline server'},model:'chx-qwen-local',system:'Trusted instructions',maxInputTokens:768,maxOutputTokens:96};
test('adaptadores locales rechazan endpoints externos, credenciales y redirecciones',()=>{
 for(const url of ['https://api.example.invalid','http://127.0.0.1:8000','http://user:secret@127.0.0.1:11435','http://127.0.0.1:11435/?target=external'])assert.throws(()=>new LocalProvider('llama-cpp',url));
});
test('llama.cpp usa schema estricto sin herramientas y preserva contadores del backend',async t=>{
 let body:Record<string,unknown>|undefined;
 t.mock.method(globalThis,'fetch',async(_url:unknown,init:RequestInit)=>{body=JSON.parse(String(init.body));assert.equal(init.redirect,'error');return new Response(JSON.stringify({model:request.model,choices:[{message:{content:'{}'},finish_reason:'stop'}],usage:{prompt_tokens:123,completion_tokens:20}}));});
 const result=await new LocalProvider('llama-cpp','http://127.0.0.1:11435').generate(request,new AbortController().signal);
 assert.equal(result.inputTokens,123);assert.equal(result.outputTokens,20);assert.equal(body?.['tools'],undefined);
});
test('Ollama conserva contadores y no transforma null en consumo cero',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({model:request.model,message:{content:'{}'},done:true,done_reason:'stop',prompt_eval_count:null,eval_count:20})));
 const result=await new LocalProvider('ollama','http://127.0.0.1:11434').generate(request,new AbortController().signal);
 assert.equal(Number.isSafeInteger(result.inputTokens),false);
 assert.equal(await new LocalProvider('ollama','http://127.0.0.1:11434').countInputTokens(request,new AbortController().signal),null);
});
test('respuesta con tool_calls, HTTP fallido y tamaño excesivo se rechaza',async t=>{
 for(const response of [
  ()=>new Response('{}',{status:500}),
  ()=>new Response(JSON.stringify({model:request.model,choices:[{message:{content:'{}',tool_calls:[{}]},finish_reason:'stop'}],usage:{prompt_tokens:1,completion_tokens:1}})),
  ()=>new Response('x'.repeat(66000))
 ]){
  const mocked=t.mock.method(globalThis,'fetch',async()=>response());
  await assert.rejects(new LocalProvider('llama-cpp','http://127.0.0.1:11435').generate(request,new AbortController().signal));mocked.mock.restore();
 }
});
test('tokenización local previa usa la misma plantilla, sin generar respuestas',async t=>{
 const urls:string[]=[];
 t.mock.method(globalThis,'fetch',async(url:URL,init:RequestInit)=>{urls.push(url.pathname);const body=JSON.parse(String(init.body));return new Response(JSON.stringify(url.pathname==='/apply-template'?{prompt:'formatted chat'}:{tokens:body.content==='formatted chat'?[1,2,3]:[]}));});
 const provider=new LocalProvider('llama-cpp','http://127.0.0.1:11435');
 assert.equal(await provider.countInputTokens(request,new AbortController().signal),3);assert.deepEqual(urls,['/apply-template','/tokenize']);
});
