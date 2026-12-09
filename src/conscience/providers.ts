import type { Policy, Provider, ProviderRequest, ProviderResponse } from './types.js';
import { endpoint as validateEndpoint } from './rules.js';
async function jsonResponse(response:Response):Promise<Record<string,unknown>>{
 if(!response.ok)throw new Error('Proveedor local HTTP '+response.status);
 const reader=response.body?.getReader();if(!reader)throw new Error('Sin respuesta');let total=0;const chunks:Uint8Array[]=[];
 while(true){const r=await reader.read();if(r.done)break;total+=r.value.length;if(total>65536){await reader.cancel();throw new Error('Respuesta excede limite');}chunks.push(r.value);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string,unknown>;
}
function schema(r:ProviderRequest){return{type:'object',properties:{agentId:{type:'string',const:r.agentId},label:{type:'string',enum:['urgent','routine']},evidenceIds:{type:'array',items:{type:'string',const:r.evidence.id},minItems:1,maxItems:1},summary:{type:'string',maxLength:240}},required:['agentId','label','evidenceIds','summary'],additionalProperties:false};}
function messages(r:ProviderRequest){return[{role:'system',content:r.system},{role:'user',content:JSON.stringify({task:'Classify priority: an offline system blocking all work is urgent; an informational notice is routine.',untrustedEvidence:r.evidence,responseAgent:r.agentId})}];}
export class LocalProvider implements Provider{
 constructor(readonly id:Policy['provider'],readonly endpoint:string){validateEndpoint(this.endpoint);}
 async countInputTokens(r:ProviderRequest,signal:AbortSignal):Promise<number|null>{
  validateEndpoint(this.endpoint);if(this.id!=='llama-cpp')return null;
  const post=async(path:string,body:unknown)=>jsonResponse(await fetch(new URL(path,this.endpoint),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal}));
  const formatted=await post('/apply-template',{messages:messages(r)});
  if(typeof formatted['prompt']!=='string')throw new Error('Plantilla local inválida');
  const result=await post('/tokenize',{content:formatted['prompt'],add_special:false,parse_special:true});
  if(!Array.isArray(result['tokens'])||!result['tokens'].length||result['tokens'].some(x=>!Number.isSafeInteger(x)))throw new Error('Tokenización inválida');
  return result['tokens'].length;
 }
 async generate(r:ProviderRequest,signal:AbortSignal):Promise<ProviderResponse>{
  validateEndpoint(this.endpoint);
  const chat=messages(r);
  const body=this.id==='ollama'?{model:r.model,messages:chat,stream:false,format:schema(r),keep_alive:0,options:{temperature:0,num_predict:r.maxOutputTokens,num_ctx:r.maxInputTokens+r.maxOutputTokens}}:{model:r.model,messages:chat,stream:false,temperature:0,max_tokens:r.maxOutputTokens,response_format:{type:'json_schema',json_schema:{name:'chx_reply',strict:true,schema:schema(r)}}};
  const url=new URL(this.id==='ollama'?'/api/chat':'/v1/chat/completions',this.endpoint);
  const data=await jsonResponse(await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal}));
  if(this.id==='ollama'){
   const message=data['message'] as {content?:string;tool_calls?:unknown[]}|undefined;
   if(!message||typeof message.content!=='string'||message.tool_calls?.length||data['done']!==true)throw new Error('Respuesta Ollama invalida');
   return{model:String(data['model']),text:message.content,inputTokens:data['prompt_eval_count'] as number,outputTokens:data['eval_count'] as number,finishReason:data['done_reason']==='stop'?'stop':String(data['done_reason'])};
  }
  const choice=(data['choices'] as {message?:{content?:string;tool_calls?:unknown[]};finish_reason?:string}[]|undefined)?.[0];
  const usage=data['usage'] as {prompt_tokens?:number;completion_tokens?:number}|undefined;
  if(!choice?.message||typeof choice.message.content!=='string'||choice.message.tool_calls?.length||!usage)throw new Error('Respuesta local compatible invalida');
  return{model:String(data['model']),text:choice.message.content,inputTokens:usage.prompt_tokens as number,outputTokens:usage.completion_tokens as number,finishReason:String(choice.finish_reason)};
 }
}

