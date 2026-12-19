/** Busca global: um índice simples (sem dependências) sobre aberturas, mestres, partidas, temas, finais, trilhas e glossário. */
export type SearchKind = 'abertura' | 'variante' | 'mestre' | 'partida' | 'tema' | 'final' | 'trilha' | 'termo';

export interface SearchEntry {
  kind: SearchKind;
  title: string;
  /** Linha de apoio (ECO, país, ano…). */
  sub?: string;
  /** Link do app; nos termos do glossário, vazio (abre o glossário). */
  href: string;
  /** Texto extra pesquisável que não aparece no resultado. */
  extra?: string;
}

export const KIND_LABEL: Record<SearchKind, string> = {
  abertura: 'Abertura',
  variante: 'Variante',
  mestre: 'Mestre',
  partida: 'Partida',
  tema: 'Tema tático',
  final: 'Final',
  trilha: 'Trilha',
  termo: 'Glossário',
};

/** Peso de cada tipo no desempate: o que a pessoa mais procura vem antes. */
const KIND_RANK: Record<SearchKind, number> = { abertura: 0, mestre: 1, tema: 2, partida: 3, final: 4, trilha: 5, termo: 6, variante: 7 };

export const norm = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9. ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

interface Prepared extends SearchEntry {
  _title: string;
  _all: string;
}

export interface SearchIndex {
  entries: Prepared[];
}

export function buildIndex(entries: SearchEntry[]): SearchIndex {
  return { entries: entries.map((e) => ({ ...e, _title: norm(e.title), _all: norm([e.title, e.sub, e.extra].filter(Boolean).join(' ')) })) };
}

/**
 * Pontuação: título igual > título começa com a busca > palavra do título começa com a busca >
 * título contém > outro campo contém. Todas as palavras da busca precisam aparecer.
 */
function score(e: Prepared, q: string, words: string[]): number {
  if (!words.every((w) => e._all.includes(w))) return -1;
  // Variantes são muitas: ficam abaixo da abertura de mesmo nome.
  return Math.max(1, base(e, q, words) - (e.kind === 'variante' ? 25 : 0));
}

function base(e: Prepared, q: string, words: string[]): number {
  if (e._title === q) return 100;
  if (e._title.startsWith(q)) return 80;
  if (e._title.split(' ').some((w) => w.startsWith(q))) return 60;
  if (e._title.includes(q)) return 50;
  if (words.every((w) => e._title.includes(w))) return 40;
  return 10;
}

export function search(index: SearchIndex, query: string, limit = 20): SearchEntry[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const words = q.split(' ');
  return index.entries
    .map((e) => ({ e, s: score(e, q, words) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s || KIND_RANK[a.e.kind] - KIND_RANK[b.e.kind] || a.e.title.localeCompare(b.e.title, 'pt-BR'))
    .slice(0, limit)
    .map(({ e }) => ({ kind: e.kind, title: e.title, sub: e.sub, href: e.href, extra: e.extra }));
}
