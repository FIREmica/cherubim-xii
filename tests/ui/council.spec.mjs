import {startConsole} from '../../dist/src/console/server.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {test,expect} from '@playwright/test';

test('CONSEJO XII: observaciones controladas, abstención, veto, móvil EN y observador',async({page})=>{
 const directory=mkdtempSync(join(resolve('var'),'council-ui-')),app=await startConsole({directory,port:0});
 try{
 await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill('manifestacion-synthetic-demo-passphrase');await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
 await page.locator('[data-module="council"]').click();await page.getByTestId('council-open').click();
 await expect(page.getByRole('heading',{name:'Doce propósitos persistidos · versión 1'})).toBeVisible();
 const cycle=async(id,scenario)=>{await page.locator('input[name="councilId"]').fill(id);await page.locator('select[name="councilScenario"]').selectOption(scenario);await page.getByRole('button',{name:'Observar y evaluar',exact:true}).click();await expect(page.locator(`[data-cycle="${id}"]`)).toBeVisible();};
 await cycle('ALBEDRIO-UI-WEAK','insufficient');
 const weak=page.locator('[data-cycle="ALBEDRIO-UI-WEAK"]');await expect(weak.getByText('Ciclo válido sin propuestas. Se conservan las abstenciones.')).toBeVisible();
 await weak.getByRole('button',{name:'Declarar conflicto del supervisor',exact:true}).click();await expect(weak.getByText('Conflicto declarado por el supervisor: autorización bloqueada')).toBeVisible();await expect(weak.getByRole('button',{name:'Declarar conflicto del supervisor',exact:true})).toHaveCount(0);
 await cycle('ALBEDRIO-UI-VETO','veto');const veto=page.locator('[data-cycle="ALBEDRIO-UI-VETO"]');await expect(veto.getByText(/Veto constitucional · regla 11/)).toBeVisible();await expect(veto.getByRole('button',{name:'Autorizar iniciativa'})).toHaveCount(0);
 const state=await(await page.request.get(app.origin+'/api/state')).json();expect(state.council.cycles.every(c=>c.cycle.decisions.length===12)).toBe(true);expect(state.budget.inferenceEnabled).toBe(false);
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'EN',exact:true}).click();await expect(page.getByRole('heading',{name:'Twelve persisted purposes · version 1'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByLabel('Passphrase').fill('manifestacion-synthetic-demo-passphrase');await page.getByLabel('Open in observer mode').check();await page.getByRole('button',{name:'Open console',exact:true}).click();await page.locator('[data-module="council"]').click();await expect(page.getByTestId('council-open')).toBeDisabled();await expect(page.getByRole('button',{name:'Observe and evaluate',exact:true})).toBeDisabled();
 }finally{await app.close();rmSync(directory,{recursive:true,force:true});}
});
