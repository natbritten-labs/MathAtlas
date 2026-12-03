'use client';

/**
 * Canvas helpers and the colour code for the Poincaré Conjecture demos.
 *
 * The same things keep the same colours in every lesson:
 *  - a loop, a lasso, a path in the space:                           INK.loop (amber)
 *  - a loop that shrinks to a point, anything trivial or "yes":      INK.good (emerald)
 *  - a loop that snags, an obstruction, anything that fails:         INK.bad (rose-red)
 *  - the space itself, a surface or manifold body:                   INK.surface (sky) / INK.surfaceSoft
 *  - edges glued together in a gluing diagram: edge letter k is      GLUE[k] (a sky, b amber, c fuchsia, …)
 *  - positive curvature (spheres, caps):                             INK.positive (orange)
 *  - negative curvature (saddles, hyperbolic space):                 INK.negative (cyan)
 *  - zero curvature (flat):                                          INK.flat (slate)
 *  - a flow running in time, earlier stages of it:                   INK.flow (violet)
 *  - a singularity, a pinching neck:                                 INK.singular (red)
 *  - a surgery cut and its caps:                                     INK.cut (yellow)
 *  - the three model geometries: spherical INK.spherical (rose), flat INK.flat, hyperbolic
 *    INK.hyperbolic (teal)
 *  - the module accent, selection, draggable handles:                INK.accent / INK.handle (rose)
 * Curvature heat maps run from INK.negative through INK.flat to INK.positive (`curvatureColour`).
 * 2D figures you drag go on the Geometry module's board (`components/Geometry/shared/board.ts`), with
 * y up; 3D scenes use `components/Calculus/shared/three.ts` (z up).
 */
import { INK as MECHANICS_INK } from '@/components/Mechanics/shared/canvas';

export {
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  MONO,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '@/components/Mechanics/shared/canvas';

export const INK = {
  background: MECHANICS_INK.background,
  panel: MECHANICS_INK.panel,
  grid: MECHANICS_INK.grid,
  axis: MECHANICS_INK.axis,
  muted: MECHANICS_INK.muted,
  text: MECHANICS_INK.text,
  dim: MECHANICS_INK.dim,
  loop: '#fbbf24',
  loopSoft: 'rgba(251, 191, 36, 0.25)',
  good: '#34d399',
  goodSoft: 'rgba(52, 211, 153, 0.22)',
  bad: '#f87171',
  badSoft: 'rgba(248, 113, 113, 0.22)',
  surface: '#38bdf8',
  surfaceSoft: 'rgba(56, 189, 248, 0.16)',
  positive: '#fb923c',
  negative: '#22d3ee',
  flat: '#94a3b8',
  flow: '#a78bfa',
  flowSoft: 'rgba(167, 139, 250, 0.22)',
  singular: '#ef4444',
  cut: '#facc15',
  spherical: '#fb7185',
  hyperbolic: '#2dd4bf',
  handle: '#fb7185',
  accent: '#fb7185',
  accentSoft: 'rgba(251, 113, 133, 0.25)',
};

/** Colours for edge letters in gluing diagrams: letter k (a = 0) is GLUE[k]. */
export const GLUE = ['#38bdf8', '#fbbf24', '#e879f9', '#a3e635', '#2dd4bf', '#fb923c', '#a78bfa', '#f472b6'];

/** Colours for several series at once. */
export const SERIES = ['#38bdf8', '#fbbf24', '#a3e635', '#e879f9', '#2dd4bf', '#fb923c', '#a78bfa', '#f472b6'];

const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/**
 * A heat-map colour for curvature k, scaled by `scale` (|k| ≥ scale is fully saturated): negative
 * runs to INK.negative, zero is INK.flat, positive runs to INK.positive.
 */
export function curvatureColour(k: number, scale: number): string {
  const t = Number.isFinite(k) && scale > 0 ? Math.max(-1, Math.min(1, k / scale)) : 0;
  const from = hex(INK.flat);
  const to = hex(t < 0 ? INK.negative : INK.positive);
  const u = Math.abs(t);
  const c = from.map((f, i) => Math.round(f + (to[i] - f) * u));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
