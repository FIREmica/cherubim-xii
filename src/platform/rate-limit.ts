import {createHmac} from 'node:crypto';
import type {LoginAdmission} from './auth.js';

const MAX_IDENTITY_BYTES=128;
const MIN_HASH_SECRET_BYTES=32;

function configuration(){
 const endpointValue=process.env.CHX018_RATE_LIMIT_URL;
 const token=process.env.CHX018_RATE_LIMIT_TOKEN;
 const hashSecret=process.env.CHX018_RATE_LIMIT_HASH_SECRET;
 if(!endpointValue||!token||!hashSecret||Buffer.byteLength(hashSecret,'utf8')<MIN_HASH_SECRET_BYTES)throw new Error('Limitador distribuido CHX-018 no configurado');
 let endpoint:URL;
 try{endpoint=new URL(endpointValue);}catch{throw new Error('Limitador distribuido CHX-018 no configurado');}
 if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.hash)throw new Error('Limitador distribuido CHX-018 no configurado');
 return{endpoint,token,hashSecret};
}

export function distributedIdentityKey(identity:string,hashSecret:string):string{
 if(typeof identity!=='string'||!identity||Buffer.byteLength(identity,'utf8')>MAX_IDENTITY_BYTES||typeof hashSecret!=='string'||Buffer.byteLength(hashSecret,'utf8')<MIN_HASH_SECRET_BYTES)throw new Error('Identidad o secreto de pseudonimizacion invalido');
 return createHmac('sha256',hashSecret).update(identity,'utf8').digest('hex');
}

export async function admitDistributedLoginAttempt(identity:string):Promise<LoginAdmission>{
 const{endpoint,token,hashSecret}=configuration();
 const key=distributedIdentityKey(identity,hashSecret);
 const response=await fetch(endpoint,{method:'POST',redirect:'error',headers:{authorization:`Bearer ${token}`, 'content-type':'application/json',accept:'application/json'},body:JSON.stringify({key}),signal:AbortSignal.timeout(2500)});
 if(!response.ok)throw new Error('Limitador distribuido no disponible');
 const value=await response.json() as {allowed?:unknown;retryAfterSeconds?:unknown};
 const retryAfterSeconds=value.retryAfterSeconds;
 if(typeof value.allowed!=='boolean'||typeof retryAfterSeconds!=='number'||!Number.isSafeInteger(retryAfterSeconds)||retryAfterSeconds<0||retryAfterSeconds>3600)throw new Error('Respuesta de limitador no verificable');
 return{allowed:value.allowed,retryAfterSeconds};
}
