import { createServer, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { ConsoleService, type Keys } from './service.js';
import { observeLocalProcessResources } from '../observability/process-resource-adapter.js';
interface Session {csrf:string;expires:number;readOnly:boolean;keys:Keys|undefined;requests:number}
const equal=(a:string,b:string)=>Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export async function startConsole(options:{directory:string;port:number;colloquiumApiKey?:string;colloquiumModel?:string}){
 const service=new ConsoleService(options.directory,options.colloquiumApiKey,options.colloquiumModel),sessions=new Map<string,Session>();let origin='',authFailures=0,authWindow=Date.now();
 const send=(res:ServerResponse,status:number,value:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
 const server=createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Cache-Control','no-store');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  try{
   if(req.headers.host!==new URL(origin).host||(req.headers.origin&&req.headers.origin!==origin)){await service.security('origin-or-host.denied');send(res,403,{error:'Acceso denegado / Access denied'});return;}
   const path=req.url??'';
   const assets:Record<string,[string,string]>={'/':['src/console/web/index.html','text/html; charset=utf-8'],'/observability':['src/console/web/observability.html','text/html; charset=utf-8'],'/observability-client.js':['dist/src/console/observability-client.js','text/javascript; charset=utf-8'],'/style.css':['src/console/web/style.css','text/css; charset=utf-8'],'/collective.css':['src/console/web/collective.css','text/css; charset=utf-8'],'/holographic.css':['src/console/web/holographic.css','text/css; charset=utf-8'],'/client.js':['dist/src/console/client.js','text/javascript; charset=utf-8'],'/eden/catalog.js':['dist/src/eden/catalog.js','text/javascript; charset=utf-8']};
   if(req.method==='GET'&&Object.hasOwn(assets,path)){const asset=assets[path]!;res.writeHead(200,{'Content-Type':asset[1]});res.end(readFileSync(asset[0]));return;}
   if(req.method==='GET'&&path==='/api/status'){send(res,200,{configured:service.configured()});return;}
   if(!['/api/setup','/api/login','/api/logout','/api/state','/api/action','/api/evidence','/api/developer/scan','/api/observability/resources'].includes(path)){send(res,404,{error:'No encontrado / Not found'});return;}
   let body:Record<string,unknown>={};
   if(req.method==='POST'){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json'){send(res,403,{error:'Origen o formato denegado / Origin or format denied'});return;}
    const chunks:Buffer[]=[];let size=0;for await(const chunk of req){size+=Buffer.byteLength(chunk);if(size>(path==='/api/developer/scan'?850000:8192)){send(res,413,{error:'Entrada demasiado grande / Input too large'});return;}chunks.push(Buffer.from(chunk));}
    try{const parsed:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error();body=parsed as Record<string,unknown>;}catch{send(res,400,{error:'Entrada inválida / Invalid input'});return;}
   }
   if(req.method==='POST'&&(path==='/api/setup'||path==='/api/login')){
    if(Date.now()-authWindow>60000){authWindow=Date.now();authFailures=0;}if(authFailures>=5){send(res,429,{error:'Demasiados intentos / Too many attempts'});return;}
    if(typeof body['passphrase']!=='string'||Object.keys(body).some(k=>!['passphrase','readOnly'].includes(k))||(body['readOnly']!==undefined&&typeof body['readOnly']!=='boolean')){send(res,400,{error:'Entrada inválida / Invalid input'});return;}
    try{
     if(path==='/api/setup'){await service.setup(body['passphrase']);send(res,201,{ok:true});return;}
     const keys=service.unlock(body['passphrase']);const readOnly=body['readOnly']===true;for(const [id,s]of sessions)if(s.expires<Date.now())sessions.delete(id);
     if(sessions.size>=16){send(res,429,{error:'Límite de sesiones / Session limit'});return;}
     const id=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex');sessions.set(id,{csrf,expires:Date.now()+900000,readOnly,keys:readOnly?undefined:keys,requests:0});res.setHeader('Set-Cookie',`chx_session=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=900`);send(res,200,{csrf,role:readOnly?'observer':'supervisor'});return;
    }catch{authFailures++;await service.security('authentication.denied');send(res,401,{error:'Autenticación denegada / Authentication denied'});return;}
   }
   const token=/\bchx_session=([a-f0-9]{64})\b/.exec(req.headers.cookie??'')?.[1]??'',session=sessions.get(token);
   if(!session||session.expires<=Date.now()){sessions.delete(token);send(res,401,{error:'Sesión requerida / Session required'});return;}
   if(++session.requests>256){send(res,429,{error:'Límite de sesión / Session limit'});return;}
   if(req.method==='GET'&&path==='/api/observability/resources'){const observation=observeLocalProcessResources(randomUUID());send(res,observation.status==='available'?200:503,observation);return;}
   if(req.method==='GET'&&path==='/api/state'){send(res,200,{...await service.state(session.readOnly),csrf:session.csrf});return;}
   if(req.method==='GET'&&path==='/api/evidence'){if(session.readOnly||!session.keys){send(res,403,{error:'Permiso humano requerido / Human permission required'});return;}send(res,200,await service.evidence(session.keys));return;}
   if(req.method!=='POST'){send(res,405,{error:'Método denegado / Method denied'});return;}
   if(!equal(String(req.headers['x-csrf-token']??''),session.csrf)){await service.security('csrf.denied');send(res,403,{error:'CSRF denegado / CSRF denied'});return;}
   if(path==='/api/developer/scan'){
     if(session.readOnly||!session.keys){await service.security('developer.scan.permission-denied');send(res,403,{error:'Permiso humano requerido / Human permission required'});return;}
     try{const scan=await service.developerScan(body,session.keys);send(res,201,{ok:true,scan});}catch(e){await service.security('developer.scan.denied');send(res,e instanceof TypeError?400:409,{error:e instanceof TypeError?e.message:'Verificaci?n rechazada / Scan rejected'});}return;
    }
    if(path==='/api/logout'){sessions.delete(token);res.setHeader('Set-Cookie','chx_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');send(res,200,{ok:true});return;}
   if(path!=='/api/action'||session.readOnly||!session.keys){await service.security('permission.denied');send(res,403,{error:'Permiso humano requerido / Human permission required'});return;}
   try{const result=await service.action(body,session.keys);send(res,200,{ok:true,...result});}catch(e){await service.security('action.denied');send(res,e instanceof TypeError?400:409,{error:'Operación rechazada por el motor / Operation rejected by engine'});}
  }catch{if(!res.headersSent)send(res,503,{error:'Estado no disponible / State unavailable'});else res.end();}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;server.maxHeadersCount=32;
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(options.port,'127.0.0.1',()=>{const address=server.address();if(!address||typeof address==='string')throw new Error('Sin puerto');origin='http://127.0.0.1:'+address.port;resolve();});});
 return{origin,service,close:async()=>{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));sessions.clear();await service.close();}};
}
