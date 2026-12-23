import { describe, expect, it } from 'vitest';
import { Store, defaultState, type AppState, type KeyValueStore } from '../src/core/storage';
import { COPIES_KEY, CONFIG_KEY, MAX_COPIES, META_KEY, MESSAGES, Sync, TOKEN_KEY, fromBase64, hasData, parseRemote, repoFromLocation, stableStringify, toBase64 } from '../src/core/sync';

const TOKEN = 'github_pat_SEGREDO_DE_TESTE_123';

class MemoryKV implements KeyValueStore {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

/** GitHub de mentira: repositório, branches e o dados.json. */
class FakeGitHub {
  private: boolean = true;
  defaultBranch = 'main';
  branches = new Set(['main']);
  file: { sha: string; text: string } | undefined;
  /** Próximas respostas forçadas (status HTTP ou falha de rede), consumidas em ordem. */
  failures: (number | 'network')[] = [];
  /** Falhas só no PUT. */
  putFailures: (number | 'network')[] = [];
  bodies: string[] = [];
  puts = 0;
  rawGets = 0;
  validToken = TOKEN;
  /** 403 forçado vem com x-ratelimit-remaining: 0. */
  rateLimited = true;
  private n = 0;
  /** Simula outra gravação logo antes do próximo PUT (sha desatualizado). */
  beforePut?: () => void;

  setFile(state: AppState, atualizadoEm: string): void {
    this.file = { sha: `sha${++this.n}`, text: JSON.stringify({ app: 'sofia', format: 3, ...state, atualizadoEm }) };
  }

  fetch = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    const method = init.method ?? 'GET';
    const headers = new Headers(init.headers);
    if (init.body) this.bodies.push(String(init.body));
    const forced = this.failures.shift() ?? (method === 'PUT' ? this.putFailures.shift() : undefined);
    if (forced === 'network') throw new TypeError('Failed to fetch');
    if (forced) return new Response('{}', { status: forced, headers: forced === 403 && this.rateLimited ? { 'x-ratelimit-remaining': '0' } : {} });
    if (headers.get('Authorization') !== `Bearer ${this.validToken}`) return new Response('{}', { status: 401 });
    const path = url.pathname;
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    if (path === '/repos/ana/estudos') return json({ private: this.private, default_branch: this.defaultBranch });
    const ref = /^\/repos\/ana\/estudos\/git\/ref\/heads\/(.+)$/.exec(path);
    if (ref) return this.branches.has(decodeURIComponent(ref[1])) ? json({ object: { sha: 'commit1' } }) : json({}, 404);
    if (path === '/repos/ana/estudos/git/refs' && method === 'POST') {
      this.branches.add(JSON.parse(String(init.body)).ref.replace('refs/heads/', ''));
      return json({}, 201);
    }
    if (path === '/repos/ana/estudos/contents/dados.json') {
      if (method === 'GET') {
        if (!this.file) return json({}, 404);
        if (headers.get('Accept') === 'application/vnd.github.raw') {
          this.rawGets++;
          return new Response(this.file.text);
        }
        const size = new TextEncoder().encode(this.file.text).length;
        return json({ sha: this.file.sha, size, encoding: 'base64', content: size > 1024 * 1024 ? '' : toBase64(this.file.text) });
      }
      if (method === 'PUT') {
        this.beforePut?.();
        this.beforePut = undefined;
        const body = JSON.parse(String(init.body)) as { content: string; sha?: string; branch: string };
        if ((this.file?.sha ?? undefined) !== body.sha) return json({ message: 'sha' }, 409);
        this.puts++;
        this.file = { sha: `sha${++this.n}`, text: fromBase64(body.content) };
        return json({ content: { sha: this.file.sha } });
      }
    }
    return json({}, 404);
  };

  remoteState(): AppState & { atualizadoEm?: string } {
    return JSON.parse(this.file!.text);
  }
}

