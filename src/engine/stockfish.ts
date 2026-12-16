/**
 * Stockfish (WASM, single-thread, "lite"), carregado sob demanda num Web Worker.
 * Os arquivos ficam em public/stockfish/ e não entram no carregamento inicial
 * nem no precache do PWA (vão para o cache só depois do primeiro uso).
 */
export interface EngineLine {
  depth: number;
  /** Avaliação do ponto de vista das brancas, em peões (ex.: +0.35). */
  cp?: number;
  /** Mate em N (positivo: brancas dão mate). */
  mate?: number;
  pv: string[];
}

let worker: Worker | undefined;
let ready: Promise<void> | undefined;

function send(cmd: string): void {
  worker!.postMessage(cmd);
}

export function engineUrl(): string {
  return `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`;
}

export function loadEngine(): Promise<void> {
  if (ready) return ready;
  ready = new Promise<void>((resolve, reject) => {
    try {
      worker = new Worker(engineUrl());
    } catch (e) {
      reject(e);
      return;
    }
    const onMsg = (e: MessageEvent) => {
      if (String(e.data).startsWith('uciok')) {
        send('setoption name Hash value 16');
        send('isready');
      } else if (String(e.data).startsWith('readyok')) {
        worker!.removeEventListener('message', onMsg);
        resolve();
      }
    };
    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', (e) => reject(new Error(e.message || 'Falha ao carregar o Stockfish')));
    send('uci');
  });
  ready.catch(() => {
    ready = undefined;
    worker?.terminate();
    worker = undefined;
  });
  return ready;
}

/** Lê uma linha "info ... score cp 34 ... pv e2e4 e7e5" do ponto de vista das brancas. */
export function parseInfo(line: string, whiteToMove: boolean): EngineLine | undefined {
  if (!line.startsWith('info') || !line.includes(' pv ') || line.includes('multipv 2')) return undefined;
  const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
  const cp = /score cp (-?\d+)/.exec(line);
  const mate = /score mate (-?\d+)/.exec(line);
  const pv = line.split(' pv ')[1].trim().split(/\s+/);
  const sign = whiteToMove ? 1 : -1;
  return { depth, cp: cp ? (sign * Number(cp[1])) / 100 : undefined, mate: mate ? sign * Number(mate[1]) : undefined, pv };
}

let current: { resolve: (l: EngineLine | undefined) => void } | undefined;

/** Analisa a posição até a profundidade pedida. `onInfo` recebe as linhas parciais. */
export async function analyse(fen: string, depth = 16, onInfo?: (l: EngineLine) => void): Promise<EngineLine | undefined> {
  await loadEngine();
  stop();
  const whiteToMove = fen.split(' ')[1] === 'w';
  let best: EngineLine | undefined;
  return new Promise((resolve) => {
    current = { resolve };
    const onMsg = (e: MessageEvent) => {
      const line = String(e.data);
      const info = parseInfo(line, whiteToMove);
      if (info) {
        best = info;
        onInfo?.(info);
      } else if (line.startsWith('bestmove')) {
        worker!.removeEventListener('message', onMsg);
        if (current?.resolve === resolve) current = undefined;
        resolve(best);
      }
    };
    worker!.addEventListener('message', onMsg);
    send('ucinewgame');
    send(`position fen ${fen}`);
    send(`go depth ${depth}`);
  });
}

export function stop(): void {
  if (worker && current) send('stop');
}

export function formatEval(l: EngineLine): string {
  if (l.mate !== undefined) return l.mate > 0 ? `Mate em ${l.mate} para as brancas` : `Mate em ${-l.mate} para as pretas`;
  const v = l.cp ?? 0;
  const s = `${v > 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')}`;
  const who = Math.abs(v) < 0.3 ? 'equilibrado' : v > 0 ? (v > 1.5 ? 'brancas bem melhor' : 'brancas um pouco melhor') : v < -1.5 ? 'pretas bem melhor' : 'pretas um pouco melhor';
  return `${s} (${who})`;
}
