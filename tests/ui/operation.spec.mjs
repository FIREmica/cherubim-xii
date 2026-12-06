import {test, expect} from '@playwright/test';

test('CHX-007: ventana, autorización explícita, trabajador y parada desde consola',async({page})=>{
  await page.goto('/');
  await page.getByLabel('Frase de acceso').fill('manifestacion-synthetic-demo-passphrase');
  await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
  await page.locator('[data-module="operation"]').click();
  await expect(page.getByText('No se ha abierto una ventana operativa.')).toBeVisible();
  await page.getByRole('button',{name:/Abrir ventana supervisada/}).click();
  await expect(page.getByText(/Fin de ventana:/)).toBeVisible();
  await page.getByRole('button',{name:'Proponer en cola'}).click();
  await expect(page.getByText('Propuesta',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Autorizar trabajo'}).click();
  await expect(page.getByText('En cola',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Iniciar trabajador independiente'}).click();
  await expect(async()=>{
    await page.getByRole('button',{name:'Actualizar',exact:true}).click();
    await expect(page.getByText('Completada',{exact:true})).toBeVisible({timeout:650});
  }).toPass({timeout:10000});
  await page.getByRole('button',{name:'Parada de emergencia'}).click();
  await expect(page.locator('#message')).toContainText('confirmada');
  const r=await page.request.get('/api/state');
  expect(r.ok()).toBeTruthy();
  const state=await r.json();
  expect(state.operation.queue.emergency).toBe(true);
  expect(state.operation.processes.length).toBe(1);
  expect(state.operation.processes.every(p=>!p.alive)).toBe(true);
});
