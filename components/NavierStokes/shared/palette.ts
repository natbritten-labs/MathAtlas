/**
 * The Navier–Stokes colour code, the same in every lesson:
 *  - the flow, velocity, the solver's own output:      violet (the module accent)
 *  - anticlockwise (positive) vorticity:                warm orange
 *  - clockwise (negative) vorticity:                    sky blue
 *  - energy:                                            emerald
 *  - enstrophy and gradients:                           amber
 *  - dissipation, blow-up, failure:                     rose
 *  - an exact solution, theorem or prediction:          pink, dashed
 *  - dye carried by the flow:                           cyan
 * Canvas and SVG demos draw on the site's dark demo background.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#11112a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  flow: '#a78bfa',
  positive: '#fb923c',
  negative: '#38bdf8',
  energy: '#34d399',
  enstrophy: '#fbbf24',
  dissipation: '#fb7185',
  exact: '#f472b6',
  dye: '#22d3ee',
  highlight: '#fde047',
};

const SERIES = ['#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#38bdf8', '#f472b6', '#fb923c', '#a3e635'];

/** A colour for index k, cycling through a fixed list. */
export const seriesColour = (k: number) => SERIES[((k % SERIES.length) + SERIES.length) % SERIES.length];

/** RGB for a value in [−1, 1]: blue for negative, near-black at zero, orange for positive. */
export function divergingRgb(v: number): [number, number, number] {
  const s = Math.max(-1, Math.min(1, v));
  const a = Math.abs(s) ** 0.75;
  const base: [number, number, number] = [10, 10, 26];
  const end: [number, number, number] = s >= 0 ? [251, 146, 60] : [56, 189, 248];
  // Brighten towards white at the extremes so strong cores stand out.
  const hot = Math.max(0, a - 0.7) / 0.3;
  return [0, 1, 2].map((i) => base[i] + (end[i] - base[i]) * a + (255 - end[i]) * hot * 0.5) as [number, number, number];
}

/** RGB for dye concentration in [0, 1]: background to cyan to white. */
export function dyeRgb(v: number): [number, number, number] {
  const a = Math.max(0, Math.min(1, v));
  const base = [10, 10, 26];
  const mid = [34, 211, 238];
  const top = [236, 254, 255];
  if (a < 0.6) {
    const w = a / 0.6;
    return [0, 1, 2].map((i) => base[i] + (mid[i] - base[i]) * w) as [number, number, number];
  }
  const w = (a - 0.6) / 0.4;
  return [0, 1, 2].map((i) => mid[i] + (top[i] - mid[i]) * w) as [number, number, number];
}

/** RGB for a non-negative magnitude in [0, 1]: background through violet to pale yellow. */
export function magnitudeRgb(v: number): [number, number, number] {
  const a = Math.max(0, Math.min(1, v));
  const stops: [number, number, number][] = [
    [10, 10, 26],
    [91, 33, 182],
    [167, 139, 250],
    [253, 224, 71],
  ];
  const x = a * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const w = x - i;
  return [0, 1, 2].map((c) => stops[i][c] + (stops[i + 1][c] - stops[i][c]) * w) as [number, number, number];
}
