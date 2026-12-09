'use client';

/**
 * Canvas helpers and the colour code for the Skolem Problem demos.
 *
 * The same things keep the same colours in every lesson:
 *  - terms of the sequence, the module accent:      INK.term (amber)
 *  - zeros:                                         INK.zero (rose)
 *  - dominant roots and dominant parts:             INK.dominant (sky)
 *  - smaller roots and the rest of the sequence:    INK.muted
 *  - proved, certified, decidable:                  INK.proved (emerald)
 *  - unknown, ineffective, open:                    INK.open (violet)
 *  - p-adic quantities:                             INK.padic (teal)
 *  - published data (OEIS, the literature):         INK.data (orange)
 *  - claims not yet checked:                        INK.claim (fuchsia)
 */
import { INK as BASE_INK } from '@/components/Complexity/shared/canvas';

export {
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  superscript,
  useAnimationLoop,
  useCanvas,
  type Plot,
} from '@/components/Complexity/shared/canvas';
export { intTicks, niceTicks, useChunkedLoop } from '@/components/DiophantineApproximation/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  term: '#fbbf24',
  termSoft: 'rgba(251, 191, 36, 0.25)',
  zero: '#fb7185',
  zeroSoft: 'rgba(251, 113, 133, 0.22)',
  dominant: '#38bdf8',
  dominantSoft: 'rgba(56, 189, 248, 0.22)',
  proved: '#34d399',
  provedSoft: 'rgba(52, 211, 153, 0.22)',
  open: '#a78bfa',
  openSoft: 'rgba(167, 139, 250, 0.22)',
  padic: '#2dd4bf',
  data: '#fb923c',
  claim: '#e879f9',
};
