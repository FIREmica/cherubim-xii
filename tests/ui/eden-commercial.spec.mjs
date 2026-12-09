
import {test,expect} from '@playwright/test';
const passphrase='eden-synthetic-test-passphrase-only';
test('native commercial EDEN is read-only except a transient draft',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await page.getByLabel('Frase de acceso').fill(passphrase);
 await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
 await expect(page.locator('[data-module="eden-commercial"]')).toBeVisible();
 await page.locator('[data-module="eden-commercial"]').click();
 await expect(page.getByRole('heading',{name:'CHERUBIM XII \u2014 ED\u00c9N',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'CHERUBIM Developer',exact:true})).toBeVisible();
 const before=await (await page.request.get('/api/state')).json();
 await page.getByLabel('Nombre',{exact:true}).fill('Test org');
 await page.getByLabel('Objetivo',{exact:true}).fill('Test objective');
 await page.getByRole('button',{name:'Preparar borrador'}).click();
 await expect(page.locator('pre')).toContainText('"executionAuthorized": false');
 const after=await (await page.request.get('/api/state')).json();
 expect(after.missions).toEqual(before.missions);
 expect(after.budget).toEqual(before.budget);
 await page.reload();await expect(page.locator('[data-module="eden-commercial"]')).toBeVisible();
 await page.locator('[data-module="eden-commercial"]').click();
 await expect(page.getByText('Test org',{exact:false})).toHaveCount(0);
 expect(errors).toEqual([]);
});
