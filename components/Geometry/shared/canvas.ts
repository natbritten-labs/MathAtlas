'use client';

/**
 * Canvas helpers and the colour code for the Geometry and Trigonometry demos.
 *
 * The same things keep the same colours in every lesson:
 *  - a point you can drag (a handle):                   INK.handle (blue), with a white ring
 *  - straightedge and compass work, construction lines: INK.construct (slate), thin
 *  - the result: what was constructed or proved:        INK.result (emerald)
 *  - angles, and arcs that mark them:                   INK.angle (violet)
 *  - sine (and the vertical side):                      INK.sine (rose)
 *  - cosine (and the horizontal side):                  INK.cosine (sky)
 *  - tangent:                                           INK.tangent (amber)
 *  - area (fills):                                      INK.area / INK.areaSoft (amber)
 *  - a measured value:                                  INK.measured (slate-white)
 *  - an exact value or formula:                         INK.exact (teal), usually dashed
 *  - an image under a transformation, a second figure:  INK.other (lime)
 *  - the module accent, selection, highlights:          INK.accent (blue)
 * Sides of a triangle, when they need telling apart: SIDES[0..2] for a, b, c.
 * Figures are drawn on a board (`board.ts`) in world coordinates with y up.
 */
import { INK as MECHANICS_INK } from '@/components/Mechanics/shared/canvas';

export {
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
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
  handle: '#60a5fa',
  construct: 'rgba(148, 163, 184, 0.75)',
  result: '#34d399',
  resultSoft: 'rgba(52, 211, 153, 0.22)',
  angle: '#a78bfa',
  angleSoft: 'rgba(167, 139, 250, 0.25)',
  sine: '#fb7185',
  cosine: '#38bdf8',
  tangent: '#fbbf24',
  area: '#fbbf24',
  areaSoft: 'rgba(251, 191, 36, 0.22)',
  measured: '#cbd5e1',
  exact: '#2dd4bf',
  other: '#a3e635',
  otherSoft: 'rgba(163, 230, 53, 0.22)',
  accent: '#60a5fa',
  accentSoft: 'rgba(96, 165, 250, 0.25)',
};

/** Colours for the three sides of a triangle, a, b and c, when they need telling apart. */
export const SIDES = ['#38bdf8', '#fb7185', '#fbbf24'] as const;

/** Colours for several pieces or several figures at once. */
export const SERIES = ['#60a5fa', '#34d399', '#fbbf24', '#fb7185', '#a78bfa', '#2dd4bf', '#a3e635', '#e879f9'];
