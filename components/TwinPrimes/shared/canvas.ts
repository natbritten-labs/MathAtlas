'use client';

/**
 * Canvas helpers and the colour code for the Twin Primes demos.
 *
 * The same things keep the same colours in every lesson:
 *  - a twin pair, and the module accent:          INK.twin (purple)
 *  - any other prime:                              INK.prime (sky)
 *  - a number sieved out, a composite:             INK.muted
 *  - the Hardy–Littlewood or other prediction:     INK.prediction (amber, dashed)
 *  - published data (counts, records, tables):     INK.data (orange)
 *  - a proved result or bound:                     INK.proved (teal)
 *  - an unverified 2026 claim:                     INK.claim (rose)
 *  - Chen’s almost-twins (p + 2 = a product of two primes): INK.chen (emerald)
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
  twin: '#c084fc',
  twinSoft: 'rgba(192, 132, 252, 0.28)',
  prime: '#38bdf8',
  primeSoft: 'rgba(56, 189, 248, 0.25)',
  prediction: '#fbbf24',
  data: '#fb923c',
  dataSoft: 'rgba(251, 146, 60, 0.3)',
  proved: '#2dd4bf',
  provedSoft: 'rgba(45, 212, 191, 0.25)',
  claim: '#fb7185',
  claimSoft: 'rgba(251, 113, 133, 0.25)',
  chen: '#34d399',
  chenSoft: 'rgba(52, 211, 153, 0.25)',
  accent: '#c084fc',
};