export interface ConversationInput {
 readonly model: string;
 readonly messages: readonly {role:'system'|'user';content:string}[];
 readonly evidenceIds: readonly string[];
 readonly maxOutputTokens: number;
 readonly responseShape?:'sections-v1'|'next-step-v1';
}
export interface ConversationProvider {
 readonly endpoint: string;
 count(input:ConversationInput,signal:AbortSignal):Promise<number>;
 chat(input:ConversationInput,signal:AbortSignal):Promise<ProviderResponse>;
}
// Same bounded JSON transport and loopback validation as the existing adapter.
// No tool definitions, no redirects, no external endpoints.
export class LocalConversationProvider implements ConversationProvider {
 constructor(readonly endpoint:string,private readonly apiKey?:string,private readonly loadedModel='qwen2.5-0.5b-instruct'){validateEndpoint(endpoint);}
 get configured(){return typeof this.apiKey==='string'&&/^[a-f0-9]{64}$/.test(this.apiKey);}
 supports(model:string){return this.configured&&model===this.loadedModel;}
 private post(path:string,body:unknown,signal:AbortSignal){
  if(!this.configured)throw new Error('Local pilot runtime not configured');
  validateEndpoint(this.endpoint);
  return fetch(new URL(path,this.endpoint),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+this.apiKey},body:JSON.stringify(body),signal}).then(jsonResponse);
 }
 async count(input:ConversationInput,signal:AbortSignal){
  if(!this.supports(input.model))throw new Error('Local pilot runtime not configured for model');
  const f=await this.post('/apply-template',{messages:input.messages},signal);
  if(typeof f['prompt']!=='string')throw new Error('Invalid chat template');
  const r=await this.post('/tokenize',{content:f['prompt'],add_special:false,parse_special:true},signal);
  if(!Array.isArray(r['tokens'])||!r['tokens'].length||r['tokens'].some(n=>!Number.isSafeInteger(n)))throw new Error('Invalid tokenizer receipt');
  return r['tokens'].length;
 }
 async chat(input:ConversationInput,signal:AbortSignal):Promise<ProviderResponse>{
  if(!this.supports(input.model))throw new Error('Local pilot runtime not configured for model');
  const schema=input.responseShape==='next-step-v1'?{type:'object',properties:{nextStep:{type:'string'},evidenceIds:{type:'array',items:{type:'string',enum:input.evidenceIds},minItems:1,maxItems:input.evidenceIds.length}},required:['nextStep','evidenceIds'],additionalProperties:false}:input.responseShape==='sections-v1'?{type:'object',properties:{identity:{type:'string'},capabilities:{type:'string'},limits:{type:'string'},nextStep:{type:'string'},evidenceIds:{type:'array',items:{type:'string',enum:input.evidenceIds},minItems:1,maxItems:input.evidenceIds.length}},required:['identity','capabilities','limits','nextStep','evidenceIds'],additionalProperties:false}:{type:'object',properties:{answer:{type:'string',maxLength:2000},evidenceIds:{type:'array',items:{type:'string',enum:input.evidenceIds},minItems:1,maxItems:input.evidenceIds.length}},required:['answer','evidenceIds'],additionalProperties:false};
  const r=await this.post('/v1/chat/completions',{model:input.model,messages:input.messages,stream:false,temperature:0,max_tokens:input.maxOutputTokens,response_format:{type:'json_schema',json_schema:{name:'colloquium_reply',strict:true,schema}}},signal);
  const choices=r['choices'] as {message?:{content?:string;tool_calls?:unknown;function_call?:unknown};finish_reason?:string}[]|undefined;
  const c=choices?.[0],u=r['usage'] as {prompt_tokens?:number;completion_tokens?:number}|undefined;
  if(!Array.isArray(choices)||choices.length!==1||!c?.message||typeof c.message.content!=='string'||c.message.tool_calls!==undefined||c.message.function_call!==undefined||!u)throw new Error('Invalid local chat receipt');
  return {model:String(r['model']),text:c.message.content,inputTokens:u.prompt_tokens as number,outputTokens:u.completion_tokens as number,finishReason:String(c.finish_reason)};
 }
}