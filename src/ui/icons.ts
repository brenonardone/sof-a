import {
  ArrowLeft, BookA, BookOpen, Brain, ChartColumn, Check, ChevronLeft, ChevronRight, ChevronsLeft, Clock, Cpu, createElement,
  Crown, Download, Eye, Flame, FlipVertical2, House, Info, Keyboard, Lightbulb, Map, Play, Plus, Puzzle, RefreshCw, RotateCcw,
  Layers, Flag, ScrollText, Search, Settings, Shield, Volume2, Sparkles, Star, Swords, Target, Timer, Trash2, Trophy, Upload, X, Zap, type IconNode,
} from 'lucide';

const ICONS = {
  arrowLeft: ArrowLeft, glossary: BookA, openings: BookOpen, brain: Brain, progress: ChartColumn, check: Check,
  prev: ChevronLeft, next: ChevronRight, first: ChevronsLeft, clock: Clock, engine: Cpu, masters: Crown, download: Download,
  eye: Eye, flame: Flame, flip: FlipVertical2, home: House, info: Info, keyboard: Keyboard, hint: Lightbulb, trail: Map,
  play: Play, plus: Plus, tactics: Puzzle, refresh: RefreshCw, retry: RotateCcw, search: Search, settings: Settings,
  shield: Shield, sparkles: Sparkles, star: Star, swords: Swords, target: Target, timer: Timer, trash: Trash2,
  trophy: Trophy, upload: Upload, close: X, zap: Zap, volume: Volume2, layers: Layers, flag: Flag, games: ScrollText,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

/** Ícone de linha (Lucide), decorativo: o texto ao lado ou o aria-label do botão dá o nome. */
export function icon(name: IconName, size = 20): SVGElement {
  const el = createElement(ICONS[name]);
  el.setAttribute('width', String(size));
  el.setAttribute('height', String(size));
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('focusable', 'false');
  el.classList.add('icon');
  return el;
}
