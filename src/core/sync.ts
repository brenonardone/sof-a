/**
 * Sincronização do progresso com um arquivo dados.json num repositório do GitHub.
 *
 * Regras de segurança (as mais importantes):
 * - nunca grava na branch padrão do repositório (a que publica o site);
 * - antes de substituir qualquer versão (local ou do GitHub), guarda a perdedora numa cópia local;
 * - valida o arquivo do GitHub com a mesma função da importação; se for inválido, não altera nada;
 * - sem internet, a alteração fica pendente e vai no envio seguinte;
 * - o token fica numa chave própria do localStorage e nunca entra no progresso, nas cópias ou no arquivo.
 *
 * Este módulo não usa window nem document: tudo entra por SyncDeps, para os testes simularem a API.
 */
import { type AppState, type KeyValueStore, inspectState } from './storage';

export const SYNC_FILE = 'dados.json';
export const DEFAULT_BRANCH = 'dados';
export const TOKEN_KEY = 'sofia:sync:token';
export const CONFIG_KEY = 'sofia:sync:config';
export const META_KEY = 'sofia:sync:meta';
export const COPIES_KEY = 'sofia:sync:copias';
export const MAX_COPIES = 8;
/** Espera depois da última alteração antes de enviar (evita um commit por toque). */
export const DEBOUNCE_MS = 4000;
/** Nova tentativa depois de uma falha de rede ou de limite da API. */
export const RETRY_MS = 30000;
const API = 'https://api.github.com';
/** Acima disso o GitHub não manda o conteúdo em Base64: é preciso pedir o arquivo cru. */
const RAW_LIMIT = 1024 * 1024;

export interface SyncConfig {
  repo: string;
  branch: string;
  defaultBranch: string;
  private: boolean;
  connectedAt: string;
}

export interface SyncMeta {
  /** sha do dados.json na última sincronização. */
  sha?: string;
  /** Há alteração local ainda não enviada. */
  pending: boolean;
  /** Data (ISO) da última alteração local, usada para decidir conflitos. */
  localChangedAt?: string;
  lastSyncAt?: string;
  /** Última falha, para a faixa de aviso no Início. */
  lastError?: string;
  /** Ao conectar, os dois lados tinham dados diferentes e a pessoa ainda não escolheu. */
  awaitingChoice?: boolean;
}

export interface SyncCopy {
  id: string;
  savedAt: string;
  origem: 'aparelho' | 'github';
  motivo: string;
  state: AppState;
}

export type SyncStatus =
  | { kind: 'off' }
  | { kind: 'idle' }
  | { kind: 'pending' }
  | { kind: 'syncing' }
  | { kind: 'choice'; remote: Summary; local: Summary }
  | { kind: 'error'; message: string };

export interface Summary {
  puzzles: number;
  cards: number;
  days: number;
  atualizadoEm?: string;
}

export type ErrorKind = 'auth' | 'forbidden' | 'ratelimit' | 'notfound' | 'network' | 'conflict' | 'invalid' | 'default-branch' | 'input' | 'storage' | 'other';

export class SyncError extends Error {
  constructor(
    message: string,
    readonly kind: ErrorKind,
  ) {
    super(message);
    this.name = 'SyncError';
  }
  /** Erros passageiros: a alteração continua pendente e há nova tentativa sozinha. */
  get retryable(): boolean {
    return this.kind === 'network' || this.kind === 'ratelimit' || this.kind === 'conflict';
  }
}

export const MESSAGES = {
  auth: 'Token inválido ou expirado. Gere outro e conecte de novo.',
  forbidden: 'O token não tem permissão de escrita neste repositório (Contents: Read and write).',
  ratelimit: 'Limite de uso da API do GitHub atingido. Tento de novo mais tarde.',
  notfound: 'Repositório não encontrado ou sem acesso com este token.',
  network: 'Sem conexão. Tento de novo depois.',
  conflict: 'O arquivo mudou no GitHub durante o envio. Tento de novo depois.',
  invalid: 'O dados.json do GitHub não é um progresso válido do Sofía. Nada foi alterado.',
  storage: 'Sem espaço neste aparelho para guardar a cópia de segurança. Nada foi substituído.',
} as const;

export const defaultBranchMessage = (branch: string) => `A branch "${branch}" é a padrão do repositório (a que publica o site). Use outra, por exemplo "${DEFAULT_BRANCH}".`;

