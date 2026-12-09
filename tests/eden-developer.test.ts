import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KeyVault } from '../src/custody/vault.js';
import { fingerprint } from '../src/genesis/model.js';
import { IntegrityStore } from '../src/persistence/integrity.js';
import { SQLiteStore } from '../src/persistence/store.js';
import { EdenDeveloper, scanSource, buildReport, type DeveloperLanguage } from '../src/eden/developer.js';

const passphrase='synthetic-eden-developer-test-passphrase';
async function fixture(){
 const directory=mkdtempSync(join(tmpdir(),'chx-eden-developer-'));
 const root=KeyVault.create(join(directory,'root.pem'),passphrase),human=KeyVault.create(join(directory,'human.pem'),passphrase);
 const base=new SQLiteStore(join(directory,'store.sqlite')),store=new IntegrityStore(base,join(directory,'integrity'),fingerprint(root.publicKey));
 const service=new EdenDeveloper(store,root.publicKey,human.publicKey);
 return{directory,root,human,base,store,service,humanSign:human.signed.bind(human),rootSign:root.signed.bind(root),cleanup:async()=>{await store.close();rmSync(directory,{recursive:true,force:true});}};
}
test('Developer port retains deterministic rules, scores and redacts credential fragments',()=>{
 const code=[
  'const apiKey = "super-secret-token-value";',
  'const aws = "AKIA1234567890ABCDEF";',
  'const provider = "sk-12345678901234567890";',
  'eval(userInput);',
  'console.log("TODO: remove");',
  'process.env.PUBLIC_TOKEN;',
  '-----BEGIN PRIVATE KEY-----',
 ].join('\n');
 const scan=scanSource({code,language:'javascript'});
 assert.equal(scan.checks_total,15);
 assert.equal(scan.risk_level,'alto');
 assert.ok(scan.findings.some(f=>f.rule==='secreto_expuesto'));
 assert.ok(scan.findings.some(f=>f.rule==='clave_aws'));
 assert.ok(scan.findings.some(f=>f.rule==='clave_modelo'));
 assert.ok(scan.findings.some(f=>f.rule==='clave_privada'));
 assert.ok(scan.findings.some(f=>f.rule==='ejecucion_dinamica'));
 assert.ok(scan.findings.every(f=>!f.excerpt.includes('super-secret-token-value')&&!f.excerpt.includes('AKIA1234567890ABCDEF')&&!f.excerpt.includes('sk-12345678901234567890')));
 const report=buildReport({fileName:'example.ts',language:'typescript',organizationName:'Test org',scan,checkedAt:new Date(0).toISOString()});
 assert.match(report,/Alcance y límites/);assert.doesNotMatch(report,/super-secret-token-value|AKIA1234567890ABCDEF|sk-12345678901234567890/);
});
test('Developer accepts only bounded text files and known language labels',async()=>{
 const f=await fixture();
 try{
  await assert.rejects(f.service.scan({code:'x'.repeat(400001),fileName:'large.ts',language:'typescript'},f.humanSign,f.rootSign));
  await assert.rejects(f.service.scan({code:'a\u0000b',fileName:'binary.ts',language:'typescript'},f.humanSign,f.rootSign));
  await assert.rejects(f.service.scan({code:'const x=1;',fileName:'../secret.ts',language:'typescript'},f.humanSign,f.rootSign));
  await assert.rejects(f.service.scan({code:'const x=1;',fileName:'valid.ts',language:'invalid' as DeveloperLanguage},f.humanSign,f.rootSign));
 }finally{await f.cleanup();}
});
test('Developer stores signed report metadata and hash but never persists source code',async()=>{
 const f=await fixture();
 try{
  const code='const password = "private-value-should-not-persist";\nconsole.log("TODO");';
  const scan=await f.service.scan({code,fileName:'sample.ts',language:'typescript',organizationId:'ORG-TEST',organizationName:'Test'},f.humanSign,f.rootSign);
  assert.equal(scan.engineUsed,false);assert.equal(scan.organizationId,'ORG-TEST');assert.match(scan.sourceHash,/^[a-f0-9]{64}$/);
  assert.ok(scan.reportMarkdown.includes('[contenido sensible redactado]'));
  assert.ok(!scan.reportMarkdown.includes('private-value-should-not-persist'));
  const view=await f.service.view();assert.equal(view.scans.length,1);assert.equal(view.scans[0]?.id,scan.id);
  const row=await f.store.read('eden-developer-scans');assert.ok(row);
  const serialized=JSON.stringify(row?.state);assert.ok(!serialized.includes('private-value-should-not-persist'));assert.ok(!serialized.includes(code));
  await f.base.transact('eden-developer-scans',current=>({state:{...(current!.state as object),signature:'tampered'},result:undefined}));
  await assert.rejects(f.service.view());
 }finally{await f.cleanup();}
});
