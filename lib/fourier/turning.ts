/**
 * The circles that draw a line, fast enough to work out again each time a finger moves.
 *
 * The same transform as epicycles.ts, done with the FFT. A line whose ends do not meet is drawn
 * there and back, so that it closes without a jump. The pen then moves like a pendulum, with
 * z(t) at the fraction (1 − cos 2πt)/2 of the line's length, so it slows down where it turns round and
 * has no corner there. Since z(t) = z(−t), the circles for k and −k come out the same: they form
 * pairs of equal circles turning opposite ways.
 */
import { signedFreq, thinPoints, type Pt } from './epicycles';
import { fftInPlace } from './fft';

/** How many points of the line are used. One frequency is 0, a centre that does not turn, and each of the rest gives a circle. */
export const SAMPLES = 1024;
export const CIRCLES = SAMPLES - 1;
/** How many points a drawn curve is worked out at */
export const FINE = 2048;

interface Circle {
  /** Turns per lap, negative for clockwise */
  freq: number;
  radius: number;
  re: number;
  im: number;
}
export interface Machine {
  centre: Pt;
  /** Largest first */
  circles: Circle[];
}

/** Places along a line, at the given distances from its start, which must not decrease. Distances are fractions of its length. */
function placesAlong(line: readonly Pt[], fractions: number[]): Pt[] {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  let i = 0;
  return fractions.map((fraction) => {
    const goal = fraction * far[far.length - 1];
    while (i < line.length - 2 && far[i + 1] < goal) i++;
    const [a, b] = [line[i], line[i + 1]];
    const f = Math.min(1, (goal - far[i]) / Math.max(far[i + 1] - far[i], 1e-12));
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  });
}

/** n places evenly round a closed line */
export function roundAndRound(points: readonly Pt[], n: number): Pt[] {
  const pts = thinPoints(points);
  return placesAlong([...pts, pts[0]], Array.from({ length: n }, (_, j) => j / n));
}

/** n places along an open line, there and back, slowing down at both ends */
export function thereAndBack(points: readonly Pt[], n: number): Pt[] {
  const there = placesAlong(thinPoints(points), Array.from({ length: n / 2 + 1 }, (_, j) => (1 - Math.cos((2 * Math.PI * j) / n)) / 2));
  return Array.from({ length: n }, (_, j) => there[j <= n / 2 ? j : n - j]);
}

/** The circles that draw a line */
export function machineFor(line: readonly Pt[], closed: boolean): Machine {
  const samples = closed ? roundAndRound(line, SAMPLES) : thereAndBack(line, SAMPLES);
  const re = Float64Array.from(samples, (p) => p[0]);
  const im = Float64Array.from(samples, (p) => p[1]);
  fftInPlace(re, im);
  const circles: Circle[] = [];
  for (let k = 1; k < SAMPLES; k++) {
    const [x, y] = [re[k] / SAMPLES, im[k] / SAMPLES];
    circles.push({ freq: signedFreq(k, SAMPLES), radius: Math.hypot(x, y), re: x, im: y });
  }
  // Rounded, so that two circles of the same size always come in the same order
  const size = (c: Circle) => Math.round(c.radius * 1e9);
  circles.sort((a, b) => size(b) - size(a) || Math.abs(a.freq) - Math.abs(b.freq) || b.freq - a.freq);
  return { centre: [re[0] / SAMPLES, im[0] / SAMPLES], circles };
}

/** How much of circle i is there when there are `count` of them. A circle that is just arriving is still small. */
export const share = (count: number, i: number) => Math.min(1, Math.max(0, count - i));

const [sumRe, sumIm] = [new Float64Array(FINE), new Float64Array(FINE)];
/** The whole curve that the first `count` circles draw, at FINE equal steps of time */
export function curveOf({ centre, circles }: Machine, count: number): { x: Float64Array; y: Float64Array } {
  sumRe.fill(0);
  sumIm.fill(0);
  sumRe[0] = centre[0];
  sumIm[0] = centre[1];
  for (let i = 0; i < Math.min(circles.length, Math.ceil(count)); i++) {
    const { freq, re, im } = circles[i];
    const k = (freq + FINE) % FINE;
    sumRe[k] = re * share(count, i);
    sumIm[k] = im * share(count, i);
  }
  // Σ c e^(2πikt) is the inverse transform without its 1/N
  fftInPlace(sumRe, sumIm, true);
  for (let j = 0; j < FINE; j++) { sumRe[j] *= FINE; sumIm[j] *= FINE; }
  return { x: sumRe, y: sumIm };
}

/** The typical (root mean square) distance between the finished line and the one drawn by `count` circles, by Parseval's identity */
export function missBy({ circles }: Machine, count: number): number {
  return Math.sqrt(circles.reduce((sum, c, i) => sum + (i < count ? 0 : c.radius ** 2), 0));
}
