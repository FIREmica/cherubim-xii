import {test,expect} from '@playwright/test';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {startConsole} from '../../dist/src/console/server.js';
import {LivePilot,makeAutocorrectionPlan,pilotGrant,AUTOCORRECTION_DOC,PILOT_ENDPOINT,COMPARISON_MODEL} from '../../dist/src/colloquium/pilot.js';
test('COLLOQUIUM-0005: diagnóstico simulado, cuarentena segura, propuesta, memoria y observador en móvil',async({page})=>{
 mkdirSync('var',{recursive:true});const dir=mkdtempSync(join(resolve('var'),'auto-ui-')),app=await startConsole({directory:dir,port:0}),phrase='autocorrection-browser-test-passphrase';
 try{
  await app.service.setup(phrase);const keys=app.service.unlock(phrase),pilot=new LivePilot(app.service.store,keys.human.publicKey,{endpoint:PILOT_ENDPOINT,async count(){return 500;},async chat(){return{model:COMPARISON_MODEL,inputTokens:500,outputTokens:100,finishReason:'stop',text:'<script>window.__quarantineExecuted=true</script>'};}},AUTOCORRECTION_DOC),plan=makeAutocorrectionPlan('Describe las capacidades y límites documentados del sistema.');await pilot.authorize(plan,keys.human.signed(pilotGrant(plan,'BROWSER-MOCK-ONLY')));await pilot.run();
  await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill(phrase);await page.getByRole('button',{name:'Abrir consola',exact:true}).click();await page.locator('[data-module="colloquium"]').click();const panel=page.getByTestId('autocorrection-panel');await expect(panel).toContainText('invalid-json');await expect(panel.getByRole('button',{name:'Ejecutar COLLOQUIUM-0005',exact:true})).toBeDisabled();
  await panel.getByRole('button',{name:'Inspeccionar cuarentena',exact:true}).click();await expect(panel).toContainText('<script>window.__quarantineExecuted=true</script>');expect(await page.evaluate(()=>window.__quarantineExecuted)).toBeUndefined();
  await panel.getByRole('button',{name:'SANADOR: proponer corrección',exact:true}).click();await panel.getByRole('button',{name:'Aprobar solo evaluación futura',exact:true}).click();await panel.getByRole('button',{name:'EVOLUCIÓN: registrar en cuarentena',exact:true}).click();await expect(panel).toContainText('COLLOQUIUM-0005-LEARNING');
  const state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.memory.find(r=>r.id==='COLLOQUIUM-0005-LEARNING').status).toBe('quarantine');expect(state.colloquium.autocorrection.diagnosis.mode).toBe('simulated');expect(JSON.stringify(state)).not.toContain('<script>');
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.getByRole('button',{name:'EN',exact:true}).click();await expect(panel).toContainText('Supervised correction');
  await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByLabel('Passphrase').fill(phrase);await page.getByLabel('Open in observer mode').check();await page.getByRole('button',{name:'Open console',exact:true}).click();await page.locator('[data-module="colloquium"]').click();await expect(panel.getByRole('button',{name:'Inspect quarantine',exact:true})).toBeDisabled();await expect(panel).not.toContainText('<script>');
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});
