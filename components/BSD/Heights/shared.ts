'use client';

/**
 * Small pieces shared by the three "Measuring Points" demos: text for points
 * and combinations, and the colour ramp for heights.
 */
import type { RPoint } from '@/lib/bsd/curve';
import { digitCount, formatQ } from '@/lib/bsd/rational';

export { fixed, num, powerOfTen, useAfterMount } from '../LFunction/shared';

/** Exact point as text, "(1/4, −5/8)" or "O"; long numbers shortened by formatQ. */
export function pointText(P: RPoint, maxDigits = 24): string {
  return P === null ? 'O' : `(${formatQ(P.x, maxDigits)}, ${formatQ(P.y, maxDigits)})`;
}

/** The x-coordinate as text, or "O". */
export function xText(P: RPoint, maxDigits = 24): string {
  return P === null ? 'O' : formatQ(P.x, maxDigits);
}

/** Digits in the numerator and denominator of x(P) together (0 for O). */
export function digitsOfX(P: RPoint): number {
  return P === null ? 0 : digitCount(P.x.num) + digitCount(P.x.den);
}

/** A combination of named points as text: "2P − Q", "−G₂ + G₃", "O". */
export function comboName(n: readonly number[], names: readonly string[]): string {
  let out = '';
  n.forEach((k, i) => {
    if (k === 0) return;
    const body = (Math.abs(k) === 1 ? '' : String(Math.abs(k))) + names[i];
    out += out === '' ? (k < 0 ? `−${body}` : body) : k < 0 ? ` − ${body}` : ` + ${body}`;
  });
  return out === '' ? 'O' : out;
}

/** How many decimal digits two values share: −log₁₀ of their difference, capped at 15. */
export function agreement(a: number, b: number): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const d = Math.abs(a - b);
  if (d === 0) return 15;
  return Math.max(0, Math.min(15, Math.floor(-Math.log10(d))));
}

const RAMP: [number, [number, number, number]][] = [
  [0, [15, 23, 42]],
  [0.35, [12, 74, 110]],
  [0.65, [56, 189, 248]],
  [1, [240, 249, 255]],
];

/** A colour for t in [0, 1]: dark slate through sky to near white (the height scale). */
export function heightColour(t: number): string {
  const x = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  for (let i = 1; i < RAMP.length; i++) {
    const [t1, c1] = RAMP[i];
    const [t0, c0] = RAMP[i - 1];
    if (x <= t1) {
      const f = (x - t0) / (t1 - t0);
      const c = c0.map((v, k) => Math.round(v + f * (c1[k] - v)));
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    }
  }
  return 'rgb(240, 249, 255)';
}
