// One foreground Windows session. Does not sign grants or call generation.
import {execFileSync,spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir,freemem} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {randomBytes,createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {createServer} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';

if(process.platform!=='win32'||process.argv.length!==3||!['--check','--start','--check-0003','--start-0003'].includes(process.argv[2]))throw new Error('Windows only: node scripts/colloquium-local-runner.mjs --check | --start | --check-0003 | --start-0003');
const here=resolve(execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim());
if(resolve(process.cwd()).toLowerCase()!==here.toLowerCase())throw new Error('Run from the project root');
const main=dirname(resolve(execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{encoding:'utf8'}).trim()));
const large=process.argv[2].endsWith('-0003');
const alias=large?'qwen2.5-1.5b-instruct':'qwen2.5-0.5b-instruct';
const runtime=join(main,'var','consciencia-runtime'),model=join(runtime,alias+'-q4_k_m.gguf');
const exe=join(runtime,'bin','llama-server.exe');
const proof=JSON.parse(execFileSync('python',[join(main,'scripts','verify-windows-runtime.py')],{cwd:main,encoding:'utf8',windowsHide:true,timeout:60000}));
const pins={
 'runtime.zip':'d081e58e8c7428774e6bb512cc0c68f35bb274c145e49186369edb1ddba7364a',
 'qwen2.5-0.5b-instruct-q4_k_m.gguf':'74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db'
};
if(proof.runtimeTag!=='b13024'||proof.installedNativeFilesVerified!==51||proof.executableSha256!=='0a354d21b0fe7077695ce5d23e1cca0a90db6022e5c4e9446c52eb1558363c7f'||proof.files.length!==2||Object.entries(pins).some(([file,sha])=>!proof.files.some(f=>f.file===file&&f.sha256===sha))||proof.serverStarted!==false||proof.inferenceCalls!==0)throw new Error('Runtime integrity mismatch');
console.log('Verified pinned runtime and 51 native files; no model loaded or inference.');
if(large){
 const hash=createHash('sha256');for await(const chunk of createReadStream(model))hash.update(chunk);
 if(hash.digest('hex')!=='6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e')throw new Error('Comparison model hash mismatch');
 console.log('Verified Qwen 1.5B official artifact; no inference.');
}
if(process.argv[2].startsWith('--check'))process.exit(0);
if(!existsSync(join(here,'dist','src','console','server.js')))throw new Error('Run npm run build first');
async function free(port){return new Promise((ok,fail)=>{const s=createServer();s.once('error',fail);s.listen(port,'127.0.0.1',()=>s.close(ok));});}
await free(11435);await free(3187);
if(large&&freemem()<2100*1024*1024)throw new Error('At least 2100 MiB of available RAM required before loading Qwen 1.5B; close unused programs. No model loaded.');
const {startConsole}=await import('../dist/src/console/server.js');
const dir=mkdtempSync(join(tmpdir(),'chx-colloquium-key-')),keyFile=join(dir,'key.txt'),key=randomBytes(32).toString('hex');
let app,child,exit,stopping=false,signalResolve;
const stopped=new Promise(r=>{signalResolve=r;});
const stop=()=>{stopping=true;signalResolve();};
for(const s of ['SIGINT','SIGTERM'])process.once(s,stop);
try{
 writeFileSync(keyFile,key+'\n',{flag:'wx',mode:0o600});
 const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>!/^LLAMA_/i.test(name)&&name!=='CHX_COLLOQUIUM_API_KEY'));
 child=spawn(exe,['-m',model,'--host','127.0.0.1','--port','11435','--alias',alias,'--api-key-file',keyFile,'--ctx-size','2048','--parallel','1','--threads','2','--n-gpu-layers','0','--n-predict','512','--no-warmup','--no-webui','--no-ui-mcp-proxy','--no-slots','--no-context-shift','--log-disable'],{cwd:dirname(exe),env,stdio:'ignore',windowsHide:true});
 exit=new Promise(r=>{child.once('error',e=>r({error:e.message}));child.once('exit',(code,signal)=>r({code,signal}));});
 let ready=false;
 for(let i=0;i<120&&!stopping;i++){
  if(child.exitCode!==null||child.signalCode!==null)break;
  try{const response=await fetch('http://127.0.0.1:11435/health',{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(1000)});if(response.ok){ready=true;break;}}catch{}
  await delay(250);
 }
 if(stopping)throw new Error('Startup cancelled');
 if(!ready)throw new Error('Local runtime did not become ready; no inference requested');
 app=await startConsole({directory:join(main,'var','console-colloquium-live'),port:3187,colloquiumApiKey:key,colloquiumModel:alias});
 console.log('Local supervised pilot: '+app.origin+'/ (copy into browser). No inference until a signed question and explicit Run.');
 console.log('Use Ctrl+C to close both local processes. Existing console at 3186 is untouched.');
 await Promise.race([exit,stopped]);
 if(!stopping)throw new Error('Local model exited; pilot stopped');
}finally{
 try{if(app)await app.close();}finally{
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exit,delay(3000)]);}
  if(child&&child.exitCode===null&&child.signalCode===null){console.error('Runtime did not confirm exit; close the owned process before reuse.');process.exitCode=1;}
  else rmSync(dir,{recursive:true,force:true});
  for(const s of ['SIGINT','SIGTERM'])process.removeListener(s,stop);
 }
}
