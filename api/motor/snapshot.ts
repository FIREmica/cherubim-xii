import type {PlatformRequest,PlatformResponse} from '../../src/platform/http.js';
import {cookie,header} from '../../src/platform/http.js';
import {readSession} from '../../src/platform/auth.js';
import {motorSnapshot} from '../../src/platform/motor-gateway.js';
export default async function handler(req:PlatformRequest,res:PlatformResponse){const claims=readSession(cookie(req,'chx018_session'));if(!claims){res.status(401).json({error:'Sesión requerida'});return;}if(header(req,'x-csrf-token')!==claims.csrf){res.status(403).json({error:'CSRF denegado'});return;}try{res.status(200).json(await motorSnapshot());}catch{res.status(503).json({error:'Motor remoto no disponible o no configurado'});}}
