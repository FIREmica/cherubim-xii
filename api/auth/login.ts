import type {PlatformRequest,PlatformResponse} from '../../src/platform/http.js';
import {admitLoginAttempt,createSession,verifyPassword} from '../../src/platform/auth.js';
import {jsonBody} from '../../src/platform/http.js';
export default function handler(req:PlatformRequest,res:PlatformResponse){
 if(req.method!=='POST'){res.status(405).json({error:'Método no permitido'});return;}
 try{const identity=String(req.headers['x-forwarded-for']??'unknown').split(',')[0].trim().slice(0,128)||'unknown';const admission=admitLoginAttempt(identity);if(!admission.allowed){res.setHeader('Retry-After',String(admission.retryAfterSeconds));res.status(429).json({error:'Demasiados intentos. Inténtalo más tarde.'});return;}const body=jsonBody(req),password=body.password;if(typeof password!=='string'||password.length>1024||!verifyPassword(password,process.env.CHX018_ADMIN_PASSWORD_HASH)){res.status(401).json({error:'Autenticación denegada'});return;}const session=createSession('configured-admin','supervisor');res.setHeader('Set-Cookie',`chx018_session=${session.token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=900`);res.status(200).json({role:session.claims.role,csrf:session.claims.csrf,expiresAt:session.claims.exp});}catch{res.status(503).json({error:'Autenticación no configurada'});}
import {createSession,verifyPassword} from '../../src/platform/auth.js';
import {jsonBody} from '../../src/platform/http.js';
export default function handler(req:PlatformRequest,res:PlatformResponse){
 if(req.method!=='POST'){res.status(405).json({error:'Método no permitido'});return;}
 try{const body=jsonBody(req),password=body.password;if(typeof password!=='string'||!verifyPassword(password,process.env.CHX018_ADMIN_PASSWORD_HASH)){res.status(401).json({error:'Autenticación denegada'});return;}const session=createSession('configured-admin','supervisor');res.setHeader('Set-Cookie',`chx018_session=${session.token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=900`);res.status(200).json({role:session.claims.role,csrf:session.claims.csrf,expiresAt:session.claims.exp});}catch{res.status(503).json({error:'Autenticación no configurada'});}
}
