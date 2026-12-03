/**
 * Colours for Lemons and Signals, beyond the shared ECON palette. The same
 * pairing runs through the module: the "good" hidden type (able worker,
 * safe driver, careful owner) is cyan and the "bad" one coral, so a reader
 * can follow who is who from lesson to lesson. Car quality runs from sour
 * lemon yellow to a ripe green, and certificates are gold.
 */

export const GOOD_TYPE = '#22d3ee';
export const BAD_TYPE = '#fb7185';
export const GOOD_SOFT = 'rgba(34, 211, 238, 0.22)';
export const CERTIFIED = '#fde68a';
export const MONEY = '#fbbf24';
export const FIRE = '#f97316';

/** Car quality from 0 (a lemon) to 1 (the best car), as an rgba() string. */
export function qualityColor(t: number, alpha = 1): string {
  const u = Math.min(1, Math.max(0, t));
  // lemon #fde047 → lime #a3e635 → emerald #34d399
  const stops: [number, number, number][] = [
    [253, 224, 71],
    [163, 230, 53],
    [52, 211, 153],
  ];
  const x = u * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const c = [0, 1, 2].map((k) => Math.round(stops[i][k] + f * (stops[i + 1][k] - stops[i][k])));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
}

/** Distinct colours for the intervals of a cheap-talk partition. */
const INTERVALS = ['#38bdf8', '#a78bfa', '#f472b6', '#fb923c', '#facc15', '#34d399', '#22d3ee', '#e879f9'];

export const intervalColor = (i: number) => INTERVALS[i % INTERVALS.length];
