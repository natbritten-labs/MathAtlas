'use client';

/**
 * Canvas helpers and the colour code for the abc Conjecture demos.
 *
 * The same things keep the same colours in every lesson:
 *  - a, the smaller summand:                         INK.a (sky)
 *  - b, the larger summand:                          INK.b (amber)
 *  - c, the sum:                                     INK.c (violet, the module accent)
 *  - rad(abc), and anything built from the radical:  INK.rad (rose)
 *  - a hit, rad(abc) < c, a bound that holds:        INK.hit (emerald)
 *  - published data (record triples, counts):        INK.data (orange)
 *  - a conjectured or heuristic curve:               INK.conjecture (slate, dashed)
 *  - a proved bound:                                 INK.proved (teal)
 *  - each small prime: PRIME_COLOURS (2 pink, 3 amber, 5 emerald, 7 sky, …); primes above 29 grey
 */
import { INK as BASE_INK } from '@/components/Complexity/shared/canvas';

export {
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  MONO,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '@/components/Complexity/shared/canvas';
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  panel: BASE_INK.panel,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  a: '#38bdf8',
  b: '#fbbf24',
  c: '#a78bfa',
  cSoft: 'rgba(167, 139, 250, 0.25)',
  rad: '#fb7185',
  radSoft: 'rgba(251, 113, 133, 0.25)',
  hit: '#34d399',
  hitSoft: 'rgba(52, 211, 153, 0.25)',
  data: '#fb923c',
  dataSoft: 'rgba(251, 146, 60, 0.3)',
  conjecture: '#94a3b8',
  proved: '#2dd4bf',
  accent: '#a78bfa',
};

/** Colours for the primes up to 29; larger primes are drawn grey (BIG_PRIME). */
export const PRIME_COLOURS: Record<number, string> = {
  2: '#f472b6',
  3: '#fbbf24',
  5: '#34d399',
  7: '#38bdf8',
  11: '#fb923c',
  13: '#a3e635',
  17: '#2dd4bf',
  19: '#e879f9',
  23: '#f87171',
  29: '#818cf8',
};

export const BIG_PRIME = '#64748b';

export function primeColour(p: number | bigint): string {
  const n = typeof p === 'bigint' ? (p <= BigInt(29) ? Number(p) : 31) : p;
  return PRIME_COLOURS[n] ?? BIG_PRIME;
}
