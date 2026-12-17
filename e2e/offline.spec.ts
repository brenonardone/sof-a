import { expect, test } from '@playwright/test';
import { seed } from './helpers';

// Aqui o service worker precisa rodar (nos outros testes ele fica bloqueado).
test.use({ serviceWorkers: 'allow' });

test('funciona offline depois do primeiro acesso', async ({ page, context }) => {
  await seed(page);
  await page.goto('./');
  await expect(page.locator('h1')).toBeVisible();
  // Espera o service worker assumir a página e terminar o pré-cache.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  await expect(page.locator('#pwa-status')).toHaveText('Pronto para usar offline.', { timeout: 20000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1')).toBeVisible();

  for (const [route, check] of [
    ['#/aberturas/italiana/aprender', '.board-surface'],
    ['#/taticas/fork/iniciante', '.board-surface'],
    ['#/taticas/diaria', '.board-surface'],
    ['#/mestres/tal', 'h1'],
    ['#/trilhas', 'h1'],
    ['#/progresso', 'h1'],
  ] as const) {
    await page.goto(`./${route}`);
    await expect(page.locator(check).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Algo deu errado')).toHaveCount(0);
  }
  await context.setOffline(false);
});

test('manifest tem o necessário para instalar', async ({ request }) => {
  const res = await request.get('./manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const m = (await res.json()) as Record<string, unknown> & { icons: { sizes: string; purpose?: string }[] };
  expect(m.name).toBeTruthy();
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBeTruthy();
  expect(m.icons.some((i) => i.sizes === '512x512')).toBe(true);
  expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
});

test('motor baixado nos Ajustes analisa sem internet', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop', 'basta um tamanho de tela');
  test.setTimeout(60000);
  await seed(page);
  await page.goto('./#/ajustes');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  await page.getByRole('button', { name: 'Baixar motor para uso offline' }).click();
  await expect(page.getByText('Motor disponível offline.')).toBeVisible({ timeout: 30000 });

  await context.setOffline(true);
  await page.goto('./#/aberturas/italiana/aprender');
  await page.getByRole('button', { name: 'Analisar posição' }).click();
  await expect(page.getByText('Melhor lance:').first()).toBeVisible({ timeout: 30000 });
  await context.setOffline(false);
});
