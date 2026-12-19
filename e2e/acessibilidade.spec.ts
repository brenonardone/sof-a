import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { seed } from './helpers';

const SCREENS = ['#/', '#/aberturas', '#/aberturas/italiana/aprender', '#/taticas', '#/taticas/fork/iniciante', '#/taticas/aberturas', '#/taticas/abertura/italiana', '#/mestres', '#/mestres/tal', '#/mestres/anderssen', '#/estilo', '#/partidas', '#/partidas/morphy-opera-1858', '#/partidas/morphy-opera-1858/adivinhe', '#/finais', '#/finais/lucena', '#/progresso', '#/trilhas', '#/trilhas/intermediario-60', '#/ajustes'];
const THEMES: { name: string; settings: Record<string, unknown> }[] = [
  { name: 'claro', settings: { theme: 'light' } },
  { name: 'escuro', settings: { theme: 'dark' } },
  { name: 'alto contraste', settings: { theme: 'light', contrast: true } },
  { name: 'escuro + alto contraste', settings: { theme: 'dark', contrast: true } },
];

for (const theme of THEMES) {
  test.describe(`axe — tema ${theme.name}`, () => {
    for (const screen of SCREENS) {
      test(screen, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop' && theme.name !== 'claro', 'no celular, só o tema claro');
        await seed(page, { settings: theme.settings });
        await page.goto(`./${screen}`);
        await expect(page.locator('h1')).toBeVisible();
        await page.waitForTimeout(400);
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).exclude('cg-board').analyze();
        const summary = result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`);
        expect(summary).toEqual([]);
      });
    }
  });
}
