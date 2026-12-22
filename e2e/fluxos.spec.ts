import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { playUserMoves, seed, solutionFor } from './helpers';

test.describe('fluxos principais', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page);
  });

  test('treinar abertura: acertar o primeiro lance da Italiana', async ({ page }) => {
    await page.goto('#/aberturas/italiana/treinar');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Italiana');
    const input = page.getByLabel('Digite seu lance').first();
    await input.fill('e4');
    await input.press('Enter');
    await expect(page.locator('.feedback, [role=status]').filter({ hasText: /Certo|repertório/ }).first()).toBeVisible();
    // O adversário responde e a vez volta para as brancas.
    await expect(page.locator('.board-surface').first()).toHaveAttribute('data-fen', / w /, { timeout: 8000 });
  });

  test('treinar abertura: lance errado mostra explicação e o lance certo', async ({ page }) => {
    await page.goto('#/aberturas/italiana/treinar');
    const input = page.getByLabel('Digite seu lance').first();
    await input.fill('a4');
    await input.press('Enter');
    await expect(page.getByText('Por que a4 não serve:')).toBeVisible();
    await expect(page.getByText('Lance certo: e4.')).toBeVisible();
  });

  test('resolver um puzzle de mate em 1', async ({ page }) => {
    await page.goto('#/taticas/mateIn1/iniciante');
    await expect(page.locator('.board-surface').first()).toHaveAttribute('data-fen', /./);
    // Espera o lance automático do adversário.
    await page.waitForTimeout(1200);
    const sol = await solutionFor(page, ['mateIn1']);
    await playUserMoves(page, sol);
    await expect(page.getByText(/Resolvido/).first()).toBeVisible();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sofia:v1') ?? '{}'));
    expect(Object.keys(saved.puzzles ?? {})).toHaveLength(1);
  });

  test('puzzles de abertura: abre pela página da abertura', async ({ page }) => {
    await page.goto('#/aberturas/italiana');
    await page.getByRole('link', { name: /Resolver puzzles/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Puzzles: Abertura Italiana/ })).toBeVisible();
    await expect(page.locator('.board-surface').first()).toHaveAttribute('data-fen', /./);
  });

  test('partidas: filtrar, estudar e jogar o "Adivinhe o lance"', async ({ page }) => {
    await page.goto('#/partidas');
    await page.getByLabel('Mestre').selectOption('morphy');
    await page.getByRole('link', { name: /Estudar: Paul Morphy x Duque/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Morphy/ })).toBeVisible();
    await expect(page.getByText('Momentos-chave')).toBeVisible();
    await page.getByRole('button', { name: /16\. Db8\+/ }).click();
    await expect(page.locator('.comment').first()).toContainText('Sacrifício de dama');
    await page.getByRole('link', { name: 'Adivinhe o lance' }).click();
    await expect(page.locator('.score')).toContainText('Lance 1 de');
    const input = page.getByLabel('Digite seu lance').first();
    await input.fill('Bc4');
    await input.press('Enter');
    await expect(page.locator('.feedback').first()).toBeVisible();
    await expect(page.locator('.score')).toContainText(/\d+ pontos/);
  });

  test('finais essenciais: lista e página do final', async ({ page }) => {
    await page.goto('#/finais');
    await page.getByRole('link', { name: 'Jogar: Posição de Lucena (construir a ponte)' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Lucena/ })).toBeVisible();
    await expect(page.getByText('Regra de ouro:')).toBeVisible();
    await expect(page.locator('.board-surface').first()).toHaveAttribute('data-fen', /1K1k4/);
  });

  test('sequência diária: resolver o primeiro e avançar', async ({ page }) => {
    await page.goto('#/taticas/diaria');
    await expect(page.getByText(/Puzzle 1 de 10/)).toBeVisible();
    await page.waitForTimeout(1200);
    const themes = (JSON.parse(readFileSync(new URL('../data/puzzles/index.json', import.meta.url), 'utf8')) as { themes: Record<string, unknown> }).themes;
    const sol = await solutionFor(page, Object.keys(themes));
    await playUserMoves(page, sol);
    await page.getByRole('button', { name: /Próximo/ }).first().click();
    await expect(page.getByText(/Puzzle 2 de 10/)).toBeVisible();
  });

  test('exportar e importar progresso, com confirmação e desfazer', async ({ page }) => {
    await page.goto('#/progresso');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Exportar progresso/ }).click();
    const download = await downloadPromise;
    const exported = JSON.parse(readFileSync((await download.path())!, 'utf8'));
    expect(exported.app).toBe('sofia');
    expect(exported.version).toBe(3);

    const file = { ...exported, favorites: ['londres', 'caro-kann'] };
    await page.locator('#import-file').setInputFiles({ name: 'progresso.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
    const dialog = page.getByRole('dialog', { name: /Importar progresso/ });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Substituir progresso/ }).click();
    await expect(page.getByText(/importado com sucesso/).first()).toBeVisible();
    let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sofia:v1') ?? '{}'));
    expect(saved.favorites).toEqual(['londres', 'caro-kann']);

    await page.getByRole('button', { name: 'Desfazer' }).click();
    saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sofia:v1') ?? '{}'));
    expect(saved.favorites).toEqual([]);
  });

  test('importar arquivo inválido mostra erro claro e não muda nada', async ({ page }) => {
    await page.goto('#/progresso');
    await page.locator('#import-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{ruim') });
    await expect(page.getByText(/não é um JSON válido/)).toBeVisible();
  });

  test('rota com erro de carregamento mostra tela amigável', async ({ page }) => {
    await page.route('**/assets/masters-*.js', (r) => r.abort());
    await page.goto('#/mestres');
    await expect(page.getByRole('heading', { name: 'Algo deu errado' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Recarregar o app' })).toBeVisible();
  });

  test('busca global: atalho /, resultado e navegação', async ({ page }) => {
    await page.goto('#/');
    await page.locator('main h1').waitFor();
    await page.keyboard.press('/');
    const box = page.getByRole('searchbox', { name: /Buscar aberturas/ });
    await expect(box).toBeFocused();
    await box.fill('najdorf');
    await expect(page.locator('.search-hit').first()).toContainText('Najdorf');
    await box.press('Enter');
    await expect(page).toHaveURL(/#\/aberturas\/siciliana-najdorf\/aprender/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('busca global: termo do glossário abre o glossário', async ({ page }) => {
    await page.goto('#/');
    await page.getByRole('button', { name: /Buscar/ }).first().click();
    await page.getByRole('searchbox', { name: /Buscar aberturas/ }).fill('zugzwang');
    await page.locator('.search-hit', { hasText: 'Glossário' }).first().click();
    await expect(page.getByRole('dialog', { name: 'Glossário' })).toBeVisible();
  });

  test('abertura mostra partidas e mestres que a jogam', async ({ page }) => {
    await page.goto('#/aberturas/caro-kann/aprender');
    const rel = page.locator('.related');
    await expect(rel).toContainText('Quem joga esta abertura');
    await rel.getByRole('link', { name: 'Ver partidas desta abertura' }).click();
    await expect(page.locator('#g-opening')).toHaveValue('caro-kann');
  });

  test('reproduzir partida não rola a página a cada lance', async ({ page }) => {
    await page.goto('#/partidas/kasparov-topalov-1999');
    const next = page.getByRole('button', { name: 'Próximo lance' });
    await next.scrollIntoViewIfNeeded();
    await next.click();
    const y = await page.evaluate(() => scrollY);
    for (let k = 0; k < 25; k++) await page.keyboard.press('ArrowRight');
    await expect(page.locator('.move-list-scroll [aria-current=step]')).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await expect(next).toBeFocused();
  });
  test('mini-quiz do mestre aparece ao rolar até ele e responde', async ({ page }) => {
    await page.goto('./#/mestres/tal');
    await expect(page.locator('#quiz-h')).toBeAttached();
    await page.evaluate(() => document.getElementById('quiz-h')?.scrollIntoView());
    await expect(page.getByRole('heading', { name: /Mini-quiz · 1 de/ })).toBeVisible();
    await page.getByRole('group', { name: 'Opções' }).getByRole('button').first().click();
    await expect(page.locator('.quiz-options .right')).toHaveCount(1);
  });
});

