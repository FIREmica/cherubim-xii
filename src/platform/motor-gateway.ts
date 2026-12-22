export interface MotorSnapshot {status:'connected';source:'remote-gateway';capabilities:string[];observedAt:string}
export function motorConfig(){const url=process.env.CHX018_MOTOR_URL;return url&&/^https:\/\//.test(url)?url:undefined;}
export async function motorSnapshot():Promise<MotorSnapshot>{
 const url=motorConfig();if(!url)throw new Error('Motor remoto CHX-018 no configurado');
 const response=await fetch(`${url.replace(/\/$/,'')}/health`,{headers:{accept:'application/json'},signal:AbortSignal.timeout(3000)});
 if(!response.ok)throw new Error('Motor remoto no disponible');const value=await response.json() as {capabilities?:unknown};
 if(!Array.isArray(value.capabilities)||!value.capabilities.every(v=>typeof v==='string'))throw new Error('Respuesta del motor no verificable');
 return{status:'connected',source:'remote-gateway',capabilities:value.capabilities,observedAt:new Date().toISOString()};
}
