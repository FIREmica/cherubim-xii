import { test, expect } from '@playwright/test';

test('CHX-012 standalone resource page samples only after an observer requests it', async ({ page }) => {
  const passphrase = 'manifestacion-synthetic-demo-passphrase';
  const pageErrors = [];
  const stateRequests = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/state') stateRequests.push(request.url());
  });
  const status = await page.request.get('/api/status');
  expect(status.ok()).toBeTruthy();
  const configured = Boolean((await status.json()).configured);
  if (!configured) {
    const setup = await page.request.post('/api/setup', {
      headers: { Origin: 'http://127.0.0.1:3187' },
      data: { passphrase }
    });
    expect(setup.status()).toBe(201);
  }
  const mainPage = await page.request.get('/');
  expect(await mainPage.text()).toContain('href="/observability"');

  await page.goto('/observability');
  await expect(page.getByRole('heading', { name: 'Recursos del proceso local' })).toBeVisible();
  await page.getByLabel('Frase de acceso').fill(passphrase);
  await page.getByRole('button', { name: 'Entrar como observador' }).click();
  await expect(page.getByRole('button', { name: 'Tomar una muestra' })).toBeEnabled();
  expect(stateRequests).toHaveLength(0);

  await page.getByRole('button', { name: 'Tomar una muestra' }).click();
  await expect(page.getByText('Integridad de origen')).toBeVisible();
  await expect(page.locator('#integrity')).toHaveText('No verificada');
  expect(stateRequests).toHaveLength(0);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByLabel('Frase de acceso')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(pageErrors).toEqual([]);
});
