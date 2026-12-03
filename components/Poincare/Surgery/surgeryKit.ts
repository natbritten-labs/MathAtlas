import type { ChainSpec } from '@/lib/poincare/neck';

/**
 * Pieces shared by the singularities-and-surgery demos: the chains of bulbs the surgery demos start
 * from, the rule that sets how much flow time each animation frame covers, and small formatting helpers.
 */

/** Meridian edges per piece (each piece after surgery keeps the same count, crowded into its cap). */
export const GRID = 80;

export interface ChainPreset {
  id: 'two' | 'three' | 'four';
  label: string;
  spec: ChainSpec;
}

/** Necks of slightly different widths, so the surgeries come one after another rather than all at once. */
export const CHAIN_PRESETS: readonly ChainPreset[] = [
  { id: 'two', label: '2 bulbs', spec: { bulbs: [1, 0.75], necks: [0.3] } },
  { id: 'three', label: '3 bulbs', spec: { bulbs: [0.9, 1.1, 0.8], necks: [0.27, 0.34] } },
  { id: 'four', label: '4 bulbs', spec: { bulbs: [1, 0.8, 1.1, 0.9], necks: [0.32, 0.26, 0.36] } },
];

export function chainPreset(id: ChainPreset['id']): ChainPreset {
  return CHAIN_PRESETS.find((p) => p.id === id) ?? CHAIN_PRESETS[0];
}

/**
 * Flow time to cover in one animation frame: about 1/400 of the whole run, but slowing down as a radius
 * that matters (a thinning neck, a piece shrinking away) gets small — about 6% of its square per frame,
 * so a pinch or a vanishing plays out over a second or two instead of in one frame. Four times as much
 * when fast.
 */
export function frameStep(runLength: number, smallest: number, fast: boolean): number {
  const base = Number.isFinite(runLength) && runLength > 0 ? Math.max(1e-6, runLength / 400) : 1e-4;
  const slow = Number.isFinite(smallest) && smallest > 0 ? 0.03 * smallest * smallest : base;
  return (fast ? 4 : 1) * Math.max(1e-9, Math.min(base, slow));
}

/** The end of a time axis: the next multiple of a tidy step above t. */
export function niceCeil(t: number): number {
  if (!(t > 0) || !Number.isFinite(t)) return 0.1;
  const step = t <= 0.1 ? 0.02 : t <= 0.5 ? 0.05 : 0.1;
  return Math.ceil(t / step + 1e-9) * step;
}
