import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { closestMasters, ERAS, initials, suggestTrail, quizPosition, scoreAnswers, STYLES, styleOf, type Master, type StyleQuestion } from '../src/core/masters';
import { parsePgn } from '../src/core/openings';
import { THEMES } from '../src/core/puzzles';

const dir = new URL('../data/masters/', import.meta.url);
const masters = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, m: JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as Master }));
const quiz = JSON.parse(readFileSync(new URL('../data/style-quiz.json', import.meta.url), 'utf8')) as { questions: StyleQuestion[] };

describe('dados dos mestres', () => {
  it('tem 60+ mestres, incluindo os pedidos', () => {
    expect(masters.length).toBeGreaterThanOrEqual(60);
    expect(new Set(masters.map((x) => x.m.slug)).size).toBe(masters.length);
    const slugs = masters.map((x) => x.m.slug);
    for (const s of ['morphy', 'steinitz', 'capablanca', 'tal', 'fischer', 'kasparov', 'carlsen', 'gukesh', 'judit-polgar', 'vera-menchik', 'mequinho', 'rafael-leitao', 'supi', 'philidor', 'staunton', 'anderssen', 'reti', 'nimzowitsch', 'euwe', 'ju-wenjun', 'chiburdanidze', 'xie-jun', 'praggnanandhaa', 'erigaisi', 'abdusattorov', 'vescovi']) expect(slugs).toContain(s);
  });

  for (const { f, m } of masters) {
    it(`${f}: campos, aberturas, temas, partidas e quiz`, () => {
      expect(m.slug).toBe(f.replace('.json', ''));
      expect(STYLES).toContain(m.style);
      expect(m.traits).toHaveLength(3);
      expect(m.summary).toHaveLength(3);
      expect(m.lesson.title && m.lesson.text).toBeTruthy();
      expect(m.born).toBeGreaterThan(1700);
      expect(ERAS.map(([e]) => e)).toContain(m.era);
      if (m.died) expect(m.died).toBeGreaterThan(m.born);
      for (const o of m.openings) expect(existsSync(new URL(`../data/openings/${o.id}.json`, import.meta.url)), o.id).toBe(true);
      expect(m.themes.length).toBeGreaterThan(0);
      for (const th of m.themes) expect(THEMES as readonly string[]).toContain(th);
      for (const g of m.games) {
        const chess = new Chess();
        for (const mv of parsePgn(g.pgn)) chess.move(mv.san); // lança se ilegal
        if (/#/.test(g.pgn.split(/\s+/).filter((x) => !/^\d/.test(x)).pop() ?? '')) expect(chess.isCheckmate()).toBe(true);
      }
      expect(m.quiz).toHaveLength(3);
      for (const q of m.quiz) {
        expect(q.options[q.answer]).toBeTruthy();
        if (q.type === 'position') {
          const g = m.games.find((x) => x.id === q.game)!;
          expect(g, q.game).toBeTruthy();
          const pos = quizPosition(g, q.moveNo, q.color);
          expect(q.options[q.answer]).toBe(pos.san);
          for (const opt of q.options) new Chess(pos.fen).move(opt); // todas as opções são legais
        }
      }
    });
  }
});

describe('mestres e a coleção de partidas', () => {
  const index = JSON.parse(readFileSync(new URL('../data/games/index.json', import.meta.url), 'utf8')) as { masters: string[] }[];
  // Sem partida clássica decisiva na base de origem (ver docs/decisoes.md).
  const POUCAS: Record<string, number> = { supi: 0, erigaisi: 2, mekhitarian: 2 };
  for (const { m } of masters) {
    it(`${m.slug}: 3 ou mais partidas comentadas`, () => {
      const n = m.games.length + index.filter((g) => g.masters.includes(m.slug)).length;
      expect(n).toBeGreaterThanOrEqual(POUCAS[m.slug] ?? 3);
    });
  }
});

describe('Descubra seu estilo', () => {
  const all = masters.map((x) => x.m);
  it('tem de 15 a 20 perguntas', () => {
    expect(quiz.questions.length).toBeGreaterThanOrEqual(15);
    expect(quiz.questions.length).toBeLessThanOrEqual(20);
  });

  it('respostas táticas levam a um mestre tático', () => {
    const answers = quiz.questions.map((q) => {
      let best = 0;
      q.options.forEach((o, i) => ((o.score.tatico ?? 0) > (q.options[best].score.tatico ?? 0) ? (best = i) : 0));
      return best;
    });
    const p = scoreAnswers(quiz.questions, answers);
    expect(styleOf(p)).toBe('Tático');
    expect(closestMasters(p, all, 3).map((m) => m.style)).toContain('Tático');
  });

  it('respostas posicionais levam a um mestre posicional', () => {
    const answers = quiz.questions.map((q) => {
      let best = 0;
      q.options.forEach((o, i) => ((o.score.posicional ?? 0) > (q.options[best].score.posicional ?? 0) ? (best = i) : 0));
      return best;
    });
    const p = scoreAnswers(quiz.questions, answers);
    expect(styleOf(p)).toBe('Posicional');
    expect(closestMasters(p, all, 1)[0].profile.posicional).toBe(3);
  });

  it('perfil equilibrado é Universal', () => {
    expect(styleOf({ tatico: 5, posicional: 5, dinamico: 5, pratico: 5 })).toBe('Universal');
    expect(styleOf({ tatico: 0, posicional: 0, dinamico: 0, pratico: 0 })).toBe('Universal');
  });

  it('iniciais para o avatar', () => {
    expect(initials('Henrique Mecking (Mequinho)')).toBe('HM');
    expect(initials('Tal')).toBe('T');
  });

  it('sugere uma trilha conforme estilo e nível', () => {
    expect(suggestTrail('Tático', 'iniciante').id).toBe('iniciante-30');
    expect(suggestTrail('Tático', 'intermediario').id).toBe('taticas-por-tema');
    expect(suggestTrail('Posicional', 'intermediario').id).toBe('repertorio-d4');
    expect(suggestTrail('Defensivo/Prático', 'avancado').id).toBe('finais-essenciais');
    expect(suggestTrail('Dinâmico', 'avancado').id).toBe('intermediario-60');
    const trails = JSON.parse(readFileSync(new URL('../data/trails.json', import.meta.url), 'utf8')) as { trails: { id: string }[] };
    for (const st of STYLES) for (const lv of ['iniciante', 'intermediario', 'avancado'] as const) expect(trails.trails.map((t) => t.id)).toContain(suggestTrail(st, lv).id);
  });
});
