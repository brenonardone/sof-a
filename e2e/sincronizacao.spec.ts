import { expect, test, type Page, type Route } from '@playwright/test';
import { seed } from './helpers';

/**
 * Sincronização com o GitHub, com a API simulada por page.route (nenhuma chamada real sai daqui).
 * Só no computador: a lógica é a mesma no celular e os testes unitários cobrem os detalhes.
 */
test.skip(({ isMobile }) => isMobile, 'fluxo coberto no desktop');

const TOKEN = 'github_pat_E2E_SEGREDO_9f8e7d';
const API = 'https://api.github.com';
const b64 = (text: string) => Buffer.from(text, 'utf8').toString('base64');
const unb64 = (text: string) => Buffer.from(text, 'base64').toString('utf8');

interface FakeState {
  private: boolean;
  branches: Set<string>;
  file?: { sha: string; text: string };
  /** Falhas forçadas: 'network' aborta a requisição. */
  fail: (number | 'network')[];
  bodies: string[];
  puts: number;
  seq: number;
}

async function fakeGitHub(page: Page, init: Partial<FakeState> = {}): Promise<FakeState> {
  const gh: FakeState = { private: true, branches: new Set(['main']), fail: [], bodies: [], puts: 0, seq: 0, ...init };
  await page.route(`${API}/**`, async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const body = req.postData();
    if (body) gh.bodies.push(body);
    const forced = gh.fail.shift();
    if (forced === 'network') return route.abort('internetdisconnected');
    const json = (data: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data), headers: { 'access-control-allow-origin': '*' } });
    if (forced) return json({ message: 'erro' }, forced);
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, PUT, POST' } });
    if (req.headers()['authorization'] !== `Bearer ${TOKEN}`) return json({ message: 'Bad credentials' }, 401);
    const p = url.pathname;
    if (p === '/repos/ana/estudos') return json({ private: gh.private, default_branch: 'main' });
    const ref = /\/git\/ref\/heads\/(.+)$/.exec(p);
    if (ref) return gh.branches.has(decodeURIComponent(ref[1])) ? json({ object: { sha: 'c0ffee' } }) : json({ message: 'Not Found' }, 404);
    if (p.endsWith('/git/refs')) {
      gh.branches.add((JSON.parse(body!) as { ref: string }).ref.replace('refs/heads/', ''));
      return json({}, 201);
    }
    if (p.endsWith('/contents/dados.json')) {
      if (req.method() === 'GET') return gh.file ? json({ sha: gh.file.sha, size: gh.file.text.length, encoding: 'base64', content: b64(gh.file.text) }) : json({ message: 'Not Found' }, 404);
      const put = JSON.parse(body!) as { content: string; sha?: string };
      if (put.sha !== gh.file?.sha) return json({ message: 'sha' }, 409);
      gh.puts++;
      gh.file = { sha: `s${++gh.seq}`, text: unb64(put.content) };
      return json({ content: { sha: gh.file.sha } });
    }
    return json({ message: 'Not Found' }, 404);
  });
  return gh;
}

const progress = (puzzles: string[], atualizadoEm = '2026-12-01T10:00:00.000Z') =>
  JSON.stringify({
    app: 'sofia',
    format: 3,
    version: 3,
    profile: { goal: 'tudo', at: '2026-01-01' },
    puzzles: Object.fromEntries(puzzles.map((id) => [id, { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] }])),
    atualizadoEm,
  });

const remotePuzzles = (gh: FakeState) => Object.keys((JSON.parse(gh.file!.text) as { puzzles: object }).puzzles).sort();
const localPuzzles = (page: Page) => page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('sofia:v1') ?? '{}') as { puzzles?: object }).puzzles ?? {}).sort());

async function connect(page: Page, opts: { branch?: string; token?: string } = {}): Promise<void> {
  await page.goto('./#/ajustes');
  await page.getByLabel('Repositório', { exact: true }).fill('ana/estudos');
  if (opts.branch) await page.getByLabel('Branch', { exact: true }).fill(opts.branch);
  await page.getByLabel('Token de acesso').fill(opts.token ?? TOKEN);
  await page.getByRole('button', { name: 'Conectar' }).click();
}

