'use client';

/**
 * Canvas helpers and the colour code for the Birch and Swinnerton-Dyer demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the curve itself (real points, the egg and the branch):  INK.curve (amber)
 *  - rational points, the arithmetic side of the formula:      INK.point (sky)
 *  - a sum P + Q, a newly made point:                          INK.sum (rose)
 *  - chords, tangents and vertical reflection lines:           INK.chord (slate)
 *  - generators of the free part:                              INK.generator (emerald)
 *  - points of finite order, torsion:                          INK.torsion (violet)
 *  - points modulo a prime, point counts:                      INK.modp (teal)
 *  - the L-function, the analytic side of the formula:         INK.analytic (fuchsia)
 *  - the real period Ω:                                        INK.period (orange)
 *  - Tamagawa numbers, the bad primes:                         INK.tamagawa (lime)
 *  - the Tate–Shafarevich group, Sha:                          INK.sha (red)
 *  - a measured or computed value:                             INK.measured (slate-white)
 *  - the module accent, selection, draggable handles:          INK.accent / INK.handle (amber)
 * A draggable point uses INK.handle with a white ring. 2D figures you drag go on the Geometry
 * module's board (`components/Geometry/shared/board.ts`); `drawRealCurve` below draws a curve on it.
 */
import { INK as MECHANICS_INK } from '@/components/Mechanics/shared/canvas';
import type { Board } from '@/components/Geometry/shared/board';
import { realLocus, type Curve } from '@/lib/bsd/curve';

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
  curve: '#fbbf24',
  curveSoft: 'rgba(251, 191, 36, 0.25)',
  point: '#38bdf8',
  pointSoft: 'rgba(56, 189, 248, 0.25)',
  sum: '#fb7185',
  chord: '#94a3b8',
  generator: '#34d399',
  generatorSoft: 'rgba(52, 211, 153, 0.25)',
  torsion: '#a78bfa',
  torsionSoft: 'rgba(167, 139, 250, 0.25)',
  modp: '#2dd4bf',
  modpSoft: 'rgba(45, 212, 191, 0.25)',
  analytic: '#e879f9',
  analyticSoft: 'rgba(232, 121, 249, 0.25)',
  period: '#fb923c',
  tamagawa: '#a3e635',
  sha: '#f87171',
  shaSoft: 'rgba(248, 113, 113, 0.25)',
  measured: '#cbd5e1',
  handle: '#fbbf24',
  accent: '#fbbf24',
  accentSoft: 'rgba(251, 191, 36, 0.25)',
};

/** Colours for several curves or series at once. */
export const SERIES = ['#38bdf8', '#fbbf24', '#34d399', '#e879f9', '#fb923c', '#a78bfa', '#2dd4bf', '#f472b6'];

/** Draw the real points of E on a board, up to the right edge of the visible window. */
export function drawRealCurve(b: Board, E: Curve, colour: string = INK.curve, width = 2.2): void {
  const xMax = b.visible.xMax + 1;
  for (const piece of realLocus(E, xMax, 500)) {
    const clipped = piece.filter((p) => Math.abs(p.y) < 4 * Math.max(1, b.visible.yMax - b.visible.yMin));
    if (clipped.length > 1) b.path(clipped, { colour, width });
  }
}
