import{readFileSync,realpathSync,lstatSync}from'node:fs';
import{join,resolve}from'node:path';
import{createHash}from'node:crypto';
import{digest}from'../genesis/model.js';
import{classify}from'../memory/engine.js';
export type TaskKind='synthetic-priority'|'local-doc-inventory';
export interface Spec{id:string;kind:TaskKind;expectedResultHash:string}
export interface Result{synthetic:boolean;label?:'urgent'|'routine';files?:{path:string;bytes:number;sha256:string}[]}
function calculate(kind:TaskKind,repository:string):Result{
 if(kind==='synthetic-priority')return{synthetic:true,label:classify({subject:'storage server',state:'offline',impact:'blocked'})};
 if(kind!=='local-doc-inventory')throw new Error('Tarea fuera del alcance');
 const root=realpathSync(repository);const files=['CONSTITUTION.md','package.json'].map(path=>{
  const file=join(root,path);if(lstatSync(file).isSymbolicLink()||realpathSync(file).toLowerCase()!==resolve(root,path).toLowerCase()||!lstatSync(file).isFile()||lstatSync(file).size>131072)throw new Error('Archivo fuera del alcance');
  const bytes=readFileSync(file);return{path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 });return{synthetic:false,files};
}
export function makeSpec(id:string,kind:TaskKind,repository:string):Spec{if(!/^OPERACION-[A-Z0-9-]{1,50}$/.test(id))throw new Error('ID inválida');return{id,kind,expectedResultHash:digest(calculate(kind,repository))};}
export function executeSpec(spec:Spec,repository:string):Result{if(Object.keys(spec).sort().join(',')!=='expectedResultHash,id,kind'||!/^OPERACION-[A-Z0-9-]{1,50}$/.test(spec.id))throw new Error('Spec inválida');const result=calculate(spec.kind,repository);if(digest(result)!==spec.expectedResultHash)throw new Error('Entrada modificada desde aprobación');return result;}