/** Marca uma alteração de progresso pela tela (favoritar uma abertura). */
async function changeSomething(page: Page): Promise<void> {
  await page.goto('./#/aberturas');
  await page.getByRole('button', { name: /favorit/i }).first().click();
}

test('conectar com o GitHub vazio envia os dados deste aparelho', async ({ page }) => {
  await seed(page, { puzzles: { p1: { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] } } });
  const gh = await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  expect(gh.branches.has('dados')).toBe(true);
  expect(remotePuzzles(gh)).toEqual(['p1']);
  expect(JSON.parse(gh.file!.text).atualizadoEm).toMatch(/^\d{4}-\d\d-\d\dT/);
  // Repositório privado: sem aviso de público.
  await expect(page.getByText('Este repositório é público')).toHaveCount(0);
});

test('repositório público mostra o aviso', async ({ page }) => {
  await seed(page);
  await fakeGitHub(page, { private: false });
  await connect(page);
  await expect(page.getByText(/Este repositório é público: qualquer pessoa pode ver/)).toBeVisible();
});

test('envio automático alguns segundos depois de uma alteração', async ({ page }) => {
  await seed(page);
  const gh = await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  const before = gh.puts;
  await changeSomething(page);
  await page.waitForTimeout(1500);
  expect(gh.puts, 'não envia na hora: espera ~4 s').toBe(before);
  await expect.poll(() => gh.puts, { timeout: 10000 }).toBe(before + 1);
  expect((JSON.parse(gh.file!.text) as { favorites: string[] }).favorites.length).toBe(1);
});

test('mudança vinda de outro aparelho aparece ao voltar para o app', async ({ page }) => {
  await seed(page, { puzzles: { p1: { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] } } });
  const gh = await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  // Outro aparelho grava uma versão nova.
  gh.file = { sha: 'outro-aparelho', text: progress(['p1', 'p2', 'p3'], new Date().toISOString()) };
  await page.goto('./#/');
  await page.reload();
  await expect.poll(() => localPuzzles(page)).toEqual(['p1', 'p2', 'p3']);
  // A versão substituída ficou guardada.
  const copies = await page.evaluate(() => JSON.parse(localStorage.getItem('sofia:sync:copias') ?? '[]') as unknown[]);
  expect(copies.length).toBe(1);
});

test('limpar o navegador e conectar de novo recupera tudo', async ({ page }) => {
  await seed(page);
  const gh = await fakeGitHub(page, { branches: new Set(['main', 'dados']) });
  gh.file = { sha: 's-antigo', text: progress(['a', 'b', 'c', 'd']) };
  // Aparelho "limpo": só a apresentação já respondida, sem progresso.
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  expect(await localPuzzles(page)).toEqual(['a', 'b', 'c', 'd']);
  expect(gh.puts).toBe(0);
});

test('os dois lados com dados: pergunta na página qual manter', async ({ page }) => {
  await seed(page, { puzzles: { local: { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] } } });
  const gh = await fakeGitHub(page, { branches: new Set(['main', 'dados']) });
  gh.file = { sha: 's1', text: progress(['remoto1', 'remoto2']) };
  let dialogs = 0;
  page.on('dialog', () => dialogs++);
  await connect(page);
  const group = page.getByRole('group', { name: /progressos diferentes/ });
  await expect(group).toBeVisible();
  await expect(group.getByText(/2 puzzles/)).toBeVisible();
  await group.getByRole('button', { name: 'Enviar os deste aparelho' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  expect(remotePuzzles(gh)).toEqual(['local']);
  expect(dialogs, 'sem alert/confirm').toBe(0);
  // A versão do GitHub ficou nas cópias, com botão Restaurar.
  await expect(page.getByRole('heading', { name: 'Cópias de segurança' })).toBeVisible();
  await page.getByRole('button', { name: 'Restaurar' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Restaurar' }).click();
  await expect.poll(() => localPuzzles(page)).toEqual(['remoto1', 'remoto2']);
});

test('sem internet: fica pendente, mostra a faixa no Início e reenvia depois', async ({ page }) => {
  await seed(page);
  const gh = await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  const before = gh.puts;
  // A próxima busca falha por falta de rede.
  gh.fail.push('network');
  await changeSomething(page);
  await page.goto('./#/');
  const banner = page.locator('.sync-banner');
  await expect(banner).toBeVisible({ timeout: 10000 });
  await expect(banner).toContainText('Sem conexão');
  await expect(banner.getByRole('link', { name: 'Ver nos Ajustes' })).toHaveAttribute('href', '#/ajustes');
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('sofia:sync:meta')!) as { pending: boolean }).pending)).toBe(true);
  // A internet volta.
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => gh.puts).toBe(before + 1);
  await expect(banner).toBeHidden();
});

