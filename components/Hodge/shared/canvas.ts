'use client';

/**
 * Canvas helpers and the colour code for the Hodge Conjecture demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the harmonic part of a flow, harmonic forms:         INK.harmonic (emerald), the hero colour
 *  - the exact part, gradients dα:                         INK.exact (sky)
 *  - the coexact part, rotations δβ:                       INK.coexact (rose)
 *  - the two families of loops, a-loops and b-loops:       INK.loopA (amber), INK.loopB (violet)
 *  - holomorphic forms, the (1,0) and (p,0) parts:          INK.holomorphic (teal)
 *  - antiholomorphic, the (0,1) and (0,q) parts:            INK.antiholomorphic (orange)
 *  - classes of subvarieties, algebraic cycles:            INK.algebraic (fuchsia)
 *  - Hodge classes, the (p,p) column:                      INK.hodge (gold)
 *  - a measured or computed value:                          INK.measured (slate-white)
 *  - the module accent, selection, highlights:             INK.accent (cyan)
 * A draggable point uses INK.handle with a white ring. 2D figures can be drawn on the Geometry
 * module's board (`components/Geometry/shared/board.ts`), which handles dragging; 3D surfaces use
 * `SurfaceView` beside this file.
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
  harmonic: '#34d399',
  harmonicSoft: 'rgba(52, 211, 153, 0.25)',
  exact: '#38bdf8',
  exactSoft: 'rgba(56, 189, 248, 0.25)',
  coexact: '#fb7185',
  coexactSoft: 'rgba(251, 113, 133, 0.25)',
  loopA: '#fbbf24',
  loopB: '#a78bfa',
  holomorphic: '#2dd4bf',
  antiholomorphic: '#fb923c',
  algebraic: '#e879f9',
  algebraicSoft: 'rgba(232, 121, 249, 0.25)',
  hodge: '#facc15',
  hodgeSoft: 'rgba(250, 204, 21, 0.22)',
  measured: '#cbd5e1',
  handle: '#22d3ee',
  accent: '#22d3ee',
  accentSoft: 'rgba(34, 211, 238, 0.25)',
};

/** Colours for several loops, forms or classes at once (loops a₁, b₁, a₂, b₂, … take the first ones in pairs). */
export const SERIES = ['#fbbf24', '#a78bfa', '#f472b6', '#60a5fa', '#a3e635', '#fb923c', '#2dd4bf', '#e879f9'];

/** The surface colour for 3D meshes: a quiet slate so flows and loops stand out. */
export const SURFACE = '#475569';
