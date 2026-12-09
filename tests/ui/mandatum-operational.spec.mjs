import {test,expect} from '@playwright/test';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {startConsole} from '../../dist/src/console/server.js';

test('EDEN isolated UI: specific grant, existing worker, private inspection, publication and quarantined learning',async({page})=>{
 const directory=mkdtempSync(join(resolve('var'),'eden-operational-ui-')),app=await startConsole({directory,port:0}),phrase='isolated-eden-browser-passphrase';
 try{
 await app.service.setup(phrase);await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill(phrase);await page.getByRole('button',{name:'Abrir consola',exact:true}).click();await page.locator('[data-module="mandatum"]').click();await page.getByTestId('mandatum-assign').click();await page.getByTestId('eden-preview').click();
 await expect(page.getByTestId('eden-freeze')).toBeDisabled();await page.getByRole('checkbox',{name:/Confirmo el criterio literal/}).check();await page.getByTestId('eden-freeze').click();await expect(page.getByTestId('eden-authorize')).toBeVisible();
 let state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.mandatum.operational).toBeNull();expect(state.operation.queue.jobs['OPERACION-EDEN-0001'].status).toBe('proposed');
 await page.getByTestId('eden-authorize').click();await page.getByTestId('eden-run').click();
 await expect.poll(async()=>{const s=await(await page.request.get(app.origin+'/api/state')).json();return s.mandatum.operational?.status;},{timeout:10000}).toBe('submitted');
 await page.getByRole('button',{name:'Actualizar',exact:true}).click();await expect(page.getByTestId('eden-publish')).toBeDisabled();state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.mandatum.operational.result).toBeNull();
 await page.getByTestId('eden-inspect').click();await expect(page.getByTestId('eden-publish')).toBeEnabled();await page.getByTestId('eden-publish').click();state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.mandatum.operational.status).toBe('published');expect(state.operation.queue.jobs['OPERACION-EDEN-0001'].status).toBe('completed');expect(state.mandatum.operational.result.report.diagnostic.metrics.tokens).toBe(0);
 await page.getByRole('button',{name:'Proponer aprendizaje EDEN en cuarentena',exact:true}).click();state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.memory.find(r=>r.id==='EDEN-0001-LEARNING').status).toBe('quarantine');
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'EN',exact:true}).click();await expect(page.getByRole('button',{name:'Reconcile queue confirmation'})).toBeVisible();
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByLabel('Passphrase').fill(phrase);await page.getByLabel('Open in observer mode').check();await page.getByRole('button',{name:'Open console',exact:true}).click();await page.locator('[data-module="mandatum"]').click();await expect(page.getByRole('button',{name:'Reconcile queue confirmation'})).toBeDisabled();
 }finally{await app.close();rmSync(directory,{recursive:true,force:true});}
});
