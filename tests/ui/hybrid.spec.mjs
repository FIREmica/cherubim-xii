import {test,expect} from '@playwright/test';
import {mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {startConsole} from '../../dist/src/console/server.js';
test('0007 muestra referencia y procedencia sin permitir inferencia no configurada',async({page})=>{
 const dir=mkdtempSync(join(resolve('var'),'hybrid-ui-')),app=await startConsole({directory:dir,port:0}),phrase='hybrid-isolated-browser-passphrase';
 try{
 await app.service.setup(phrase);await page.goto(app.origin);await page.getByLabel('Frase de acceso').fill(phrase);await page.getByRole('button',{name:'Abrir consola',exact:true}).click();
 await page.locator('[data-module="colloquium"]').click();
 const h=page.getByTestId('hybrid-panel');await expect(h).toContainText('deterministic');await expect(h).toContainText('referenceHash');
 await expect(h.getByRole('button',{name:'Firmar autorización COLLOQUIUM-0007'})).toBeDisabled();
 await expect(h.getByRole('button',{name:'Ejecutar COLLOQUIUM-0007'})).toBeDisabled();
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});
