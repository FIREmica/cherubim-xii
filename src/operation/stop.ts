import {mkdirSync,readdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {join}from'node:path';
import {randomUUID}from'node:crypto';
export interface StopLatch {snapshot():string[];trigger():void;clear(captured:string[]):void}
export class MemoryStop implements StopLatch{private flags:string[]=[];snapshot(){return[...this.flags];}trigger(){this.flags.push(randomUUID());}clear(captured:string[]){this.flags=this.flags.filter(x=>!captured.includes(x));}}
// Cada parada crea un marcador distinto: resume no borra paradas posteriores.
export class FileStop implements StopLatch{
 constructor(private readonly directory:string){mkdirSync(directory,{recursive:true});}
 snapshot(){return readdirSync(this.directory);}
 trigger(){writeFileSync(join(this.directory,randomUUID()+'.stop'),'stop\n',{flag:'wx'});}
 clear(captured:string[]){for(const name of captured){if(!/^[a-f0-9-]{36}\.stop$/.test(name))continue;try{unlinkSync(join(this.directory,name));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}}
}
