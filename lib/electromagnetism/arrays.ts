/** Aerials that work together: the pattern of any arrangement of equal sources. Lengths in wavelengths. */

export interface Aerial {
  x: number;
  y: number;
  /** Phase lead, radians. */
  phase: number;
}
/** Phases that make every wave arrive in step in the direction `angle`. */
export const steer = (a: readonly { x: number; y: number }[], angle: number): number[] => a.map((s) => -2 * Math.PI * (s.x * Math.cos(angle) + s.y * Math.sin(angle)));
/** Or in step at one point, which focuses them there. */
export const focus = (a: readonly { x: number; y: number }[], x: number, y: number): number[] => a.map((s) => 2 * Math.PI * Math.hypot(x - s.x, y - s.y));

/** Far-field intensity in a direction, 1 when all n add in step. */
export function pattern(a: readonly Aerial[], angle: number): number {
  let re = 0;
  let im = 0;
  for (const s of a) {
    const p = 2 * Math.PI * (s.x * Math.cos(angle) + s.y * Math.sin(angle)) + s.phase;
    re += Math.cos(p);
    im += Math.sin(p);
  }
  return (re * re + im * im) / Math.max(1, a.length) ** 2;
}
export interface Beam {
  /** Direction of the strongest lobe, its width at half power (radians) and its gain over a single source in the plane. */
  peak: number;
  width: number;
  gain: number;
  /** Other lobes at least `tie` as strong as the main one. */
  rivals: number;
}
/** With `half`, a wall behind lets nothing out backwards (x < 0). */
export function analyse(a: readonly Aerial[], n = 1440, tie = 0.9, half = false): Beam {
  const p = Array.from({ length: n }, (_, i) => (half && i > n / 4 && i < (3 * n) / 4 ? 0 : pattern(a, (2 * Math.PI * i) / n)));
  let top = 0;
  p.forEach((v, i) => (top = v > p[top] + 1e-9 ? i : top));
  const mean = p.reduce((s, v) => s + v, 0) / n;
  const level = p[top] / 2;
  let l = 0;
  let r = 0;
  while (l < n && p[(top - l + n) % n] > level) l++;
  while (r < n && p[(top + r) % n] > level) r++;
  let rivals = 0;
  for (let i = 0; i < n; i++) {
    const near = Math.min(Math.abs(i - top), n - Math.abs(i - top));
    if (near > Math.min(l, r) && p[i] > tie * p[top] && p[i] >= p[(i + 1) % n] && p[i] > p[(i - 1 + n) % n]) rivals++;
  }
  return { peak: (2 * Math.PI * top) / n, width: (2 * Math.PI * Math.min(n, l + r - 1)) / n, gain: mean > 0 ? p[top] / mean : 1, rivals };
}