function setup(opts: { local?: (s: AppState) => void } = {}) {
  const gh = new FakeGitHub();
  const kv = new MemoryKV();
  const store = new Store(kv);
  if (opts.local) store.update(opts.local);
  let clock = Date.parse('2026-12-20T10:00:00Z');
  const timers: (() => void)[] = [];
  const sync = new Sync({
    fetch: gh.fetch as typeof fetch,
    kv,
    host: { get: () => store.state, replace: (s) => store.replace(s), exportObject: () => store.exportObject() },
    now: () => new Date(clock),
    setTimer: (fn) => {
      timers.push(fn);
      return timers.length;
    },
    clearTimer: () => undefined,
  });
  store.subscribe(() => sync.noteLocalChange());
  const tick = (ms = 60000) => (clock += ms);
  return { gh, kv, store, sync, tick, timers };
}

const solve = (id: string) => (s: AppState) => {
  s.puzzles[id] = { attempts: 1, correct: 1, lastOk: true, themes: ['fork'] };
};
const connect = (sync: Sync) => sync.connect({ repo: 'ana/estudos', branch: 'dados', token: TOKEN });

describe('sincronização: utilitários', () => {
  it('Base64 de UTF-8 mantém acentos e emojis', () => {
    const text = 'Sofía: peão, cavalo e ♞ — ação!';
    expect(fromBase64(toBase64(text))).toBe(text);
  });
  it('repositório a partir do endereço do GitHub Pages', () => {
    expect(repoFromLocation('ana.github.io', '/estudos/')).toBe('ana/estudos');
    expect(repoFromLocation('localhost', '/sof-a/')).toBeUndefined();
  });
  it('JSON estável não depende da ordem das chaves', () => {
    expect(stableStringify({ b: 1, a: { d: 2, c: 3 } })).toBe(stableStringify({ a: { c: 3, d: 2 }, b: 1 }));
  });
  it('aparelho com só ajustes conta como vazio', () => {
    const s = defaultState();
    s.settings.theme = 'dark';
    expect(hasData(s)).toBe(false);
    solve('p1')(s);
    expect(hasData(s)).toBe(true);
  });
  it('arquivo inválido do GitHub é recusado', () => {
    expect(() => parseRemote('{"app":"outro"}')).toThrow(MESSAGES.invalid);
    expect(() => parseRemote('não é json')).toThrow(MESSAGES.invalid);
  });
});

