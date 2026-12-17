interface ResourceResponse {
  status: 'available' | 'unknown';
  reason?: string;
  snapshot?: {
    resources: readonly {
      cpuUserMicros: number | null;
      cpuSystemMicros: number | null;
      rssBytes: number | null;
      observedAt: number;
    }[];
    sources: readonly { integrity: string }[];
  };
}

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Falta el elemento ${id}`);
  return element as T;
};
const loginForm = byId<HTMLFormElement>('login-form');
const passphrase = byId<HTMLInputElement>('passphrase');
const sampleButton = byId<HTMLButtonElement>('sample');
const logoutButton = byId<HTMLButtonElement>('logout');
const message = byId<HTMLParagraphElement>('message');
const metrics = byId<HTMLDListElement>('metrics');
let csrf = '';

function showMessage(text: string, failed = false): void {
  message.textContent = text;
  message.className = failed ? 'error' : 'success';
}

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: JSON.stringify(body)
  });
  const result = await response.json() as Record<string, unknown>;
  if (!response.ok) throw new Error(String(result['error'] ?? response.status));
  return result;
}

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  void (async () => {
    const submit = loginForm.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      const auth = await post('/api/login', { passphrase: passphrase.value, readOnly: true });
      csrf = String(auth['csrf'] ?? '');
      passphrase.value = '';
      loginForm.hidden = true;
      sampleButton.disabled = false;
      logoutButton.hidden = false;
      showMessage('Sesión de observador iniciada. La muestra se toma solo al pulsar el botón.');
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Autenticación denegada', true);
    } finally {
      if (submit && !loginForm.hidden) submit.disabled = false;
    }
  })();
});

sampleButton.addEventListener('click', () => {
  void (async () => {
    sampleButton.disabled = true;
    try {
      const response = await fetch('/api/observability/resources', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json() as ResourceResponse;
      if (!response.ok || result.status !== 'available' || !result.snapshot) throw new Error(result.reason ?? 'Muestra no disponible');
      const sample = result.snapshot.resources[0];
      const source = result.snapshot.sources[0];
      if (!sample || !source) throw new Error('Muestra incompleta');
      byId('cpu-user').textContent = sample.cpuUserMicros === null ? 'Desconocido' : `${sample.cpuUserMicros.toLocaleString('es-UY')} µs`;
      byId('cpu-system').textContent = sample.cpuSystemMicros === null ? 'Desconocido' : `${sample.cpuSystemMicros.toLocaleString('es-UY')} µs`;
      byId('rss').textContent = sample.rssBytes === null ? 'Desconocido' : `${sample.rssBytes.toLocaleString('es-UY')} bytes`;
      byId('observed-at').textContent = new Date(sample.observedAt).toLocaleString('es-UY');
      byId('integrity').textContent = source.integrity === 'unverified' ? 'No verificada' : source.integrity;
      metrics.hidden = false;
      showMessage('Muestra puntual completada. No representa una misión ni valida integridad criptográfica.');
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Muestra no disponible', true);
    } finally {
      sampleButton.disabled = false;
    }
  })();
});

logoutButton.addEventListener('click', () => {
  void (async () => {
    logoutButton.disabled = true;
    try {
      await post('/api/logout', {});
      csrf = '';
      metrics.hidden = true;
      logoutButton.hidden = true;
      sampleButton.disabled = true;
      loginForm.hidden = false;
      showMessage('Sesión cerrada.');
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'No se pudo cerrar la sesión', true);
    } finally {
      logoutButton.disabled = false;
    }
  })();
});
