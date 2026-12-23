/** Seção "Sincronização" dos Ajustes: conectar ao GitHub, status, escolha de versão e cópias de segurança. */
import { h } from '../ui/dom';
import { icon } from '../ui/icons';
import { announce } from '../ui/announce';
import { confirmAction } from '../ui/confirm';
import { toast } from '../ui/toast';
import { getSync } from '../sync-runtime';
import { DEFAULT_BRANCH, SyncError, repoFromLocation, type Summary, type SyncStatus } from '../core/sync';

const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');
const dateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '');

export function statusText(s: SyncStatus, lastSyncAt?: string, pending?: boolean): string {
  switch (s.kind) {
    case 'idle':
      return lastSyncAt ? `Em dia, última sincronização às ${time(lastSyncAt)}.` : 'Em dia.';
    case 'pending':
      return 'Aguardando envio.';
    case 'syncing':
      return 'Sincronizando…';
    case 'choice':
      return 'Escolha qual versão manter.';
    case 'error':
      return pending ? `${s.message} Suas alterações estão guardadas neste aparelho.` : s.message;
    default:
      return 'Desconectado.';
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const summaryText = (x: Summary) =>
  `${plural(x.puzzles, 'puzzle', 'puzzles')}, ${plural(x.cards, 'posição', 'posições')} de abertura, ${plural(x.days, 'dia', 'dias')} de estudo${x.atualizadoEm ? ` (alterado em ${dateTime(x.atualizadoEm)})` : ''}`;

/** Conteúdo da seção. Devolve o elemento e a função de limpeza. */
export function syncSection(): { el: HTMLElement; destroy: () => void } {
  const sync = getSync();
  const box = h('div', { class: 'setting sync' });
  let busy = false;

  const field = (id: string, label: string, input: HTMLInputElement, hint?: string) =>
    h('div', { class: 'field' }, h('label', { for: id }, label), input, hint ? h('small', { class: 'muted', id: `${id}-hint` }, hint) : null);

  function connectForm(message?: string): HTMLElement[] {
    const repo = h('input', { type: 'text', id: 'sync-repo', autocomplete: 'off', spellcheck: false, placeholder: 'usuario/repositorio', value: repoFromLocation(location.hostname, location.pathname) ?? '', 'aria-describedby': 'sync-repo-hint' });
    const branch = h('input', { type: 'text', id: 'sync-branch', autocomplete: 'off', spellcheck: false, value: DEFAULT_BRANCH, 'aria-describedby': 'sync-branch-hint' });
    const token = h('input', { type: 'password', id: 'sync-token', autocomplete: 'off', spellcheck: false, placeholder: 'github_pat_…' });
    const out = h('p', { class: 'field-error', role: 'alert' }, message ?? '');
    const btn = h('button', { type: 'button', class: 'btn' }, icon('upload', 18), 'Conectar');
    btn.onclick = async () => {
      if (busy) return;
      busy = true;
      btn.disabled = true;
      out.textContent = '';
      announce('Conectando ao GitHub…');
      try {
        const st = await sync.connect({ repo: repo.value, branch: branch.value, token: token.value });
        token.value = '';
        paint();
        if (st.kind === 'idle') toast('Sincronização conectada.');
      } catch (err) {
        out.textContent = err instanceof SyncError ? err.message : 'Não foi possível conectar.';
        (err instanceof SyncError && err.kind === 'default-branch' ? branch : token).focus();
      } finally {
        busy = false;
        btn.disabled = false;
      }
    };
    return [
      h('p', {}, 'Guarde o progresso num arquivo dados.json num repositório seu do GitHub. Assim nada se perde ao limpar o navegador ou trocar de aparelho.'),
      h('div', { class: 'sync-fields' }, field('sync-repo', 'Repositório', repo, 'No formato usuario/repositorio.'), field('sync-branch', 'Branch', branch, 'Nunca a branch que publica o site. Se não existir, ela é criada.')),
      field('sync-token', 'Token de acesso', token),
      h(
        'details',
        { class: 'disclosure sync-help' },
        h('summary', {}, 'Como criar o token'),
        h(
          'ol',
          { class: 'small' },
          h('li', {}, 'No github.com, abra Settings › Developer settings › Fine-grained tokens › Generate new token.'),
          h('li', {}, 'Em Repository access, escolha "Only select repositories" e marque só este repositório.'),
          h('li', {}, 'Em Repository permissions, dê "Contents: Read and write". Nada mais é necessário.'),
          h('li', {}, 'Copie o token e cole aqui. Ele fica só neste aparelho: não vai para o backup nem para o GitHub.'),
        ),
      ),
      out,
      h('div', { class: 'btn-row' }, btn),
    ];
  }

  function choicePanel(s: Extract<SyncStatus, { kind: 'choice' }>): HTMLElement {
    const pick = async (keep: 'github' | 'local') => {
      await sync.resolveChoice(keep);
      paint();
      announce(keep === 'github' ? 'Usando os dados do GitHub.' : 'Dados deste aparelho enviados.');
    };
    return h(
      'div',
      { class: 'sync-choice', role: 'group', 'aria-labelledby': 'sync-choice-h' },
      h('h3', { id: 'sync-choice-h', class: 'row-title' }, 'Este aparelho e o GitHub têm progressos diferentes'),
      h('p', { class: 'small' }, 'Escolha qual manter. A outra versão fica guardada nas cópias de segurança abaixo.'),
      h('dl', { class: 'sync-compare small' }, h('dt', {}, 'GitHub'), h('dd', {}, summaryText(s.remote)), h('dt', {}, 'Este aparelho'), h('dd', {}, summaryText(s.local))),
      h(
        'div',
        { class: 'btn-row' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => void pick('github') }, 'Usar os do GitHub'),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => void pick('local') }, 'Enviar os deste aparelho'),
      ),
    );
  }

  function connected(): HTMLElement[] {
    const c = sync.config!;
    const meta = sync.meta;
    const s = sync.status;
    const statusEl = h('p', { class: `sync-status sync-${s.kind}`, role: 'status' }, statusText(s, meta.lastSyncAt, meta.pending));
    return [
      h('dl', { class: 'about' }, h('dt', {}, 'Repositório'), h('dd', {}, h('a', { href: `https://github.com/${c.repo}/blob/${encodeURIComponent(c.branch)}/dados.json`, rel: 'noopener' }, c.repo)), h('dt', {}, 'Branch'), h('dd', {}, c.branch)),
      c.private ? null : h('p', { class: 'feedback info sync-public' }, 'Este repositório é público: qualquer pessoa pode ver o seu progresso no github.com. Para manter os dados privados, use um repositório privado.'),
      s.kind === 'choice' ? choicePanel(s) : statusEl,
      h(
        'div',
        { class: 'btn-row' },
        h('button', { type: 'button', class: 'btn btn-ghost', disabled: s.kind === 'syncing' || s.kind === 'choice', onclick: () => void sync.syncNow() }, icon('refresh', 18), 'Sincronizar agora'),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-quiet',
            onclick: async () => {
              const ok = await confirmAction({ title: 'Desconectar do GitHub?', message: 'O token sai deste aparelho. Seu progresso continua aqui e no dados.json do GitHub.', confirm: 'Desconectar' });
              if (!ok) return;
              sync.disconnect();
              paint();
              announce('Sincronização desconectada.');
            },
          },
          'Desconectar',
        ),
      ),
    ].filter((x): x is HTMLElement => !!x);
  }

  function copiesList(): HTMLElement | null {
    const list = sync.copies();
    if (!list.length) return null;
    return h(
      'section',
      { class: 'sync-copies', 'aria-labelledby': 'sync-copies-h' },
      h('h3', { id: 'sync-copies-h', class: 'row-title' }, 'Cópias de segurança'),
      h('p', { class: 'muted small' }, `As últimas ${list.length} versões substituídas pela sincronização, guardadas só neste aparelho.`),
      h(
        'ul',
        { class: 'op-rows' },
        ...list.map((c) =>
          h(
            'li',
            {},
            h('span', {}, h('strong', { class: 'small' }, `${dateTime(c.savedAt)} · ${c.origem === 'github' ? 'versão do GitHub' : 'versão deste aparelho'}`), h('br'), h('span', { class: 'muted small' }, `${c.motivo}. ${summaryText({ puzzles: Object.keys(c.state.puzzles ?? {}).length, cards: Object.keys(c.state.openingCards ?? {}).length, days: Object.keys(c.state.activity ?? {}).length })}.`)),
            h(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost btn-sm',
                onclick: async () => {
                  const ok = await confirmAction({ title: 'Restaurar esta cópia?', message: 'O progresso atual vira uma cópia de segurança antes, e a versão restaurada é enviada ao GitHub.', confirm: 'Restaurar' });
                  if (!ok) return;
                  try {
                    sync.restoreCopy(c.id);
                    toast('Cópia restaurada.');
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Não foi possível restaurar.');
                  }
                  paint();
                },
              },
              'Restaurar',
            ),
          ),
        ),
      ),
    );
  }

  function paint(message?: string): void {
    const active = document.activeElement;
    const keepFocus = active && box.contains(active) ? active.id : '';
    box.replaceChildren(...(sync.config ? connected() : connectForm(message)), ...[copiesList()].filter((x): x is HTMLElement => !!x));
    if (keepFocus) document.getElementById(keepFocus)?.focus();
  }

  paint();
  // Atualiza o status sem recriar o formulário enquanto a pessoa digita.
  const off = sync.onStatus(() => {
    if (sync.config && !busy) paint();
  });
  return { el: box, destroy: off };
}
