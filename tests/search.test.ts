import { describe, expect, it } from 'vitest';
import { buildIndex, norm, search } from '../src/core/search';

const idx = buildIndex([
  { kind: 'abertura', title: 'Defesa Siciliana', sub: 'B20–B99 · pretas', href: '#/aberturas/siciliana/aprender' },
  { kind: 'variante', title: 'Najdorf: Ataque Inglês', sub: 'Defesa Siciliana', href: '#/aberturas/siciliana-najdorf/aprender?linha=x' },
  { kind: 'abertura', title: 'Siciliana Najdorf', sub: 'B90–B99', href: '#/aberturas/siciliana-najdorf/aprender' },
  { kind: 'mestre', title: 'Mikhail Tal', sub: 'União Soviética · Tático', href: '#/mestres/tal', extra: 'Sacrifícios' },
  { kind: 'tema', title: 'Garfo', sub: 'Mini-aula e puzzles', href: '#/taticas/fork/aula' },
  { kind: 'termo', title: 'Zugzwang', sub: 'Obrigação de jogar', href: '' },
  { kind: 'partida', title: 'Mikhail Tal x Bent Larsen', sub: '1965 · Bled', href: '#/partidas/tal-larsen-1965' },
]);

describe('busca global', () => {
  it('normaliza acentos, caixa e pontuação', () => {
    expect(norm('  Grünfeld,  Índia! ')).toBe('grunfeld india');
  });

  it('exige pelo menos 2 letras', () => {
    expect(search(idx, 'n')).toEqual([]);
  });

  it('aberturas vêm antes das variantes; título que começa com a busca vem antes', () => {
    const r = search(idx, 'najdorf');
    expect(r[0].title).toBe('Siciliana Najdorf');
    expect(r[1].kind).toBe('variante');
    const s = search(idx, 'siciliana');
    expect(s.slice(0, 2).map((x) => x.title)).toEqual(['Siciliana Najdorf', 'Defesa Siciliana']);
    expect(s.at(-1)!.kind).toBe('variante');
  });

  it('todas as palavras precisam aparecer, em qualquer campo', () => {
    expect(search(idx, 'tal larsen').map((x) => x.title)).toEqual(['Mikhail Tal x Bent Larsen']);
    expect(search(idx, 'tal sacrificios')[0].kind).toBe('mestre');
    expect(search(idx, 'tal najdorf')).toEqual([]);
  });

  it('encontra sem acento e respeita o limite', () => {
    expect(search(idx, 'zugzwang')[0].kind).toBe('termo');
    expect(search(idx, 'mikhail', 1)).toHaveLength(1);
  });
});
