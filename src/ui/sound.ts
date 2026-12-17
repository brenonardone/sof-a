/**
 * Sons curtos sintetizados (Web Audio): nada para baixar e funciona offline.
 * Desligados por padrão; respeitam o volume dos Ajustes.
 */
import { store } from '../state';

export type SoundKind = 'move' | 'capture' | 'check' | 'correct' | 'wrong';

let ctx: AudioContext | undefined;

function audio(): AudioContext | undefined {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return undefined;
  }
}

/** Notas de cada som: [frequência Hz, início s, duração s, tipo de onda]. */
const NOTES: Record<SoundKind, [number, number, number, OscillatorType][]> = {
  move: [[520, 0, 0.06, 'triangle']],
  capture: [
    [330, 0, 0.05, 'square'],
    [220, 0.04, 0.07, 'triangle'],
  ],
  check: [
    [660, 0, 0.07, 'triangle'],
    [880, 0.07, 0.09, 'triangle'],
  ],
  correct: [
    [523, 0, 0.09, 'sine'],
    [659, 0.09, 0.09, 'sine'],
    [784, 0.18, 0.14, 'sine'],
  ],
  wrong: [
    [300, 0, 0.12, 'sine'],
    [240, 0.11, 0.16, 'sine'],
  ],
};

export function playSound(kind: SoundKind, force = false): void {
  const { sound, volume } = store.state.settings;
  if ((!sound && !force) || volume <= 0) return;
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const [freq, start, dur, type] of NOTES[kind]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const peak = 0.25 * volume;
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  }
}

/** Som de um lance: xeque > captura > lance comum. */
export function moveSound(m: { san: string; captured?: string }): void {
  playSound(/[+#]/.test(m.san) ? 'check' : m.captured ? 'capture' : 'move');
}