// ---------- Texto ↔ Base64 (UTF-8, sem quebrar acentos) ----------

export function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// ---------- Comparação de estados ----------

/** JSON com as chaves em ordem: dois estados iguais geram o mesmo texto. */
export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

export function sameData(a: AppState, b: AppState): boolean {
  return stableStringify(a) === stableStringify(b);
}

/** O aparelho tem progresso de verdade? (Ajustes e a apresentação inicial não contam.) */
export function hasData(s: AppState): boolean {
  const n = (o: object) => Object.keys(o).length > 0;
  return (
    n(s.openingCards) ||
    n(s.puzzles) ||
    n(s.activity) ||
    n(s.trails) ||
    n(s.endgames) ||
    n(s.achievements) ||
    n(s.masters.quiz) ||
    n(s.games.progress) ||
    s.favorites.length > 0 ||
    s.games.favorites.length > 0 ||
    s.customOpenings.length > 0 ||
    s.rating.games > 0
  );
}

export function summarize(s: AppState, atualizadoEm?: string): Summary {
  return { puzzles: Object.keys(s.puzzles).length, cards: Object.keys(s.openingCards).length, days: Object.keys(s.activity).length, atualizadoEm };
}

/** Lê o dados.json com a mesma validação da importação. */
export function parseRemote(text: string): { state: AppState; atualizadoEm?: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SyncError(MESSAGES.invalid, 'invalid');
  }
  try {
    const { state } = inspectState(raw);
    const at = (raw as { atualizadoEm?: unknown }).atualizadoEm;
    return { state, atualizadoEm: typeof at === 'string' && !Number.isNaN(Date.parse(at)) ? at : undefined };
  } catch {
    throw new SyncError(MESSAGES.invalid, 'invalid');
  }
}

export const REPO_RE = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/;
export const BRANCH_RE = /^(?!\/|.*\/\/|.*\.\.|.*\/$|.*\.lock$)[A-Za-z0-9._/-]{1,100}$/;

/** "usuario/repositorio" a partir de um site em usuario.github.io/repositorio. */
export function repoFromLocation(hostname: string, pathname: string): string | undefined {
  const m = /^([a-z0-9-]+)\.github\.io$/i.exec(hostname);
  if (!m) return undefined;
  const first = pathname.split('/').filter(Boolean)[0];
  return first ? `${m[1]}/${first}` : `${m[1]}/${m[1]}.github.io`;
}

// ---------- Cliente da API REST do GitHub ----------

export interface Remote {
  sha: string;
  text: string;
}

export class GitHubClient {
  constructor(
    private readonly fetchFn: typeof fetch,
    readonly repo: string,
    readonly branch: string,
    private readonly token: string,
  ) {}

