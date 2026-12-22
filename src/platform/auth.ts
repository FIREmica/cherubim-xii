import {createHmac,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {createHash} from 'node:crypto';


// Best-effort per-isolate admission control. This is deliberately not represented
// as a distributed rate limiter; deployments must still put a shared edge limit
// in front of the public endpoint.
const loginAttempts=new Map<string,{count:number;windowStart:number;blockedUntil:number}>();
const LOGIN_WINDOW_MS=60_000;
const LOGIN_MAX_ATTEMPTS=5;
const LOGIN_BLOCK_MS=60_000;
const LOGIN_MAX_KEYS=2048;
export type LoginAdmission={allowed:boolean;retryAfterSeconds:number};
export function identityHash(identity:string):string{return createHash('sha256').update(identity).digest('hex');}
export function admitLoginAttempt(identity:string,now=Date.now()):LoginAdmission{
 const key=identityHash(identity);
 for(const [candidate,state] of loginAttempts){if(now-state.windowStart>LOGIN_WINDOW_MS&&now>=state.blockedUntil)loginAttempts.delete(candidate);}
 let state=loginAttempts.get(key);
 if(!state){if(loginAttempts.size>=LOGIN_MAX_KEYS){const oldest=loginAttempts.keys().next().value;if(oldest)loginAttempts.delete(oldest);}state={count:0,windowStart:now,blockedUntil:0};loginAttempts.set(key,state);}
 if(now<state.blockedUntil)return{allowed:false,retryAfterSeconds:Math.max(1,Math.ceil((state.blockedUntil-now)/1000))};
 if(now-state.windowStart>=LOGIN_WINDOW_MS){state.count=0;state.windowStart=now;}
 state.count++;
 if(state.count>LOGIN_MAX_ATTEMPTS){state.blockedUntil=now+LOGIN_BLOCK_MS;return{allowed:false,retryAfterSeconds:LOGIN_BLOCK_MS/1000};}
 return{allowed:true,retryAfterSeconds:0};
}

export type PlatformRole='observer'|'supervisor';
export const SESSION_COOKIE_NAME='chx018_session';
export interface SessionClaims {sub:string;role:PlatformRole;iat:number;exp:number;csrf:string}
const b64=(value:Buffer|string)=>Buffer.from(value).toString('base64url');
const decode=(value:string)=>Buffer.from(value,'base64url').toString('utf8');
function secret(){const value=process.env.CHX018_SESSION_SECRET;if(!value||value.length<32)throw new Error('CHX018_SESSION_SECRET no configurado');return value;}
export function verifyPassword(password:string,encoded:string|undefined):boolean{
 if(!encoded||!password||!encoded.startsWith('scrypt$'))return false;
 try{const [,n,r,p,salt,expected]=encoded.split('$');if(!n||!r||!p||!salt||!expected)return false;const actual=scryptSync(password,Buffer.from(salt,'base64url'),Buffer.from(expected,'base64url').length,{N:Number(n),r:Number(r),p:Number(p),maxmem:32*1024*1024});const target=Buffer.from(expected,'base64url');return actual.length===target.length&&timingSafeEqual(actual,target);}catch{return false;}
}
export function createSession(sub:string,role:PlatformRole,now=Date.now()):{token:string;claims:SessionClaims}{
 const claims:SessionClaims={sub,role,iat:now,exp:now+15*60*1000,csrf:b64(randomBytes(32))};const payload=b64(JSON.stringify(claims));const sig=b64(createHmac('sha256',secret()).update(payload).digest());return{token:`${payload}.${sig}`,claims};
}
export function readSession(token:string|undefined,now=Date.now()):SessionClaims|null{
 try{if(!token) return null;const [payload,sig]=token.split('.');if(!payload||!sig)return null;const expected=b64(createHmac('sha256',secret()).update(payload).digest());const a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))return null;const claims=JSON.parse(decode(payload)) as SessionClaims;if(!claims||!['observer','supervisor'].includes(claims.role)||typeof claims.sub!=='string'||typeof claims.csrf!=='string'||claims.exp<=now)return null;return claims;}catch{return null;}
}
export function passwordHash(password:string):string{if(!password||password.length<12)throw new Error('La contraseña debe tener al menos 12 caracteres');const salt=randomBytes(16),hash=scryptSync(password,salt,32,{N:16384,r:8,p:1,maxmem:32*1024*1024});return`scrypt$16384$8$1$${b64(salt)}$${b64(hash)}`;}
