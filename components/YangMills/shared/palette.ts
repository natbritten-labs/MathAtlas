/**
 * Colours used the same way in every Yang–Mills lesson:
 *  - gauge field, links, plaquettes: orange (the module accent)
 *  - matter, charges and waves:      sky
 *  - exact results and proofs:       emerald
 *  - numbers sampled in the browser: lime
 *  - published measurements:         amber
 *  - open questions, guides:         violet
 *  - alarms and failures:            rose
 */
export const C = {
  background: '#0a0a1a',
  gauge: '#fb923c',
  matter: '#38bdf8',
  exact: '#34d399',
  sampled: '#bef264',
  data: '#fbbf24',
  open: '#a78bfa',
  alert: '#fb7185',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  faint: 'rgba(148, 163, 184, 0.28)',
} as const;

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;

/** Dark to orange to pale yellow, for quantities from 0 to 1 such as the energy of a plaquette. */
export function heat(t: number): string {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? mix([17, 20, 40], [234, 88, 12], x * 2) : mix([234, 88, 12], [254, 243, 199], x * 2 - 1);
}

/** Blue through dark to orange, for signed quantities from −1 to 1. */
export function diverging(t: number): string {
  const x = Math.max(-1, Math.min(1, t));
  return x < 0 ? mix([17, 20, 40], [56, 189, 248], -x) : mix([17, 20, 40], [251, 146, 60], x);
}
