import {startConsole} from '../../dist/src/console/server.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {test,expect} from '@playwright/test';
test('MANDATUM: signed catalog, EDEN preview, revocation, observer and bilingual UI',async({page})=>{
 const directory=mkdtempSync(join(resolve('var'),'mandatum-ui-')),app=await startConsole({directory,port:0});
 try{
 await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill('manifestacion-synthetic-demo-passphrase');await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
 await page.locator('[data-module="mandatum"]').click();await expect(page.locator('[data-mandate]')).toHaveCount(12);
 await page.getByTestId('mandatum-assign').click();await expect(page.getByTestId('eden-preview')).toBeVisible();
 await page.getByTestId('eden-preview').click();await expect(page.getByText('Vista previa registrada',{exact:true})).toBeVisible();
 const a=page.locator('[data-mandate="CHX-10"]');await a.getByRole('button',{name:'Suspender mandato',exact:true}).click();await expect(a.getByText('Estado: Suspendido · v2')).toBeVisible();await expect(page.getByText(/Vista previa hist/)).toBeVisible();
 await a.getByRole('button',{name:'Revocar mandato',exact:true}).click();await expect(a.getByText('Estado: Revocado · v3')).toBeVisible();
 const state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.mandatum.proof.payload.eden.executionAuthorized).toBe(false);expect(state.mandatum.previewCurrent).toBe(false);expect(state.operation.queue).toBeNull();
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'EN',exact:true}).click();await expect(page.getByText('Historical or expired preview')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByLabel('Passphrase').fill('manifestacion-synthetic-demo-passphrase');await page.getByLabel('Open in observer mode').check();await page.getByRole('button',{name:'Open console',exact:true}).click();await page.locator('[data-module="mandatum"]').click();await expect(page.locator('[data-mandate="CHX-01"]').getByRole('button',{name:'Suspend mandate'})).toBeDisabled();
 const observer=await(await page.request.get(app.origin+'/api/state')).json();const response=await page.request.post(app.origin+'/api/action',{data:{kind:'mandatum-control',id:'CHX-01',version:1,decision:'revoke'},headers:{'X-CSRF-Token':observer.csrf,'Origin':app.origin}});expect(response.status()).toBe(403);
 }finally{await app.close();rmSync(directory,{recursive:true,force:true});}
});
