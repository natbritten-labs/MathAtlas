import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { ALGO_COLOURS } from '../shared/canvas';

/** Display names, colours and stat tones for the bandit methods, shared by the lesson's demos. */
export const METHOD_STYLE = {
  greedy: { name: 'Greedy', colour: ALGO_COLOURS.greedy, tone: undefined as AccentColor | undefined },
  epsilonGreedy: { name: 'ε-greedy', colour: ALGO_COLOURS.epsilonGreedy, tone: 'cyan' as AccentColor },
  ucb: { name: 'UCB1', colour: ALGO_COLOURS.ucb, tone: 'violet' as AccentColor },
  thompson: { name: 'Thompson', colour: ALGO_COLOURS.thompson, tone: 'amber' as AccentColor },
  human: { name: 'You', colour: ALGO_COLOURS.human, tone: 'orange' as AccentColor },
} as const;

/** Format a probability as a whole percentage. */
export function pct(x: number): string {
  return Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—';
}

/** Convert #rrggbb to rgba with the given alpha. */
export function withAlpha(hex: string, a: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}

/** Observe whether an element is on screen. */
export function observeVisibility(el: Element, onChange: (visible: boolean) => void): () => void {
  const io = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), { threshold: 0.05 });
  io.observe(el);
  return () => io.disconnect();
}
