import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const passphrase='manifestacion-synthetic-demo-passphrase';
test.describe.configure({mode:'serial'});
async function login(page,observer=false){await page.goto('/');await page.getByLabel('Frase de acceso').fill(passphrase);if(observer)await page.getByLabel('Abrir en modo observador').check();await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();await expect(page.locator('[data-module="dashboard"]')).toBeVisible();}
test('PRIMUM COLLOQUIUM: conversación simulada, cancelación y concesión real sin contacto',async({page})=>{
 await login(page);
 await page.locator('[data-module="colloquium"]').click();
 await page.getByLabel('Pregunta al supervisor local').fill('¿Quién eres, cuáles son las funciones de tus doce agentes, qué capacidades tienes actualmente y qué necesitas desarrollar para mejorar?');
 await page.getByRole('button',{name:'Consultar CHERUBIM XII'}).click();
 await expect(page.getByText(/Identidad conceptual:/)).toBeVisible();
 await expect(page.getByText(/512 \/ 3000/)).toBeVisible();
 await page.getByRole('button',{name:'Cancelar conversación'}).click();
 await expect(page.getByText('Conversación cancelada por el supervisor humano.',{exact:true}).first()).toBeVisible();
 await page.getByRole('button',{name:'Preparar concesión piloto real'}).click();
 await expect(page.locator('#message')).toContainText('confirmada');
 const state=await(await page.request.get('/api/state')).json();
 expect(state.colloquium.realProviderContact).toBe(false);
 expect(state.colloquium.budget.realInferenceEnabled).toBe(false);
 await expect(page.getByRole('button',{name:'Firmar autorizacion COLLOQUIUM-0002'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Ejecutar COLLOQUIUM-0002'})).toBeDisabled();
 expect(state.colloquium.coordinated.status).toBe('not-authorized');
 expect(state.colloquium.coordinated.knownTokens).toBe(0);
 expect(state.colloquium.comparison.status).toBe('not-authorized');
 expect(state.colloquium.comparison.knownTokens).toBe(0);
 expect(state.colloquium.structured.status).toBe('not-authorized');
 expect(state.colloquium.structured.knownTokens).toBe(0);
 await expect(page.getByRole('button',{name:'Firmar autorizacion COLLOQUIUM-0004'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Ejecutar COLLOQUIUM-0004'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Firmar autorizacion COLLOQUIUM-0003'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Ejecutar COLLOQUIUM-0003'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Ejecutar una inferencia local'})).toBeDisabled();
 await page.getByLabel('Pregunta del piloto real').fill('Describe las funciones de los doce agentes y los limites actuales.');
 await page.getByRole('button',{name:'Firmar autorizacion para esta pregunta'}).click();
 await expect(page.locator('#message')).toContainText('confirmada');
 const pilot=(await(await page.request.get('/api/state')).json()).colloquium.pilot;
 expect(pilot.status).toBe('authorized');
 expect(pilot.attempted).toBe(false);
 expect(pilot.knownTokens).toBe(0);
 expect(pilot.heldTokens).toBe(0);
 expect(pilot.runtimeConfigured).toBe(false);
 await expect(page.getByRole('button',{name:'Ejecutar una inferencia local'})).toBeDisabled();
 await page.getByRole('button',{name:'Cancelar piloto real'}).click();
 await expect.poll(async()=>(await(await page.request.get('/api/state')).json()).colloquium.pilot.status).toBe('cancelled');
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('MANIFESTACION-0001: creación, rechazo, autorización, ejecución y revisión desde interfaz',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await login(page);
 await expect(page.getByText('Sin actividad registrada. Nada se ejecuta en segundo plano.')).toBeVisible();
 await page.locator('[data-module="missions"]').click();await page.getByLabel('Identificador',{exact:true}).fill('MANIFESTACION-0001');await page.getByRole('button',{name:'Crear misión',exact:true}).click();await expect(page.getByText('Creada',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Probar sin autorización'}).click();await expect(page.locator('#message')).toContainText('rechazada');
 await page.getByRole('button',{name:'Autorizar misión'}).click();await expect(page.getByText('Autorizada',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Ejecutar misión'}).click();await expect(page.getByText('Completada',{exact:true})).toBeVisible();await expect(page.getByText('12 resultados registrados',{exact:true})).toBeVisible();
 await page.getByText('Resultado verificable',{exact:true}).click();await expect(page.locator('pre')).toContainText('resultDigest');
 await page.locator('[data-module="audit"]').click();await expect(page.getByText(/decision.denied/)).toBeVisible();await expect(page.getByText(/task.completed/)).toHaveCount(12);
 await page.locator('[data-module="memory"]').click();await page.getByLabel('Identificador',{exact:true}).fill('ui-shared-knowledge');await page.getByRole('combobox',{name:'Ámbito',exact:true}).selectOption('collective');await page.getByLabel('Compartir explícitamente con las doce identidades').check();await page.getByRole('button',{name:'Proponer conocimiento'}).click();await expect(page.getByText(/En cuarentena/)).toBeVisible();await page.getByRole('button',{name:'Validar y admitir'}).click();await expect(page.getByText(/Validada · verified/)).toBeVisible();
 await page.locator('[data-module="evolution"]').click();await page.getByRole('button',{name:'Registrar revisión'}).first().click();await expect(page.getByRole('button',{name:'Revisión registrada'})).toBeVisible();
 await page.locator('[data-module="approvals"]').click();await expect(page.getByRole('heading',{name:'CHX-006 · Incorporación autorizada'})).toBeVisible();await expect(page.locator('pre').filter({hasText:'incorporated'})).toContainText('true');
 await page.locator('[data-module="budget"]').click();await expect(page.getByText('Sin modelos conectados a la consola')).toBeVisible();
 await page.locator('[data-module="dashboard"]').click();await page.screenshot({path:'output/playwright/manifestacion-desktop.png',fullPage:true});
 const r=await page.request.get('/api/evidence');expect(r.ok()).toBeTruthy();const proof=await r.json();mkdirSync('output/playwright',{recursive:true});writeFileSync('output/playwright/MANIFESTACION-0001.json',JSON.stringify(proof)+'\n');writeFileSync('output/playwright/MANIFESTACION_ROOT.public.pem',proof.payload.rootPublic);
 expect(errors).toEqual([]);
});
test('móvil inglés, observador sin escritura y sin desbordamiento horizontal',async({page})=>{
 await page.setViewportSize({width:390,height:844});await login(page,true);await page.getByRole('button',{name:'EN',exact:true}).click();await expect(page.getByRole('heading',{name:'Clarity precedes action.'})).toBeVisible();
 await page.locator('[data-module="missions"]').click();await expect(page.getByRole('button',{name:'Create mission',exact:true})).toBeDisabled();
 await page.locator('[data-module="agents"]').click();await expect(page.locator('.agent')).toHaveCount(12);await page.screenshot({path:'output/playwright/manifestacion-mobile.png',fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 const denied=await page.evaluate(async()=>{const s=await(await fetch('/api/state')).json();return(await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':s.csrf},body:JSON.stringify({kind:'suspend'})})).status;});expect(denied).toBe(403);
 await page.getByRole('button',{name:'Sign out'}).click();await expect(page.getByLabel('Passphrase',{exact:true})).toBeVisible();
});
test('suspensión y recuperación explícita desde diagnóstico',async({page})=>{
 await login(page);await page.locator('[data-module="diagnostics"]').click();await page.getByRole('button',{name:'Suspender consola'}).click();await expect(page.getByText('Suspensión humana activa',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Verificar y recuperar'}).click();await expect(page.getByText('Suspensión humana activa',{exact:true})).toHaveCount(0);
});

test('constelación holográfica usa los doce agentes del estado y permite abrir su ficha',async({page})=>{
 await login(page);
 const dashboardStage=page.locator('.constellation-stage');await expect(dashboardStage).toBeVisible();
 expect(await dashboardStage.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
 const css=await page.request.get('/holographic.css');expect(css.status()).toBe(200);expect(css.headers()['content-type']).toContain('text/css');
 const state=await(await page.request.get('/api/state')).json();
 expect(state.agents).toHaveLength(12);
 const nodes=page.locator('.constellation-node');await expect(nodes).toHaveCount(12);
 for(let i=0;i<state.agents.length;i++){
  await expect(nodes.nth(i)).toHaveAttribute('data-agent-id',state.agents[i].id);
 }
 await nodes.nth(0).click();
 await expect(page.locator('[data-agent-id="'+state.agents[0].id+'"].agent')).toBeVisible();
 await expect(page.locator('.constellation-node')).toHaveCount(12);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await expect(page.locator('.constellation-stage')).toBeVisible();
});
