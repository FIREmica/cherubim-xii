import {test, expect} from '@playwright/test';
import {existsSync, unlinkSync} from 'node:fs';
import {join} from 'node:path';

test('CHX-007: ventana, autorización explícita, trabajador y parada desde consola',async({page})=>{
  await page.goto('/');
  await page.getByLabel('Frase de acceso').fill('manifestacion-synthetic-demo-passphrase');
  await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
  await page.locator('[data-module="operation"]').click();
  const initial=(await(await page.request.get('/api/state')).json()).operation.queue;
  if(!initial||initial.paused||initial.emergency||initial.policy.payload.endsAt<=Date.now()||initial.policy.payload.maxJobs<12){
    await page.getByRole('button',{name:/Abrir ventana supervisada/}).click();
    await expect(page.getByRole('button',{name:/Abrir ventana supervisada/})).toBeEnabled({timeout:30000});
  }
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

test('CHX-008: objetivo natural genera plan revisable, autorización humana y worker local',async({page})=>{
  test.slow();
  const missionId=`CHX008-UI-${Date.now()}`;
  const missionReports=[
    join('var','console','reports',`${missionId}.md`),
    join('var','console','reports',`${missionId}-KNOW.md`),
    join('var','console','reports',`${missionId}-ENG.md`),
  ];
  try{
    await page.goto('/');
    await page.getByLabel('Frase de acceso').fill('manifestacion-synthetic-demo-passphrase');
    await page.getByRole('button',{name:/^(Abrir consola|Crear autoridad local)$/}).click();
    await page.locator('[data-module="operation"]').click();
    await page.getByRole('button',{name:/Abrir ventana supervisada/}).click();
    await expect(page.getByRole('button',{name:/Abrir ventana supervisada/})).toBeEnabled();
    await expect(page.locator('input[name="collectiveId"]')).toBeVisible();
    await expect(page.getByText(/Fin de ventana:/)).toBeVisible();

    await page.locator('input[name="collectiveId"]').fill(`${missionId}-REVIEW`);
    await page.locator('textarea[name="objective"]').fill('Deploy and run arbitrary commands on remote services');
    await expect(page.locator('input[name="collectiveId"]')).toHaveValue(`${missionId}-REVIEW`);
    await expect(page.locator('textarea[name="objective"]')).toHaveValue('Deploy and run arbitrary commands on remote services');
    await page.getByRole('button',{name:'Interpretar y proponer misión'}).click();
    await expect(page.getByRole('heading',{name:`${missionId}-REVIEW`})).toBeVisible();
    await expect(page.getByText('Revisión humana requerida · no ejecutable')).toBeVisible();
    await expect(page.getByRole('button',{name:'Autorizar trabajo'})).toHaveCount(0);

    await page.locator('input[name="collectiveId"]').fill(missionId);
    await page.locator('textarea[name="objective"]').fill('Diagnosticar recursos del equipo y el estado del repositorio');
    await page.getByRole('button',{name:'Interpretar y proponer misión'}).click();
    await expect(page.getByText('Plan determinista · sujeto a autorización humana')).toBeVisible();
    await page.getByRole('button',{name:'Autorizar trabajo'}).click();
    await expect(page.getByText('En cola',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Iniciar trabajador independiente'}).click();
    await expect(async()=>{
      await page.getByRole('button',{name:'Actualizar',exact:true}).click();
      await expect(page.getByText('Completada',{exact:true})).toBeVisible({timeout:800});
    }).toPass({timeout:60000});
    const state=await(await page.request.get('/api/state')).json();
    const job=state.operation.queue.jobs[missionId];
    expect(job.result.collective.tasks).toHaveLength(3);
    expect(job.result.collective.model.status).toBe('not-connected');
    expect(job.result.collective.model.provider).toBe(null);
    expect(job.result.collective.model.tokens).toBe(0);
    expect(state.budget.inferenceEnabled).toBe(false);
    expect(state.budget.modelTokens).toBe(1077);
    expect(state.budget.unknownTokens).toBe(null);
    expect(existsSync(missionReports[0])).toBe(true);

    expect(await page.getByText(/Evidencia histórica verificada · proveedor detenido|Verified historical evidence · provider stopped/).count()).toBeGreaterThan(0);
    await page.setViewportSize({width:390,height:844});
    await page.getByRole('button',{name:'EN',exact:true}).click();
    await expect(page.getByRole('button',{name:'Interpret and propose mission'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await page.getByRole('button',{name:'Emergency stop'}).click();
    await expect.poll(async()=>{
      const stopped=await(await page.request.get('/api/state')).json();
      return stopped.operation.processes.every(process=>!process.alive);
    }).toBe(true);
  }finally{
    for(const report of missionReports)if(existsSync(report))unlinkSync(report);
    for(const id of [missionId,`${missionId}-KNOW`,`${missionId}-ENG`]){
      const proposal=join('var','console','proposals',`${id}-worker-error-visibility.patch`);
      if(existsSync(proposal))unlinkSync(proposal);
    }
  }
});
