import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {SQLiteStore} from '../../src/persistence/store.js';
import {IntegrityStore} from '../../src/persistence/integrity.js';
import {Conscience,type Provider} from '../../src/conscience/engine.js';
import {fingerprint} from '../../src/genesis/model.js';
const directory=process.argv[2]!,stage=process.argv[3]!;
const input=JSON.parse(readFileSync(join(directory,'public-input.json'),'utf8')) as {root:string;request:{id:string;missionId:string;agentId:string;evidence:{id:string;text:string}}};
let prepared=0;
function stopHere(){writeFileSync(join(directory,'crash-ready.json'),JSON.stringify({stage,simulated:true}));Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10000);throw new Error('El padre no terminó el proceso de prueba');}
const raw=new SQLiteStore(join(directory,'state.sqlite'));
const store=new IntegrityStore(raw,join(directory,'reference'),fingerprint(input.root),boundary=>{if(boundary==='prepared')prepared++;if((stage==='reservation'&&boundary==='database-committed'&&prepared===1)||(stage==='receipt'&&boundary==='prepared'&&prepared===3))stopHere();});
const provider:Provider={id:'llama-cpp',endpoint:'http://127.0.0.1:11435',async generate(r){if(stage==='attempt')stopHere();return{model:r.model,inputTokens:10,outputTokens:2,finishReason:'stop',text:JSON.stringify({agentId:r.agentId,label:'routine',summary:'simulated',evidenceIds:[r.evidence.id]})};}};
await new Conscience(store,'ai',input.root,provider).infer(input.request);
await store.close();
