import { merge, type Span } from './lines';
import { seeded } from './random';

/** Endless coin tosses as points of [0, 1], events that happen infinitely often, and series with random signs. */

/** The stretch of [0, 1] where the binary digits of x satisfy `holds`, which looks at the first n digits. */
export function eventSpans(n: number, holds: (digits: readonly number[]) => boolean): Span[] {
  const out: Span[] = [];
  const digits = Array<number>(n);
  for (let i = 0; i < 2 ** n; i++) {
    for (let k = 0; k < n; k++) digits[k] = (i >> (n - 1 - k)) & 1;
    if (holds(digits)) out.push([i / 2 ** n, (i + 1) / 2 ** n]);
  }
  return merge(out);
}

/** Times at which independent events with chances min(1, c/n^s) happen, for n = 1 … upTo. */
export function happenings(seed: number, c: number, s: number, upTo: number): number[] {
  const rand = seeded(seed);
  const out: number[] = [];
  for (let n = 1; n <= upTo; n++) if (rand() < c / n ** s) out.push(n);
  return out;
}
export function expectedCount(c: number, s: number, from: number, to: number): number {
  let sum = 0;
  for (let n = from; n <= to; n++) sum += Math.min(1, c / n ** s);
  return sum;
}

/** Partial sums of ±1/n^s with signs tossed by a coin, at the given lengths. */
export function randomSigns(seed: number, s: number, at: readonly number[]): number[] {
  const rand = seeded(seed);
  const out: number[] = [];
  let [sum, n] = [0, 0];
  for (const stop of at) {
    while (n < stop) {
      n++;
      sum += (rand() < 0.5 ? -1 : 1) / n ** s;
    }
    out.push(sum);
  }
  return out;
}
/** Sum of 1/n^{2s} over from < n ≤ to: the mean square of what the signs can still do. */
export function remainingSpread(s: number, from: number, to: number): number {
  let sum = 0;
  for (let n = from + 1; n <= to; n++) sum += n ** (-2 * s);
  return Math.sqrt(sum);
}