describe('sincronização: conectar', () => {
  it('GitHub vazio: cria a branch e envia os dados locais', async () => {
    const { gh, sync } = setup({ local: solve('p1') });
    const st = await connect(sync);
    expect(st.kind).toBe('idle');
    expect(gh.branches.has('dados')).toBe(true);
    const remote = gh.remoteState();
    expect(Object.keys(remote.puzzles)).toEqual(['p1']);
    expect(remote.atualizadoEm).toMatch(/^2026-12-20T10:00/);
    expect((remote as unknown as { app: string }).app).toBe('sofia');
    expect(sync.meta.pending).toBe(false);
  });

  it('recusa a branch padrão (a que publica o site)', async () => {
    const { gh, sync, kv } = setup();
    await expect(sync.connect({ repo: 'ana/estudos', branch: 'main', token: TOKEN })).rejects.toThrow(/branch padrão|publica o site/);
    expect(gh.puts).toBe(0);
    expect(kv.getItem(TOKEN_KEY)).toBeNull();
  });

  it('token errado: mensagem clara e nada salvo', async () => {
    const { sync, kv } = setup();
    await expect(sync.connect({ repo: 'ana/estudos', branch: 'dados', token: 'errado' })).rejects.toThrow(MESSAGES.auth);
    expect(kv.getItem(CONFIG_KEY)).toBeNull();
  });

  it('repositório inexistente e formato inválido', async () => {
    const { sync } = setup();
    await expect(sync.connect({ repo: 'ana/outro', branch: 'dados', token: TOKEN })).rejects.toThrow(MESSAGES.notfound);
    await expect(sync.connect({ repo: 'sem-barra', branch: 'dados', token: TOKEN })).rejects.toThrow('usuario/repositorio');
  });

  it('aparelho vazio e GitHub com dados: recupera tudo', async () => {
    const { gh, sync, store } = setup();
    const other = defaultState();
    solve('p9')(other);
    gh.branches.add('dados');
    gh.setFile(other, '2026-12-19T08:00:00Z');
    expect((await connect(sync)).kind).toBe('idle');
    expect(Object.keys(store.state.puzzles)).toEqual(['p9']);
    expect(sync.meta.pending).toBe(false);
    expect(gh.puts).toBe(0);
  });

  it('os dois lados com dados diferentes: pergunta qual manter', async () => {
    const { gh, sync, store } = setup({ local: solve('local') });
    const other = defaultState();
    solve('remoto')(other);
    gh.branches.add('dados');
    gh.setFile(other, '2026-12-19T08:00:00Z');
    const st = await connect(sync);
    expect(st.kind).toBe('choice');
    if (st.kind === 'choice') expect(st.remote.puzzles).toBe(1);
    // Nada muda até a pessoa escolher, nem com uma sincronização no meio.
    await sync.syncNow();
    expect(Object.keys(store.state.puzzles)).toEqual(['local']);
    expect(gh.puts).toBe(0);

    await sync.resolveChoice('github');
    expect(Object.keys(store.state.puzzles)).toEqual(['remoto']);
    expect(sync.copies()[0].origem).toBe('aparelho');
    expect(Object.keys(sync.copies()[0].state.puzzles)).toEqual(['local']);
  });

  it('escolha "enviar os deste aparelho": o GitHub recebe os locais e a versão dele vira cópia', async () => {
    const { gh, sync } = setup({ local: solve('local') });
    const other = defaultState();
    solve('remoto')(other);
    gh.branches.add('dados');
    gh.setFile(other, '2026-12-19T08:00:00Z');
    await connect(sync);
    await sync.resolveChoice('local');
    expect(Object.keys(gh.remoteState().puzzles)).toEqual(['local']);
    expect(sync.copies()[0].origem).toBe('github');
    expect(sync.status.kind).toBe('idle');
  });

  it('a pergunta continua depois de recarregar a página', async () => {
    const { gh, kv, sync, store } = setup({ local: solve('local') });
    const other = defaultState();
    solve('remoto')(other);
    gh.branches.add('dados');
    gh.setFile(other, '2026-12-19T08:00:00Z');
    await connect(sync);
    const again = new Sync({ fetch: gh.fetch as typeof fetch, kv, host: { get: () => store.state, replace: (s) => store.replace(s), exportObject: () => store.exportObject() } });
    await again.syncNow();
    expect(again.status.kind).toBe('choice');
    expect(Object.keys(store.state.puzzles)).toEqual(['local']);
  });
});

