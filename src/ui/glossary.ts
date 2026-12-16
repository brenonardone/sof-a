import { t } from '../i18n';
import { h } from './dom';
import { icon } from './icons';
import { openDialog } from './dialog';

interface Term {
  term: string;
  def: string;
}

export async function openGlossary(query = ''): Promise<void> {
  const terms = ((await import('../../data/glossary.json')).default as Term[]).slice().sort((a, b) => a.term.localeCompare(b.term, 'pt-BR'));
  const list = h('dl', { class: 'glossary' });
  const status = h('p', { role: 'status', class: 'muted small' });
  const input = h('input', { type: 'search', id: 'gloss-q', value: query, autocomplete: 'off' });
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const render = () => {
    const q = norm(input.value);
    const found = terms.filter((x) => !q || norm(x.term + ' ' + x.def).includes(q));
    list.replaceChildren(...found.flatMap((x) => [h('dt', {}, x.term), h('dd', {}, x.def)]));
    status.textContent = found.length ? '' : t('glossary.none');
  };
  input.addEventListener('input', render);
  render();
  openDialog(
    t('glossary.title'),
    h('div', {}, h('label', { for: 'gloss-q', class: 'sr-only' }, t('glossary.search')), h('div', { class: 'search' }, icon('search', 18), input), status, list),
  );
  input.focus();
}
