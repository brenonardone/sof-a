import { expect, type Page } from '@playwright/test';
import { Chess } from 'chess.js';
import { readdirSync, readFileSync } from 'node:fs';

type Row = [string, string, string, number, string];

/** Encontra a solução do puzzle mostrado na tela, a partir da posição exposta em data-fen. */
export async function solutionFor(page: Page, themes: string[]): Promise<string[]> {
  const fen = await page.locator('.board-surface').first().getAttribute('data-fen');
  for (const theme of themes) {
    const dir = new URL(`../data/puzzles/${theme}/`, import.meta.url);
    const rows = readdirSync(dir).flatMap((f) => (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { puzzles: Row[] }).puzzles);
    for (const [, start, moves] of rows) {
      const list = moves.split(' ');
      const c = new Chess(start);
      c.move({ from: list[0].slice(0, 2), to: list[0].slice(2, 4), promotion: list[0][4] });
      if (c.fen() === fen) return list.slice(1);
    }
  }
  throw new Error(`puzzle não encontrado para ${fen}`);
}

/**
 * Joga a solução a partir da posição atual: digita os lances do usuário (índices pares, em UCI)
 * e espera o tabuleiro chegar à posição esperada depois da resposta automática do adversário.
 */
export async function playUserMoves(page: Page, ucis: string[]): Promise<void> {
  const surface = page.locator('.board-surface').first();
  const input = page.getByLabel('Digite seu lance').first();
  const c = new Chess((await surface.getAttribute('data-fen')) ?? undefined);
  for (let i = 0; i < ucis.length; i += 2) {
    for (const u of ucis.slice(i, i + 2)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    await input.fill(ucis[i]);
    await input.press('Enter');
    await expect(surface).toHaveAttribute('data-fen', c.fen(), { timeout: 8000 });
  }
}

/** Começa com um progresso conhecido (sem a apresentação inicial). */
export async function seed(page: Page, extra: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript((state) => {
    if (!localStorage.getItem('sofia:v1')) localStorage.setItem('sofia:v1', JSON.stringify(state));
  }, { version: 3, profile: { goal: 'tudo', at: '2026-01-01' }, ...extra });
}