describe('sincronização: depois de conectado', () => {
  it('alteração local fica pendente e é enviada depois da espera', async () => {
    const { gh, sync, store, timers } = setup({ local: solve('p1') });
    await connect(sync);
    const before = gh.puts;
    store.update(solve('p2'));
    expect(sync.meta.pending).toBe(true);
    expect(sync.status.kind).toBe('pending');
    expect(gh.puts).toBe(before);
    timers.at(-1)!();
    await sync.syncNow();
    expect(gh.puts).toBe(before + 1);
    expect(Object.keys(gh.remoteState().puzzles).sort()).toEqual(['p1', 'p2']);
    expect(sync.meta.pending).toBe(false);
  });

  it('mudança vinda de outro aparelho é aplicada e a versão local vira cópia', async () => {
    const { gh, sync, store, tick } = setup({ local: solve('p1') });
    await connect(sync);
    const other = structuredClone(store.state);
    solve('outro-aparelho')(other);
    tick();
    gh.setFile(other, new Date(Date.parse('2026-12-20T11:00:00Z')).toISOString());
    await sync.syncNow();
    expect(Object.keys(store.state.puzzles).sort()).toEqual(['outro-aparelho', 'p1']);
    expect(sync.meta.pending).toBe(false);
    expect(sync.copies()).toHaveLength(1);
  });

  it('os dois lados mudaram: vence o mais recente; o outro vira cópia', async () => {
    const { gh, sync, store, tick } = setup({ local: solve('p1') });
    await connect(sync);
    // Remoto alterado às 10:30; local alterado depois (10:01 + 60 min).
    const other = structuredClone(store.state);
    solve('remoto')(other);
    gh.setFile(other, '2026-12-20T10:30:00Z');
    tick(60 * 60000);
    store.update(solve('local-recente'));
    await sync.syncNow();
    expect(Object.keys(gh.remoteState().puzzles).sort()).toEqual(['local-recente', 'p1']);
    expect(sync.copies()[0].origem).toBe('github');

    // Agora o remoto é mais novo que a alteração local.
    store.update(solve('local-antigo'));
    const newer = structuredClone(gh.remoteState()) as AppState;
    solve('remoto-novo')(newer);
    gh.setFile(newer, '2026-12-21T09:00:00Z');
    await sync.syncNow();
    expect(store.state.puzzles['remoto-novo']).toBeDefined();
    expect(store.state.puzzles['local-antigo']).toBeUndefined();
    expect(sync.copies()[0].origem).toBe('aparelho');
    expect(sync.copies()[0].state.puzzles['local-antigo']).toBeDefined();
  });

  it('arquivo inválido no GitHub: mostra erro e não altera nada', async () => {
    const { gh, sync, store } = setup({ local: solve('p1') });
    await connect(sync);
    gh.file = { sha: 'quebrado', text: '{"app":"sofia","version":99}' };
    const before = stableStringify(store.state);
    await sync.syncNow();
    expect(sync.status).toEqual({ kind: 'error', message: MESSAGES.invalid });
    expect(stableStringify(store.state)).toBe(before);
    expect(gh.file.sha).toBe('quebrado');
  });

  it('sem internet: a alteração continua pendente e vai na próxima tentativa', async () => {
    const { gh, sync, store, timers } = setup({ local: solve('p1') });
    await connect(sync);
    store.update(solve('offline'));
    gh.failures.push('network');
    await sync.syncNow();
    expect(sync.status).toEqual({ kind: 'error', message: MESSAGES.network });
    expect(sync.meta.pending).toBe(true);
    expect(sync.meta.lastError).toBe(MESSAGES.network);
    // Nova tentativa agendada; a conexão voltou.
    timers.at(-1)!();
    await sync.syncNow();
    expect(gh.remoteState().puzzles.offline).toBeDefined();
    expect(sync.meta.pending).toBe(false);
    expect(sync.meta.lastError).toBeUndefined();
  });

  it('sha desatualizado (409): busca de novo e repete uma vez', async () => {
    const { gh, sync, store, tick } = setup({ local: solve('p1') });
    await connect(sync);
    tick();
    store.update(solve('p2'));
    // Outro aparelho grava (com data mais antiga) bem no meio do envio.
    gh.beforePut = () => {
      const other = structuredClone(store.state);
      gh.setFile(other, '2026-12-20T09:00:00Z');
    };
    await sync.syncNow();
    expect(sync.status.kind).toBe('idle');
    expect(gh.remoteState().puzzles.p2).toBeDefined();
  });

  it('alteração feita durante um envio continua pendente e vai no envio seguinte', async () => {
    const { gh, sync, store } = setup({ local: solve('p1') });
    await connect(sync);
    store.update(solve('p2'));
    gh.beforePut = () => store.update(solve('durante'));
    await sync.syncNow();
    expect(gh.remoteState().puzzles.durante).toBeDefined();
    expect(sync.meta.pending).toBe(false);
  });

  it('limite da API e permissão: mensagens diferentes', async () => {
    const { gh, sync, store } = setup({ local: solve('p1') });
    await connect(sync);
    store.update(solve('p2'));
    gh.failures.push(403);
    await sync.syncNow();
    expect(sync.status).toEqual({ kind: 'error', message: MESSAGES.ratelimit });
    gh.rateLimited = false;
    gh.putFailures.push(403);
    await sync.syncNow();
    expect(sync.status).toEqual({ kind: 'error', message: MESSAGES.forbidden });
    expect(sync.meta.pending).toBe(true);
  });

  it('arquivo acima de 1 MB é lido cru', async () => {
    const { gh, sync, store } = setup();
    const big = defaultState();
    for (let i = 0; i < 9000; i++) big.puzzles[`puzzle-com-id-bem-comprido-${i}`] = { attempts: 3, correct: 2, lastOk: true, themes: ['fork', 'pin', 'mateIn2', 'discoveredAttack'] };
    gh.branches.add('dados');
    gh.setFile(big, '2026-12-19T08:00:00Z');
    expect(gh.file!.text.length).toBeGreaterThan(1024 * 1024);
    await connect(sync);
    expect(gh.rawGets).toBe(1);
    expect(Object.keys(store.state.puzzles)).toHaveLength(9000);
  });

  it('guarda no máximo 8 cópias, e restaurar envia a cópia ao GitHub', async () => {
    const { gh, sync, store } = setup({ local: solve('p1') });
    await connect(sync);
    for (let i = 0; i < 10; i++) sync.saveCopy(store.state, 'aparelho', `teste ${i}`);
    expect(sync.copies()).toHaveLength(MAX_COPIES);
    const old = defaultState();
    solve('antigo')(old);
    sync.saveCopy(old, 'github', 'teste');
    const id = sync.copies()[0].id;
    expect(sync.restoreCopy(id)).toBe(true);
    expect(Object.keys(store.state.puzzles)).toEqual(['antigo']);
    expect(sync.meta.pending).toBe(true);
    await sync.syncNow();
    expect(Object.keys(gh.remoteState().puzzles)).toEqual(['antigo']);
  });

  it('desconectar apaga o token e mantém os dados e as cópias', async () => {
    const { kv, sync, store } = setup({ local: solve('p1') });
    await connect(sync);
    sync.saveCopy(store.state, 'aparelho', 'x');
    sync.disconnect();
    expect(kv.getItem(TOKEN_KEY)).toBeNull();
    expect(kv.getItem(CONFIG_KEY)).toBeNull();
    expect(kv.getItem(META_KEY)).toBeNull();
    expect(kv.getItem(COPIES_KEY)).not.toBeNull();
    expect(store.state.puzzles.p1).toBeDefined();
  });

  it('o token não aparece no progresso, nas cópias, no backup nem no que vai para o GitHub', async () => {
    const { gh, kv, sync, store, timers } = setup({ local: solve('p1') });
    await connect(sync);
    store.update(solve('p2'));
    timers.at(-1)!();
    await sync.syncNow();
    sync.saveCopy(store.state, 'aparelho', 'x');
    store.backup();
    expect(kv.getItem(TOKEN_KEY)).toBe(TOKEN);
    for (const [k, v] of kv.data) if (k !== TOKEN_KEY) expect(v, k).not.toContain('SEGREDO');
    for (const body of gh.bodies) {
      expect(body).not.toContain('SEGREDO');
      const content = (JSON.parse(body) as { content?: string }).content;
      if (content) expect(fromBase64(content)).not.toContain('SEGREDO');
    }
    expect(store.exportJson()).not.toContain('SEGREDO');
  });
});
