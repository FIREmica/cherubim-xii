export interface PlatformRequest {method?:string;headers:Record<string,string|string[]|undefined>;body?:unknown;url?:string}
export interface PlatformResponse {status(code:number):PlatformResponse;json(value:unknown):void;setHeader(name:string,value:string):void}
export function header(req:PlatformRequest,name:string):string|undefined{const value=req.headers[name.toLowerCase()]??req.headers[name];return Array.isArray(value)?value[0]:value;}
export function jsonBody(req:PlatformRequest):Record<string,unknown>{if(!req.body||typeof req.body!=='object'||Array.isArray(req.body))throw new TypeError('JSON inválido');return req.body as Record<string,unknown>;}
export function cookie(req:PlatformRequest,name:string):string|undefined{return header(req,'cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1);}
