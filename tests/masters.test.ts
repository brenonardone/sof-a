import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { closestMasters, initials, quizPosition, scoreAnswers, STYLES, styleOf, type Master, type StyleQuestion } from '../src/core/masters';
import { parsePgn } from '../src/core/openings';
import { THEMES } from '../src/core/puzzles';

const dir = new URL('../data/masters/', import.meta.url);
const masters = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, m: JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as Master }));
const quiz = JSON.parse(readFileSync(new URL('../data/style-quiz.json', import.meta.url), 'utf8')) as { questions: StyleQuestion[] };

describe('dados dos mestres', () => {
  it('tem 20+ mestres, incluindo os pedidos', () => {
    expect(masters.length).toBeGreaterThanOrEqual(20);
    const slugs = masters.map((x) => x.m.slug);
    for (const s of ['morphy', 'steinitz', 'capablanca', 'tal', 'fischer', 'kasparov', 'carlsen', 'gukesh', 'judit-polgar', 'vera-menchik', 'mequinho', 'rafael-leitao', 'supi']) expect(slugs).toContain(s);
  });

  for (const { f, m } of masters) {
    it(`${f}: campos, aberturas, temas, partidas e quiz`, () => {
      expect(m.slug).toBe(f.replace('.json', ''));
      expect(STYLES).toContain(m.style);
      expect(m.traits).toHaveLength(3);
      expect(m.summary).toHaveLength(3);
      expect(m.lesson.title && m.lesson.text).toBeTruthy();
      expect(m.born).toBeGreaterThan(1800);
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

describe('Descubra seu estilo', () => {
  const all = masters.map((x) => x.m);
  it('tem de 8 a 10 perguntas', () => {
    expect(quiz.questions.length).toBeGreaterThanOrEqual(8);
    expect(quiz.questions.length).toBeLessThanOrEqual(10);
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
});
