import { expect, test } from '@playwright/test';
import { seed } from './helpers';

const SCREENS = ['#/', '#/aberturas', '#/aberturas/italiana/aprender', '#/aberturas/italiana/treinar', '#/taticas', '#/taticas/fork/iniciante', '#/mestres', '#/mestres/tal', '#/estilo', '#/progresso', '#/trilhas', '#/ajustes'];
const WIDTHS = [360, 768, 1280];

// Um projeto basta: as larguras são definidas aqui.
// eslint-disable-next-line no-empty-pattern -- o Playwright exige desestruturação no 1º argumento
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'larguras definidas no próprio teste'));

for (const width of WIDTHS) {
  test(`sem rolagem horizontal e tabuleiro bem dimensionado em ${width}px`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: width < 700 ? 780 : 900 });
    await seed(page);
    // Pior caso: uma fonte larga (no CI não há Inter, e o texto ocupa mais espaço).
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style');
        st.textContent = '*{font-family:"DejaVu Sans",Verdana,sans-serif!important}';
        document.head.append(st);
      });
    });
    for (const screen of SCREENS) {
      await page.goto(`./${screen}`);
      await expect(page.locator('h1')).toBeVisible();
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${screen} em ${width}px`).toBeLessThanOrEqual(0);
      const board = page.locator('cg-container').first();
      if (await board.count()) {
        const box = (await board.boundingBox())!;
        // Quadrado, dentro da tela e grande o bastante para tocar nas casas (≥ 36px por casa).
        expect(Math.abs(box.width - box.height), `${screen}: tabuleiro quadrado`).toBeLessThan(2);
        expect(box.x + box.width, `${screen}: tabuleiro dentro da tela`).toBeLessThanOrEqual(width);
        expect(box.width / 8, `${screen}: casas grandes o bastante`).toBeGreaterThanOrEqual(36);
      }
    }
  });
}
