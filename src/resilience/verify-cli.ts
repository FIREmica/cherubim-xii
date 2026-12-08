import {readFileSync} from 'node:fs';
import {verifyAccountingEvidence,verifySnapshot,type SnapshotBundle,type SnapshotCheckpoint} from './verify.js';
import type {AIProof} from '../conscience/types.js';
import type {IntegrityPoint} from '../persistence/integrity.js';
import type {Signed} from '../genesis/model.js';
try{
 const[mode,file,key,reference]=process.argv.slice(2);if(!['accounting','snapshot'].includes(mode??'')||!file||!key||!reference)throw new Error('Uso: verify-cli accounting|snapshot evidencia.json raiz-confiable.pem referencia-externa.json');
 const proof:unknown=JSON.parse(readFileSync(file,'utf8')),root=readFileSync(key,'utf8'),minimum:unknown=JSON.parse(readFileSync(reference,'utf8'));
 const result=mode==='accounting'?verifyAccountingEvidence(proof as Signed<AIProof>,root,minimum as IntegrityPoint):verifySnapshot(proof as Signed<SnapshotBundle>,minimum as Signed<SnapshotCheckpoint>,root);console.log(JSON.stringify(result));
}catch(error){console.error('Consolidación: evidencia rechazada:',error instanceof Error?error.message:'error desconocido');process.exitCode=1;}
