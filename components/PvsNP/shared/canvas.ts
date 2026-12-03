'use client';

/**
 * Canvas helpers and the colour code for the P versus NP demos.
 *
 * The module is about the gap between finding and checking, so the same
 * things keep the same colours in every lesson:
 *  - easy: polynomial time, P, the verifier's work:   INK.easy (sky)
 *  - a certificate, a witness, a proposed solution:   INK.witness (amber)
 *  - hard: exponential search, NP-complete problems:  INK.hard (rose)
 *  - accept / yes / a satisfied constraint:           INK.yes (emerald)
 *  - reject / no / a violated constraint:             INK.no (slate-red, INK.hard dimmed)
 *  - the prover (all-powerful, untrusted):            INK.prover (violet)
 *  - the verifier (limited, honest):                  INK.verifier (teal)
 *  - random coins:                                    INK.coin (lime)
 *  - the module accent, selection, highlights:        INK.accent (indigo)
 *  - unknown, conjectured, unproved:                  INK.open (slate, dashed)
 * Growth curves use GROWTH: polynomial sky, quasi-polynomial teal,
 * sub-exponential amber, exponential rose.
 */
import {
  INK as BASE_INK,
  MONO,
  useCanvas,
  useAnimationLoop,
  pointerPos,
  makePlot,
  drawAxes,
  drawCurve,
  disc,
  label,
} from '@/components/Complexity/shared/canvas';

export { MONO, useCanvas, useAnimationLoop, pointerPos, makePlot, drawAxes, drawCurve, disc, label };
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  panel: BASE_INK.panel,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  easy: '#38bdf8',
  easySoft: 'rgba(56, 189, 248, 0.22)',
  witness: '#fbbf24',
  witnessSoft: 'rgba(251, 191, 36, 0.25)',
  hard: '#fb7185',
  hardSoft: 'rgba(251, 113, 133, 0.25)',
  yes: '#34d399',
  yesSoft: 'rgba(52, 211, 153, 0.25)',
  no: 'rgba(251, 113, 133, 0.6)',
  prover: '#a78bfa',
  proverSoft: 'rgba(167, 139, 250, 0.25)',
  verifier: '#2dd4bf',
  verifierSoft: 'rgba(45, 212, 191, 0.25)',
  coin: '#a3e635',
  accent: '#818cf8',
  accentSoft: 'rgba(129, 140, 248, 0.3)',
  open: 'rgba(148, 163, 184, 0.8)',
};

export const GROWTH = { polynomial: '#38bdf8', quasiPolynomial: '#2dd4bf', subExponential: '#fbbf24', exponential: '#fb7185' };

/** Colours for comparing several algorithms, classes or settings on one chart. */
export const SERIES = ['#38bdf8', '#fbbf24', '#a78bfa', '#f472b6', '#a3e635', '#2dd4bf'];

/** Colours for vertex colourings and other small palettes of categories. */
export const PALETTE = ['#f87171', '#60a5fa', '#4ade80', '#facc15', '#c084fc', '#fb923c'];
