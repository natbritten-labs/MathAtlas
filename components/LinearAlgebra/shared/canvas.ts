'use client';

/**
 * Canvas helpers and the colour code for the Linear Algebra demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the first basis vector e₁ (and the first column of a matrix):   INK.e1 (sky)
 *  - the second basis vector e₂ (and the second column):             INK.e2 (amber)
 *  - the third basis vector e₃ (and the third column):               INK.e3 (fuchsia)
 *  - a vector the reader is working with (x, v, the input):          INK.vector (white-slate)
 *  - its image under the transformation (Ax, the output, b):         INK.image (lime)
 *  - the original grid (before):                                     INK.gridBefore (faint slate)
 *  - the transformed grid (after):                                   INK.gridAfter (indigo)
 *  - eigenvectors and eigen-directions:                              INK.eigen (yellow)
 *  - the column space C(A):                                          INK.column (teal)
 *  - the row space C(Aᵀ):                                            INK.row (violet)
 *  - the null space N(A):                                            INK.nullSpace (rose)
 *  - the left null space N(Aᵀ):                                      INK.leftNull (orange)
 *  - a projection, a fitted value, the closest point:                INK.projection (emerald)
 *  - the error: a residual, what is left over, rounding damage:      INK.error (red)
 *  - data points:                                                    INK.data (slate-white)
 *  - area and volume (determinants), fills:                          INK.area / INK.areaSoft (indigo)
 *  - a negative determinant, flipped orientation:                    INK.flipped (rose)
 *  - the module accent, selection, draggable handles:                INK.accent / INK.handle (indigo)
 * Positive and negative entries in a matrix heat map: INK.positive (sky) and INK.negative (rose).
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
} from '@/components/Mechanics/shared/canvas';

export const INK = {
  background: MECHANICS_INK.background,
  panel: MECHANICS_INK.panel,
  grid: MECHANICS_INK.grid,
  axis: MECHANICS_INK.axis,
  muted: MECHANICS_INK.muted,
  text: MECHANICS_INK.text,
  dim: MECHANICS_INK.dim,
  e1: '#38bdf8',
  e2: '#fbbf24',
  e3: '#e879f9',
  vector: '#e2e8f0',
  image: '#a3e635',
  gridBefore: 'rgba(148, 163, 184, 0.18)',
  gridAfter: 'rgba(129, 140, 248, 0.55)',
  eigen: '#facc15',
  eigenSoft: 'rgba(250, 204, 21, 0.22)',
  column: '#2dd4bf',
  columnSoft: 'rgba(45, 212, 191, 0.22)',
  row: '#a78bfa',
  rowSoft: 'rgba(167, 139, 250, 0.22)',
  nullSpace: '#fb7185',
  nullSoft: 'rgba(251, 113, 133, 0.22)',
  leftNull: '#fb923c',
  leftNullSoft: 'rgba(251, 146, 60, 0.22)',
  projection: '#34d399',
  projectionSoft: 'rgba(52, 211, 153, 0.22)',
  error: '#f87171',
  errorSoft: 'rgba(248, 113, 113, 0.22)',
  data: '#cbd5e1',
  area: '#818cf8',
  areaSoft: 'rgba(129, 140, 248, 0.25)',
  flipped: '#fb7185',
  flippedSoft: 'rgba(251, 113, 133, 0.25)',
  positive: '#38bdf8',
  negative: '#fb7185',
  measured: '#cbd5e1',
  handle: '#818cf8',
  accent: '#818cf8',
  accentSoft: 'rgba(129, 140, 248, 0.25)',
};

/** The basis colours in order: column j of a matrix is drawn BASIS[j]. */
export const BASIS = [INK.e1, INK.e2, INK.e3] as const;

/** Colours for several series at once. */
export const SERIES = ['#38bdf8', '#fbbf24', '#a3e635', '#e879f9', '#2dd4bf', '#fb923c', '#a78bfa', '#f472b6'];