test('conflito: os dois lados mudaram e vence o mais recente', async ({ page }) => {
  await seed(page);
  const gh = await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  // Outro aparelho gravou uma versão antiga (data no passado) e este aparelho muda agora.
  gh.file = { sha: 'antigo', text: progress(['de-outro-aparelho'], '2020-01-01T00:00:00.000Z') };
  await changeSomething(page);
  await expect.poll(() => gh.puts, { timeout: 10000 }).toBeGreaterThan(1);
  const remote = JSON.parse(gh.file!.text) as { favorites: string[]; puzzles: object };
  expect(remote.favorites.length).toBe(1);
  expect(Object.keys(remote.puzzles)).toEqual([]);
  const copies = await page.evaluate(() => JSON.parse(localStorage.getItem('sofia:sync:copias') ?? '[]') as { origem: string }[]);
  expect(copies[0].origem).toBe('github');
});

test('token errado e branch padrão são recusados com mensagem clara', async ({ page }) => {
  await seed(page);
  const gh = await fakeGitHub(page);
  await connect(page, { token: 'github_pat_errado' });
  await expect(page.getByRole('alert')).toContainText('Token inválido ou expirado');
  await page.getByLabel('Token de acesso').fill(TOKEN);
  await page.getByLabel('Branch', { exact: true }).fill('main');
  await page.getByRole('button', { name: 'Conectar' }).click();
  await expect(page.getByRole('alert')).toContainText('é a padrão do repositório');
  expect(gh.puts).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem('sofia:sync:token'))).toBeNull();
});

test('o token não aparece em nenhum dado salvo, exportado ou enviado', async ({ page }) => {
  await seed(page);
  const gh = await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  await changeSomething(page);
  await expect.poll(() => gh.puts, { timeout: 10000 }).toBe(2);
  const saved = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k) ?? ''])));
  expect(saved['sofia:sync:token']).toBe(TOKEN);
  for (const [k, v] of Object.entries(saved)) if (k !== 'sofia:sync:token') expect(v, k).not.toContain('SEGREDO');
  for (const body of gh.bodies) {
    expect(body).not.toContain('SEGREDO');
    const content = (JSON.parse(body) as { content?: string }).content;
    if (content) expect(unb64(content)).not.toContain('SEGREDO');
  }
  // Exportação pelo Progresso.
  await page.goto('./#/progresso');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Exportar/ }).click();
  const file = await (await download).path();
  const { readFileSync } = await import('node:fs');
  expect(readFileSync(file!, 'utf8')).not.toContain('SEGREDO');
});

test('desconectar apaga o token e mantém o progresso', async ({ page }) => {
  await seed(page, { puzzles: { p1: { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] } } });
  await fakeGitHub(page);
  await connect(page);
  await expect(page.getByRole('status').filter({ hasText: /Em dia/ })).toBeVisible();
  await page.getByRole('button', { name: 'Desconectar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Desconectar' }).click();
  await expect(page.getByRole('button', { name: 'Conectar' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('sofia:sync:token'))).toBeNull();
  expect(await localPuzzles(page)).toEqual(['p1']);
});
