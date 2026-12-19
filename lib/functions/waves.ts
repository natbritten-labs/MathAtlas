import { leastSquares } from './fit';
import type { Fn, Point } from './formula';

/** Sine waves: y = middle + amplitude · sin(2π(x − shift)/period). */
export interface Wave {
  middle: number;
  amplitude: number;
  period: number;
  /** Where a rising wave crosses its middle line. */
  shift: number;
}

export const wave = ({ middle, amplitude, period, shift }: Wave): Fn => (x) => middle + amplitude * Math.sin((2 * Math.PI * (x - shift)) / period);

/** The root-mean-square miss of a function at some points. */
export const rms = (f: Fn, points: readonly Point[]) => Math.sqrt(points.reduce((s, [x, y]) => s + (y - f(x)) ** 2, 0) / Math.max(1, points.length));

/** The least-squares sum of a constant and one sine wave of each given period. */
export function fitWaves(points: readonly Point[], periods: readonly number[]): { middle: number; waves: Wave[]; f: Fn; rms: number } {
  const basis: Fn[] = [() => 1, ...periods.flatMap((p): Fn[] => [(x) => Math.sin((2 * Math.PI * x) / p), (x) => Math.cos((2 * Math.PI * x) / p)])];
  const c = leastSquares(points, basis);
  const middle = c[0];
  const waves = periods.map((period, i): Wave => {
    const [s, k] = [c[1 + 2 * i], c[2 + 2 * i]];
    const phase = Math.atan2(k, s);
    const shift = (((-phase / (2 * Math.PI)) * period) % period + period) % period;
    return { middle: 0, amplitude: Math.hypot(s, k), period, shift };
  });
  const f: Fn = (x) => waves.reduce((y, w) => y + wave(w)(x), middle);
  return { middle, waves, f, rms: rms(f, points) };
}

/** Try every period from lo to hi and report the miss of the best wave of each. */
export function scanPeriods(points: readonly Point[], lo: number, hi: number, n: number): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = lo + ((hi - lo) * i) / n;
    return [p, fitWaves(points, [p]).rms] as const;
  });
}