  private async req(path: string, init: RequestInit & { accept?: string } = {}): Promise<Response> {
    const { accept, ...rest } = init;
    try {
      return await this.fetchFn(`${API}${path}`, {
        ...rest,
        cache: 'no-store',
        headers: {
          Accept: accept ?? 'application/vnd.github+json',
          Authorization: `Bearer ${this.token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        },
      });
    } catch {
      throw new SyncError(MESSAGES.network, 'network');
    }
  }

  /** Converte a resposta de erro numa mensagem curta. */
  static failure(res: Response): SyncError {
    if (res.status === 401) return new SyncError(MESSAGES.auth, 'auth');
    if (res.status === 403 || res.status === 429) {
      if (res.status === 429 || res.headers.get('x-ratelimit-remaining') === '0') return new SyncError(MESSAGES.ratelimit, 'ratelimit');
      return new SyncError(MESSAGES.forbidden, 'forbidden');
    }
    if (res.status === 404) return new SyncError(MESSAGES.notfound, 'notfound');
    if (res.status === 409 || res.status === 422) return new SyncError(MESSAGES.conflict, 'conflict');
    if (res.status >= 500) return new SyncError(MESSAGES.network, 'network');
    return new SyncError(`O GitHub respondeu com erro ${res.status}.`, 'other');
  }

  private get repoPath(): string {
    const [owner, name] = this.repo.split('/');
    return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  }

  async repoInfo(): Promise<{ private: boolean; defaultBranch: string }> {
    const res = await this.req(this.repoPath);
    if (!res.ok) throw GitHubClient.failure(res);
    const data = (await res.json()) as { private?: unknown; default_branch?: unknown };
    return { private: data.private === true, defaultBranch: typeof data.default_branch === 'string' ? data.default_branch : 'main' };
  }

  /** Cria a branch de dados a partir da branch padrão, se ela ainda não existir. */
  async ensureBranch(defaultBranch: string): Promise<'exists' | 'created'> {
    const ref = (b: string) => `${this.repoPath}/git/ref/heads/${b.split('/').map(encodeURIComponent).join('/')}`;
    const has = await this.req(ref(this.branch));
    if (has.ok) return 'exists';
    if (has.status !== 404) throw GitHubClient.failure(has);
    const base = await this.req(ref(defaultBranch));
    if (!base.ok) throw GitHubClient.failure(base);
    const { object } = (await base.json()) as { object: { sha: string } };
    const made = await this.req(`${this.repoPath}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${this.branch}`, sha: object.sha }) });
    // 422 aqui = a branch foi criada por outro aparelho no meio do caminho: tudo bem.
    if (!made.ok && made.status !== 422) throw GitHubClient.failure(made);
    return 'created';
  }

  private contentsPath(): string {
    return `${this.repoPath}/contents/${SYNC_FILE}?ref=${encodeURIComponent(this.branch)}`;
  }

  /** O dados.json da branch, ou undefined se ainda não existe. */
  async get(): Promise<Remote | undefined> {
    const res = await this.req(this.contentsPath());
    if (res.status === 404) return undefined;
    if (!res.ok) throw GitHubClient.failure(res);
    const data = (await res.json()) as { sha: string; content?: string; encoding?: string; size?: number };
    if (data.content && data.encoding === 'base64' && (data.size ?? 0) <= RAW_LIMIT) return { sha: data.sha, text: fromBase64(data.content) };
    // Arquivo acima de 1 MB: o GitHub não manda o conteúdo; pede o arquivo cru.
    const raw = await this.req(this.contentsPath(), { accept: 'application/vnd.github.raw' });
    if (!raw.ok) throw GitHubClient.failure(raw);
    return { sha: data.sha, text: await raw.text() };
  }

  /** Grava o dados.json e devolve o sha novo. Sem sha = arquivo novo. */
  async put(text: string, sha: string | undefined, opts: { keepalive?: boolean } = {}): Promise<string> {
    const body = JSON.stringify({ message: `Sofía: progresso atualizado (${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC)`, content: toBase64(text), branch: this.branch, ...(sha ? { sha } : {}) });
    const res = await this.req(`${this.repoPath}/contents/${SYNC_FILE}`, { method: 'PUT', body, keepalive: !!opts.keepalive && body.length < 60000 });
    if (!res.ok) throw GitHubClient.failure(res);
    const data = (await res.json()) as { content: { sha: string } };
    return data.content.sha;
  }
}

// ---------- Motor ----------

export interface SyncHost {
  /** Estado atual do app. */
  get(): AppState;
  /** Troca o estado inteiro (versão do GitHub ou cópia restaurada). */
  replace(next: AppState): void;
  /** Conteúdo no formato da exportação do app (sem o "atualizadoEm"). */
  exportObject(): Record<string, unknown>;
}

export interface SyncDeps {
  fetch: typeof fetch;
  kv: KeyValueStore;
  host: SyncHost;
  now?: () => Date;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

export class Sync {
  status: SyncStatus = { kind: 'off' };
  private listeners = new Set<(s: SyncStatus) => void>();
  private remoteListeners = new Set<() => void>();
  private running: Promise<void> | undefined;
  private again = false;
  /** Aumenta a cada alteração local: uma alteração no meio de um envio continua pendente. */
  private seq = 0;
  /** true enquanto o próprio motor troca o estado (não conta como alteração local). */
  private applying = false;
  private debounce: unknown;
  private retry: unknown;
  private choice: { remote: Remote; state: AppState; atualizadoEm?: string } | undefined;
  private readonly now: () => Date;
  private readonly setTimer: (fn: () => void, ms: number) => unknown;
  private readonly clearTimer: (id: unknown) => void;

  constructor(private readonly deps: SyncDeps) {
    this.now = deps.now ?? (() => new Date());
    this.setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = deps.clearTimer ?? ((id) => clearTimeout(id as ReturnType<typeof setTimeout>));
    if (this.config && this.token) this.setStatus(this.meta.lastError ? { kind: 'error', message: this.meta.lastError } : this.meta.pending ? { kind: 'pending' } : { kind: 'idle' });
  }

  // ----- armazenamento local -----

  private read<T>(key: string): T | undefined {
    try {
      const text = this.deps.kv.getItem(key);
      return text ? (JSON.parse(text) as T) : undefined;
    } catch {
      return undefined;
    }
  }

  private write(key: string, value: unknown): boolean {
    try {
      this.deps.kv.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  get config(): SyncConfig | undefined {
    return this.read<SyncConfig>(CONFIG_KEY);
  }

  private get token(): string | undefined {
    try {
      return this.deps.kv.getItem(TOKEN_KEY) ?? undefined;
    } catch {
      return undefined;
    }
  }

  get meta(): SyncMeta {
    return this.read<SyncMeta>(META_KEY) ?? { pending: false };
  }

  private setMeta(patch: Partial<SyncMeta>): SyncMeta {
    const next = { ...this.meta, ...patch };
    for (const k of Object.keys(next) as (keyof SyncMeta)[]) if (next[k] === undefined) delete next[k];
    this.write(META_KEY, next);
    return next;
  }

  private client(): GitHubClient {
    const c = this.config;
    const token = this.token;
    if (!c || !token) throw new SyncError('Sincronização desconectada.', 'input');
    return new GitHubClient(this.deps.fetch, c.repo, c.branch, token);
  }

  // ----- cópias de segurança -----

  copies(): SyncCopy[] {
    return this.read<SyncCopy[]>(COPIES_KEY) ?? [];
  }

  /** Guarda uma versão antes de ela ser substituída. Sem espaço = erro (e nada é substituído). */
  saveCopy(state: AppState, origem: SyncCopy['origem'], motivo: string): void {
    const at = this.now().toISOString();
    let list = [{ id: `${at}-${Math.random().toString(36).slice(2, 8)}`, savedAt: at, origem, motivo, state }, ...this.copies()].slice(0, MAX_COPIES);
    // Se não couber, descarta as mais antigas; a nova precisa ficar.
    while (list.length > 0) {
      if (this.write(COPIES_KEY, list)) return;
      if (list.length === 1) break;
      list = list.slice(0, -1);
    }
    throw new SyncError(MESSAGES.storage, 'storage');
  }

  /** Volta para uma cópia. A versão em uso vira cópia antes, e a restaurada é enviada ao GitHub. */
  restoreCopy(id: string): boolean {
    const copy = this.copies().find((c) => c.id === id);
    if (!copy) return false;
    const state = inspectState(copy.state).state;
    this.saveCopy(this.deps.host.get(), 'aparelho', 'antes de restaurar uma cópia');
    // Restaurar é uma alteração local: entra como pendente e vai para o GitHub.
    this.deps.host.replace(state);
    return true;
  }

  // ----- estado observável -----

  onStatus(fn: (s: SyncStatus) => void): () => void {
    this.listeners.add(fn);
    fn(this.status);
    return () => this.listeners.delete(fn);
  }

  /** Chamado depois que uma versão vinda do GitHub foi aplicada (para redesenhar a tela). */
  onRemoteApplied(fn: () => void): () => void {
    this.remoteListeners.add(fn);
    return () => this.remoteListeners.delete(fn);
  }

  private setStatus(s: SyncStatus): void {
    this.status = s;
    this.listeners.forEach((fn) => fn(s));
  }

  private settle(): void {
    if (this.choice) return;
    this.setStatus(this.meta.pending ? { kind: 'pending' } : { kind: 'idle' });
  }

  private fail(err: unknown): void {
    const e = err instanceof SyncError ? err : new SyncError(err instanceof Error ? err.message : String(err), 'other');
    this.setMeta({ lastError: e.message });
    this.setStatus({ kind: 'error', message: e.message });
    if (e.retryable) {
      this.clearTimer(this.retry);
      this.retry = this.setTimer(() => void this.syncNow(), RETRY_MS);
    }
  }

  // ----- alterações locais -----

  /** Toda gravação do progresso passa por aqui. */
  noteLocalChange(): void {
    if (this.applying || !this.config) return;
    this.seq++;
    this.setMeta({ pending: true, localChangedAt: this.now().toISOString() });
    if (this.status.kind !== 'syncing' && this.status.kind !== 'choice' && this.status.kind !== 'error') this.setStatus({ kind: 'pending' });
    this.clearTimer(this.debounce);
    this.debounce = this.setTimer(() => void this.syncNow(), DEBOUNCE_MS);
  }

  private apply(state: AppState): void {
    this.applying = true;
    try {
      this.deps.host.replace(state);
    } finally {
      this.applying = false;
    }
  }

  /** Aplica a versão do GitHub, guardando antes a deste aparelho (se for diferente). */
  private applyRemote(remote: Remote, parsed: { state: AppState; atualizadoEm?: string }, motivo: string): void {
    const local = this.deps.host.get();
    if (!sameData(local, parsed.state)) this.saveCopy(local, 'aparelho', motivo);
    this.apply(parsed.state);
    this.setMeta({ sha: remote.sha, pending: false, localChangedAt: parsed.atualizadoEm, lastSyncAt: this.now().toISOString(), lastError: undefined, awaitingChoice: undefined });
    this.remoteListeners.forEach((fn) => fn());
  }

  private document(atualizadoEm: string): string {
    return JSON.stringify({ ...this.deps.host.exportObject(), atualizadoEm }, null, 2);
  }

  private async push(client: GitHubClient, sha: string | undefined, keepalive = false): Promise<void> {
    const c = this.config;
    if (c && client.branch === c.defaultBranch) throw new SyncError(defaultBranchMessage(client.branch), 'default-branch');
    const seq = this.seq;
    const at = this.meta.localChangedAt ?? this.now().toISOString();
    const newSha = await client.put(this.document(at), sha, { keepalive });
    const stillSame = this.seq === seq;
    this.setMeta({ sha: newSha, pending: !stillSame, localChangedAt: at, lastSyncAt: this.now().toISOString(), lastError: undefined });
    // Algo mudou durante o envio: vai no próximo.
    if (!stillSame) this.again = true;
  }

  // ----- ciclo de sincronização -----

  /** Busca e envia o que for preciso. Chamadas simultâneas viram uma só (com mais uma volta no fim). */
  syncNow(opts: { keepalive?: boolean } = {}): Promise<void> {
    if (!this.config || !this.token) return Promise.resolve();
    if (this.choice) return Promise.resolve();
    this.clearTimer(this.debounce);
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = (async () => {
      do {
        this.again = false;
        try {
          await this.cycle(false, !!opts.keepalive);
        } catch (err) {
          this.fail(err);
          break;
        }
      } while (this.again);
    })().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  private async cycle(retried: boolean, keepalive: boolean): Promise<void> {
    const client = this.client();
    this.setStatus({ kind: 'syncing' });
    const remote = await client.get();
    const meta = this.meta;
    if (meta.awaitingChoice) {
      if (!remote) {
        this.setMeta({ awaitingChoice: undefined });
        await this.push(client, undefined, keepalive);
      } else {
        const parsed = parseRemote(remote.text);
        this.askChoice(remote, parsed);
        return;
      }
    } else if (!remote) {
      // GitHub vazio (ou arquivo apagado): envia o que há neste aparelho.
      await this.push(client, undefined, keepalive);
    } else if (remote.sha !== meta.sha) {
      const parsed = parseRemote(remote.text);
      if (!meta.pending) {
        this.applyRemote(remote, parsed, 'substituída pela versão do GitHub');
      } else {
        // Os dois lados mudaram: vence o "atualizadoEm" mais recente; a outra vira cópia.
        const remoteAt = Date.parse(parsed.atualizadoEm ?? '') || 0;
        const localAt = Date.parse(meta.localChangedAt ?? '') || 0;
        if (remoteAt > localAt) this.applyRemote(remote, parsed, 'conflito: a versão do GitHub era mais recente');
        else {
          if (!sameData(this.deps.host.get(), parsed.state)) this.saveCopy(parsed.state, 'github', 'conflito: a versão deste aparelho era mais recente');
          await this.pushRetrying(client, remote.sha, retried, keepalive);
        }
      }
    } else if (meta.pending) {
      await this.pushRetrying(client, remote.sha, retried, keepalive);
    } else {
      this.setMeta({ lastSyncAt: this.now().toISOString(), lastError: undefined });
    }
    this.settle();
  }

  private async pushRetrying(client: GitHubClient, sha: string, retried: boolean, keepalive: boolean): Promise<void> {
    try {
      await this.push(client, sha, keepalive);
    } catch (err) {
      // sha desatualizado (409/422): busca de novo e repete uma vez.
      if (err instanceof SyncError && err.kind === 'conflict' && !retried) return this.cycle(true, keepalive);
      throw err;
    }
  }

  private askChoice(remote: Remote, parsed: { state: AppState; atualizadoEm?: string }): void {
    this.choice = { remote, ...parsed };
    this.setMeta({ awaitingChoice: true });
    this.setStatus({ kind: 'choice', remote: summarize(parsed.state, parsed.atualizadoEm), local: summarize(this.deps.host.get(), this.meta.localChangedAt) });
  }

  // ----- conectar, escolher, desconectar -----

  /** Valida o acesso, prepara a branch e decide o que fazer com os dados dos dois lados. */
  async connect(input: { repo: string; branch: string; token: string }): Promise<SyncStatus> {
    const repo = input.repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    const branch = input.branch.trim() || DEFAULT_BRANCH;
    const token = input.token.trim();
    if (!REPO_RE.test(repo)) throw new SyncError('Repositório no formato usuario/repositorio.', 'input');
    if (!BRANCH_RE.test(branch)) throw new SyncError('Nome de branch inválido.', 'input');
    if (!token) throw new SyncError('Cole o token de acesso.', 'input');
    const client = new GitHubClient(this.deps.fetch, repo, branch, token);
    const info = await client.repoInfo();
    if (branch === info.defaultBranch) throw new SyncError(defaultBranchMessage(branch), 'default-branch');
    await client.ensureBranch(info.defaultBranch);

    this.choice = undefined;
    const now = this.now().toISOString();
    if (!this.writeRaw(TOKEN_KEY, token)) throw new SyncError(MESSAGES.storage, 'storage');
    this.write(CONFIG_KEY, { repo, branch, defaultBranch: info.defaultBranch, private: info.private, connectedAt: now } satisfies SyncConfig);
    this.write(META_KEY, { pending: false } satisfies SyncMeta);
    this.setStatus({ kind: 'syncing' });
    try {
      const remote = await client.get();
      const local = this.deps.host.get();
      if (!remote) {
        this.setMeta({ localChangedAt: now });
        await this.push(client, undefined);
      } else {
        const parsed = parseRemote(remote.text);
        if (!hasData(local)) this.applyRemote(remote, parsed, 'aparelho sem progresso, recuperado do GitHub');
        else if (sameData(local, parsed.state)) this.setMeta({ sha: remote.sha, pending: false, localChangedAt: parsed.atualizadoEm, lastSyncAt: now });
        else {
          this.askChoice(remote, parsed);
          return this.status;
        }
      }
      this.settle();
    } catch (err) {
      this.fail(err);
    }
    return this.status;
  }

  /** O token é guardado como texto puro (sem aspas de JSON). */
  private writeRaw(key: string, value: string): boolean {
    try {
      this.deps.kv.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  /** Resposta à pergunta "qual versão manter". */
  async resolveChoice(keep: 'github' | 'local'): Promise<void> {
    const choice = this.choice;
    if (!choice) return;
    try {
      if (keep === 'github') {
        this.applyRemote(choice.remote, choice, 'você escolheu os dados do GitHub');
        this.choice = undefined;
      } else {
        this.saveCopy(choice.state, 'github', 'você escolheu os dados deste aparelho');
        this.choice = undefined;
        this.setMeta({ awaitingChoice: undefined, pending: true, localChangedAt: this.now().toISOString() });
        await this.pushRetrying(this.client(), choice.remote.sha, false, false);
      }
      this.settle();
    } catch (err) {
      this.fail(err);
    }
  }

  /** Esquece o token e a configuração. Os dados deste aparelho e as cópias continuam. */
  disconnect(): void {
    this.clearTimer(this.debounce);
    this.clearTimer(this.retry);
    this.choice = undefined;
    for (const k of [TOKEN_KEY, CONFIG_KEY, META_KEY]) {
      try {
        this.deps.kv.removeItem(k);
      } catch {
        /* armazenamento indisponível */
      }
    }
    this.setStatus({ kind: 'off' });
  }
}
