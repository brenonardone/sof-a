import { expect, test } from '@playwright/test';
import { seed } from './helpers';

test.describe('experiência', () => {
  test('primeiro acesso: apresentação salva nível e objetivo', async ({ page }) => {
    await page.goto('./');
    const dlg = page.getByRole('dialog', { name: 'Bem-vindo ao Sofía' });
    await expect(dlg).toBeVisible();
    await dlg.getByText('Intermediário', { exact: true }).click();
    await dlg.getByText('Aberturas', { exact: true }).click();
    await dlg.getByRole('button', { name: 'Começar a estudar' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('link', { name: 'Escolha sua primeira abertura' })).toBeVisible();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sofia:v1') ?? '{}') as { settings: { level: string }; profile: { goal: string } });
    expect(saved.settings.level).toBe('intermediario');
    expect(saved.profile.goal).toBe('aberturas');
    await page.reload();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('pular a apresentação não volta a mostrá-la', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Pular' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('início mostra próximo passo, metas e conquistas', async ({ page }) => {
    await seed(page);
    await page.goto('./');
    await expect(page.getByText('Próximo passo recomendado')).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Meta de hoje' })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Meta da semana' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Conquistas' })).toBeVisible();
  });

  test('ajustes: busca filtra e "Sobre" mostra a versão', async ({ page }) => {
    await seed(page);
    await page.goto('./#/ajustes');
    await page.getByLabel('Buscar nos ajustes').fill('volume');
    await expect(page.getByRole('heading', { name: 'Som' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aparência' })).toBeHidden();
    await page.getByLabel('Buscar nos ajustes').fill('xyzxyz');
    await expect(page.getByText('Nenhum ajuste encontrado')).toBeVisible();
    await page.getByLabel('Buscar nos ajustes').fill('');
    await expect(page.locator('[data-version]')).toHaveText(/^\d+\.\d+\.\d+$/);
  });

  test('ligar o som habilita o volume', async ({ page }) => {
    await seed(page);
    await page.goto('./#/ajustes');
    const volume = page.getByLabel('Volume');
    await expect(volume).toBeDisabled();
    await page.getByLabel('Tocar sons').check();
    await expect(volume).toBeEnabled();
  });

  test('endereço inexistente mostra "Página não encontrada"', async ({ page }) => {
    await seed(page);
    await page.goto('./#/nao-existe');
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
    await page.getByRole('link', { name: 'Voltar ao início' }).click();
    await expect(page).toHaveURL(/#\/$/);
  });
});
