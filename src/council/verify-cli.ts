import {readFileSync} from 'node:fs';
import {verifyAlbedrio,type AlbedrioPayload} from './evidence.js';
import type {Signed} from '../genesis/model.js';
try{
 const [file='docs/evidence/ALBEDRIO-0001.json',key='docs/evidence/ALBEDRIO_ROOT.public.pem']=process.argv.slice(2);
 console.log(JSON.stringify(verifyAlbedrio(JSON.parse(readFileSync(file,'utf8')) as Signed<AlbedrioPayload>,readFileSync(key,'utf8'))));
}catch(error){console.error('ALBEDRIO: evidencia no válida:',error instanceof Error?error.message:'error desconocido');process.exitCode=1;}
