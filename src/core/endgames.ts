import { Chess } from 'chess.js';
import data from '../../data/endgames.json';

/** Formato de data/endgames.json (documentado em docs/formato-partidas.md). */
export type EndgameGoal = 'mate' | 'promote' | 'capture' | 'stop' | 'draw';
export interface Endgame {
  id: string;
  name: string;
  fen: string;
  goal: EndgameGoal;
  maxMoves: number;
  /** Lado do usuário (padrão: o lado que joga primeiro no FEN). */
  side?: 'w' | 'b';
  idea: string;
  rule: string;
  hint: string;
}

export const GOAL_TEXT: Record<EndgameGoal, string> = {
  mate: 'Dê xeque-mate.',
  promote: 'Promova o peão sem perder a vantagem.',
  capture: 'Capture os peões do adversário mantendo a vantagem.',
  stop: 'Alcance o peão e capture-o antes que ele promova.',
  draw: 'Segure o empate.',
};

export function allEndgames(): Endgame[] {
  return data.endgames as Endgame[];
}

export function findEndgame(id: string): Endgame | undefined {
  return allEndgames().find((e) => e.id === id);
}

export function userSide(e: Endgame): 'w' | 'b' {
  return e.side ?? (e.fen.split(' ')[1] as 'w' | 'b');
}

/** Avaliação do motor do ponto de vista do usuário, em peões (mate = ±100). */
export function userEval(line: { cp?: number; mate?: number } | undefined, side: 'w' | 'b'): number {
  if (!line) return 0;
  const sign = side === 'w' ? 1 : -1;
  if (line.mate !== undefined) return line.mate === 0 ? 0 : sign * (line.mate > 0 ? 100 : -100);
  return sign * (line.cp ?? 0);
}

export type Outcome = { done: false } | { done: true; ok: boolean; message: string };

/**
 * Situação depois de um lance (do usuário ou do motor).
 * `evalUser` é a avaliação do ponto de vista do usuário (ou undefined, se ainda não houver).
 */
export function outcome(e: Endgame, fen: string, userMoves: number, evalUser: number | undefined, promoted = false): Outcome {
  const side = userSide(e);
  const chess = new Chess(fen);
  const toMove = chess.turn();
  if (chess.isCheckmate()) {
    const userWon = toMove !== side;
    return { done: true, ok: userWon, message: userWon ? 'Xeque-mate! Objetivo cumprido.' : 'Você levou mate.' };
  }
  const opp = side === 'w' ? 'b' : 'w';
  const oppPawns = chess.board().flat().filter((p) => p && p.color === opp && p.type === 'p').length;
  if (e.goal === 'stop' && oppPawns === 0) return { done: true, ok: true, message: 'Peão capturado! O rei chegou a tempo.' };
  if (chess.isDraw()) {
    return e.goal === 'draw'
      ? { done: true, ok: true, message: 'Empate! Você segurou a posição.' }
      : { done: true, ok: false, message: chess.isStalemate() ? 'Afogamento: o adversário ficou sem lances e a partida empatou.' : 'A posição empatou.' };
  }
  if (e.goal === 'draw' || e.goal === 'stop') {
    if (evalUser !== undefined && evalUser <= -3) return { done: true, ok: false, message: e.goal === 'stop' ? 'O peão escapou: agora ele vai promover.' : 'A defesa caiu: agora o adversário está ganhando.' };
    if (userMoves >= e.maxMoves) return { done: true, ok: true, message: `Você segurou ${e.maxMoves} lances: a posição continua empatada.` };
    return { done: false };
  }
  if (evalUser !== undefined && evalUser < 1.5) return { done: true, ok: false, message: 'A vitória escapou: agora a posição está empatada ou pior.' };
  if (e.goal === 'promote' && promoted && (evalUser ?? 10) >= 3) return { done: true, ok: true, message: 'Peão promovido! A vitória é questão de técnica.' };
  if (e.goal === 'capture') {
    if (oppPawns === 0 && (evalUser ?? 10) >= 3) return { done: true, ok: true, message: 'Peões capturados! Agora o mate é só técnica.' };
  }
  if (userMoves >= e.maxMoves) return { done: true, ok: false, message: `Passou de ${e.maxMoves} lances. Tente um caminho mais direto.` };
  return { done: false };
}
