import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync,sign } from 'node:crypto';
import { mkdtempSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { canonical,digest,fingerprint } from '../src/genesis/model.js';
import { SQLiteStore } from '../src/persistence/store.js';
import { Custody,custodyPlan,type Certificate,type MissionGrant } from '../src/custody/engine.js';
function key(){const p=generateKeyPairSync('ed25519');const pem=p.publicKey.export({type:'spki',format:'pem'}).toString();return{pem,id:fingerprint(pem),signed:<T>(payload:T)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),p.privateKey).toString('base64')})};}
test('renovación humana conserva clave, rol y presupuesto y no prolonga grants existentes',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'chx-renew-')),store=new SQLiteStore(join(folder,'state.sqlite')),root=key(),human=key();const e=new Custody(store,'renew',root.pem),now=Date.now();
 const cert:Certificate={kind:'human-key',id:human.id,role:'human-supervisor',publicKey:human.pem,epoch:1,notBefore:now-1000,notAfter:now+60000,globalUnits:12};
 const grant=(id:string,epoch:number)=>human.signed<MissionGrant>({kind:'mission-grant',id:'grant-'+id,missionId:id,planHash:digest(custodyPlan(id,'identity')),keyId:human.id,epoch,issuedAt:Date.now(),expiresAt:now+50000,maxUnits:1,agentUnits:1,nonce:'nonce-'+id});
 try{
  await e.initialize(root.signed(cert));await e.create(custodyPlan('CUSTODIA-RENEW-OLD','identity'));await e.authorize(grant('CUSTODIA-RENEW-OLD',1));
  await assert.rejects(e.renew(human.signed({kind:'renew-certificate',nonce:'self',certificate:root.signed({...cert,epoch:2,notAfter:now+120000})})));
  await assert.rejects(e.renew(root.signed({kind:'renew-certificate',nonce:'expand',certificate:root.signed({...cert,epoch:2,notAfter:now+120000,globalUnits:24})})));
  await e.renew(root.signed({kind:'renew-certificate',nonce:'renew',certificate:root.signed({...cert,epoch:2,notAfter:now+120000})}));
  assert.equal((await e.report('CUSTODIA-RENEW-OLD')).grant?.payload.expiresAt,now+50000);await e.step('CUSTODIA-RENEW-OLD');
  await e.create(custodyPlan('CUSTODIA-RENEW-NEW','identity'));await e.authorize(grant('CUSTODIA-RENEW-NEW',2));await e.step('CUSTODIA-RENEW-NEW');assert.equal((await e.report('CUSTODIA-RENEW-NEW')).status,'completada');
 }finally{await store.close();rmSync(folder,{recursive:true,force:true});}
});
