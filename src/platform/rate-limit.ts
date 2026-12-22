import {identityHash,type LoginAdmission} from './auth.js';
export async function admitDistributedLoginAttempt(identity:string):Promise<LoginAdmission>{
 const endpoint=process.env.CHX018_RATE_LIMIT_URL,token=process.env.CHX018_RATE_LIMIT_TOKEN;
 if(!endpoint||!/^https:\/\//.test(endpoint)||!token)throw new Error('Limitador distribuido CHX-018 no configurado');
 const response=await fetch(endpoint,{method:'POST',headers:{authorization:`Bearer ${token}`, 'content-type':'application/json',accept:'application/json'},body:JSON.stringify({key:identityHash(identity)}),signal:AbortSignal.timeout(2500)});
 if(!response.ok)throw new Error('Limitador distribuido no disponible');
 const value=await response.json() as {allowed?:unknown;retryAfterSeconds?:unknown};
 const retryAfterSeconds=value.retryAfterSeconds;
 if(typeof value.allowed!=='boolean'||typeof retryAfterSeconds!=='number'||!Number.isSafeInteger(retryAfterSeconds)||retryAfterSeconds<0||retryAfterSeconds>3600)throw new Error('Respuesta de limitador no verificable');
 return{allowed:value.allowed,retryAfterSeconds};
}
