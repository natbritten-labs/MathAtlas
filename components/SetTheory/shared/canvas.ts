'use client';

/**
 * Canvas helpers and the colour code for the Set Theory demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the first set A (and a function's domain):                      INK.a (sky)
 *  - the second set B (and a function's codomain):                   INK.b (amber)
 *  - the third set C:                                                INK.c (fuchsia)
 *  - the universe, the background set U:                             INK.universe (slate)
 *  - the result of an operation, selected members, the image f(A):   INK.result (blue, the module accent)
 *  - arrows of a function (elements to their images):                INK.arrow (light slate)
 *  - a property that holds, a matched pair, a bijection:             INK.good (emerald)
 *  - a property that fails and its witness (a collision, a gap):     INK.bad (rose)
 *  - a target nothing reaches (missed by a function):                INK.missed (orange)
 *  - classes of a partition, colours of several items:               SERIES[k]
 *  - the diagonal and the "new" element in Cantor-style arguments:   INK.diagonal (yellow)
 *  - order: lines of a Hasse diagram, chains:                        INK.order (violet)
 *  - ordinals, infinite stages, ω:                                   INK.ordinal (teal)
 *  - draggable handles:                                              INK.handle (blue)
 * Draw sets as soft-filled regions (INK.aSoft …) with a solid outline; elements as discs with a label.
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
  a: '#38bdf8',
  aSoft: 'rgba(56, 189, 248, 0.18)',
  b: '#fbbf24',
  bSoft: 'rgba(251, 191, 36, 0.18)',
  c: '#e879f9',
  cSoft: 'rgba(232, 121, 249, 0.18)',
  universe: '#64748b',
  universeSoft: 'rgba(100, 116, 139, 0.12)',
  result: '#60a5fa',
  resultSoft: 'rgba(96, 165, 250, 0.35)',
  arrow: '#cbd5e1',
  good: '#34d399',
  goodSoft: 'rgba(52, 211, 153, 0.22)',
  bad: '#fb7185',
  badSoft: 'rgba(251, 113, 133, 0.22)',
  missed: '#fb923c',
  missedSoft: 'rgba(251, 146, 60, 0.22)',
  diagonal: '#facc15',
  diagonalSoft: 'rgba(250, 204, 21, 0.22)',
  order: '#a78bfa',
  orderSoft: 'rgba(167, 139, 250, 0.22)',
  ordinal: '#2dd4bf',
  ordinalSoft: 'rgba(45, 212, 191, 0.22)',
  handle: '#60a5fa',
  accent: '#60a5fa',
  accentSoft: 'rgba(96, 165, 250, 0.25)',
};

/** The three set colours in order: set j is drawn SETS[j]. */
export const SETS = [INK.a, INK.b, INK.c] as const;
export const SETS_SOFT = [INK.aSoft, INK.bSoft, INK.cSoft] as const;

/** Colours for several classes or series at once (partition blocks, cycles of a permutation). */
export const SERIES = ['#38bdf8', '#fbbf24', '#a3e635', '#e879f9', '#2dd4bf', '#fb923c', '#a78bfa', '#f472b6', '#94a3b8', '#facc15'];
