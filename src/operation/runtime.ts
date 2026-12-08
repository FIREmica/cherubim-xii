import{spawn}from'node:child_process';
import{fileURLToPath}from'node:url';
import{setTimeout as pause}from'node:timers/promises';
import type{Bootstrap}from'./worker.js';
export function launchWorker(bootstrap:Bootstrap){
 const timeout=bootstrap.maxRunMs??1800000;if(!Number.isSafeInteger(timeout)||timeout<1||timeout>1800000)throw new Error('Límite temporal de proceso inválido');
 const child=spawn(process.execPath,[fileURLToPath(new URL('./worker.js',import.meta.url))],{cwd:process.cwd(),windowsHide:true,timeout,stdio:['pipe','pipe','pipe']});const events:Record<string,unknown>[]=[];let buffer='',failed=false;
 child.stdout.on('data',data=>{buffer+=String(data);let n;while((n=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,n);buffer=buffer.slice(n+1);try{if(events.length<128)events.push(JSON.parse(line) as Record<string,unknown>);}catch{failed=true;}}});child.stderr.on('data',()=>{failed=true;});
 const done=new Promise<{code:number|null;signal:NodeJS.Signals|null}>(resolve=>{child.on('error',()=>{failed=true;resolve({code:1,signal:null});});child.on('exit',(code,signal)=>resolve({code,signal}));});
 child.stdin.on('error',()=>{failed=true;});child.stdin.end(JSON.stringify(bootstrap));bootstrap.passphrase='';
 return{pid:child.pid,events,done,get alive(){return child.exitCode===null&&child.signalCode===null;},get failed(){return failed;},stop(){if(child.exitCode===null&&child.signalCode===null)child.kill();},async waitFor(predicate:(event:Record<string,unknown>)=>boolean,timeout=5000){const start=Date.now();while(Date.now()-start<timeout){const event=events.find(predicate);if(event)return event;if(child.exitCode!==null||child.signalCode!==null)throw new Error('Trabajador salió antes del evento');await pause(25);}throw new Error('Timeout del trabajador');}};
}
