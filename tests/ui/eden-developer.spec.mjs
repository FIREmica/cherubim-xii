import { test, expect } from '@playwright/test';
const passphrase='manifestacion-synthetic-demo-passphrase';
async function login(page,observer=false){
 await page.goto('/');await page.getByLabel('Frase de acceso').fill(passphrase);
 if(observer)await page.getByLabel('Abrir en modo observador').check();
 await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
 await expect(page.locator('[data-module="dashboard"]')).toBeVisible();
}
test('Developer scans a local text file, redacts secrets and exposes history to read-only observers',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await login(page);
 await page.locator('[data-module="developer"]').click();
 await expect(page.getByRole('heading',{name:'CHERUBIM Developer'}).first()).toBeVisible();
 await page.locator('input[type="file"]').setInputFiles({name:'demo.ts',mimeType:'text/plain',buffer:Buffer.from('const password = "never-store-this-secret-value";\nconsole.log("TODO");')});
 await page.getByRole('combobox',{name:'Lenguaje'}).selectOption('typescript');
 await page.getByRole('button',{name:'Verificar archivo'}).click();
 await expect(page.getByRole('heading',{name:'demo.ts',exact:true})).toBeVisible();
 await expect(page.getByText('Verificación guardada y firmada.')).toBeVisible();
 await page.getByText('Hallazgos y necesidades').click();
 await expect(page.getByText('[contenido sensible redactado]').first()).toBeVisible();
 const state=await(await page.request.get('/api/state')).json();
 expect(state.developerScans.scans).toHaveLength(1);
 expect(JSON.stringify(state.developerScans)).not.toContain('never-store-this-secret-value');
 expect(errors).toEqual([]);
 await page.getByRole('button',{name:'Cerrar sesión'}).click();await login(page,true);
 await page.locator('[data-module="developer"]').click();
 await expect(page.getByRole('heading',{name:'demo.ts',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Verificar archivo'})).toBeDisabled();
 expect(errors).toEqual([]);
});
