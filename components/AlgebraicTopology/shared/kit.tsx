'use client';

export { arrow, Callout, chart, clamp, disc, fmt, frame2, Grip, Keep, KeepPoint, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, plural, polygon, polyline, SMALL, Stage, tag, useGlide, useRunning, useSimLoop, useSlices, type Frame2 } from '@/components/ConvexityAndPolytopes/shared/kit';
export { Scene3, type Eye, type Hit, type Shape3 } from '@/components/ConvexityAndPolytopes/shared/Scene3';

/**
 * Shared pieces for the Algebraic Topology demos.
 *
 * Colour code, the same in every lesson:
 *  - the space itself:                                       INK.space (rose)
 *  - loops, and the thing the reader moves:                  INK.loop (yellow)
 *  - hollows, and anything of dimension two that has a hole: INK.hollow (sky)
 *  - what fills a loop, what lies over or under:             INK.fill (teal)
 *  - torsion: loops that vanish only when repeated:          INK.twist (violet)
 *  - cuts, trouble, negative signs:                          INK.wrong (orange)
 *  - fixed frames, laws, base points:                        INK.law (white)
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.5)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  space: '#fb7185',
  spaceSoft: 'rgba(251, 113, 133, 0.24)',
  loop: '#fde047',
  loopSoft: 'rgba(253, 224, 71, 0.26)',
  hollow: '#38bdf8',
  hollowSoft: 'rgba(56, 189, 248, 0.24)',
  fill: '#2dd4bf',
  fillSoft: 'rgba(45, 212, 191, 0.26)',
  twist: '#c084fc',
  twistSoft: 'rgba(192, 132, 252, 0.26)',
  wrong: '#fb923c',
  wrongSoft: 'rgba(251, 146, 60, 0.26)',
  law: '#f8fafc',
  mute: '#94a3b8',
  deep: '#334155',
};
/** Colours of the letters a, b, c, d, … that name the basic loops. */
export const LETTER = ['#38bdf8', '#fb923c', '#a3e635', '#c084fc', '#f472b6', '#2dd4bf'];
/** For things that only need telling apart. */
export const HUES = ['#fb7185', '#38bdf8', '#fde047', '#2dd4bf', '#c084fc', '#fb923c', '#a3e635', '#f472b6', '#818cf8', '#22d3ee'];
const NAMES = 'abcdefgh';
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (n: number): string => (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map((c) => SUPER[Number(c)]).join('');
/** A word in letters 1, −1, 2, … written as a b a⁻¹, with powers gathered. */
export function wordText(w: readonly number[], names = NAMES): string {
  if (!w.length) return '1';
  const out: string[] = [];
  for (let i = 0; i < w.length; ) {
    let j = i;
    while (j < w.length && w[j] === w[i]) j++;
    const p = (j - i) * Math.sign(w[i]);
    out.push(names[Math.abs(w[i]) - 1] + (p === 1 ? '' : sup(p)));
    i = j;
  }
  return out.join(' ');
}
const DOWN = '₀₁₂₃₄₅₆₇₈₉';
export const low = (n: number): string => String(n).split('').map((c) => DOWN[Number(c)]).join('');
/** −3 with a proper minus sign. */
export const signed = (n: number, plus = false): string => (n < 0 ? `−${Math.abs(n)}` : plus && n > 0 ? `+${n}` : String(n));
