import {test,expect} from '@playwright/test';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {startConsole} from '../../dist/src/console/server.js';
import {LivePilot,makeAutocorrectionPlan,pilotGrant,AUTOCORRECTION_DOC,PILOT_ENDPOINT,COMPARISON_MODEL} from '../../dist/src/colloquium/pilot.js';
test('0006: aprendizaje firmado pendiente bloquea autorización en módulo 12 y observador',async({page})=>{
 mkdirSync('var',{recursive:true});const dir=mkdtempSync(join(resolve('var'),'learning-ui-')),app=await startConsole({directory:dir,port:0}),phrase='learning-browser-test-passphrase';
 try{
  await app.service.setup(phrase);const keys=app.service.unlock(phrase);
  const pilot=new LivePilot(app.service.store,keys.human.publicKey,{endpoint:PILOT_ENDPOINT,async count(){return 500;},async chat(){return{model:COMPARISON_MODEL,inputTokens:500,outputTokens:100,finishReason:'stop',text:JSON.stringify({identity:'Infraestructura local supervisada con contratos canónicos.',capabilities:'Consola local y persistencia verificable bajo supervisión.',limits:'La inferencia histórica requiere autorización humana específica.',nextStep:'corta',evidenceIds:['S1','S2','S3']})};}},AUTOCORRECTION_DOC);
  const plan=makeAutocorrectionPlan('¿Quién eres y qué capacidades, límites y mejoras supervisadas tiene el proyecto?');await pilot.authorize(plan,keys.human.signed(pilotGrant(plan,'MOCK-BROWSER-LEARNING')));await pilot.run();
  await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill(phrase);await page.getByRole('button',{name:'Abrir consola',exact:true}).click();await page.locator('[data-module="colloquium"]').click();const panel=page.getByTestId('learning-panel'),ac=page.getByTestId('autocorrection-panel');
  await expect(panel).toContainText('Bloqueado');await expect(panel.getByRole('button',{name:'Firmar autorización COLLOQUIUM-0006'})).toBeDisabled();
  await ac.getByRole('button',{name:'SANADOR: proponer corrección'}).click();await ac.getByRole('button',{name:'Aprobar solo evaluación futura'}).click();await expect(panel).toContainText('Bloqueado');await ac.getByRole('button',{name:'EVOLUCIÓN: registrar en cuarentena'}).click();
  await expect(ac).toContainText('COLLOQUIUM-0005-LEARNING');const state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.colloquium.learningPilot.status).toBe('not-authorized');expect(state.memory.find(r=>r.id==='COLLOQUIUM-0005-LEARNING').status).toBe('quarantine');
  // A simulated baseline cannot authorize the actual local provider.
  expect(state.colloquium.learningReady).toBe(false);await expect(panel.getByRole('button',{name:'Ejecutar COLLOQUIUM-0006'})).toBeDisabled();
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.getByRole('button',{name:'EN',exact:true}).click();await expect(panel).toContainText('Experimental learning');
  await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByLabel('Passphrase').fill(phrase);await page.getByLabel('Open in observer mode').check();await page.getByRole('button',{name:'Open console',exact:true}).click();await page.locator('[data-module="colloquium"]').click();await expect(panel.getByRole('button',{name:'Sign COLLOQUIUM-0006 grant'})).toBeDisabled();
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});
