import { abs, add, cx, polar, type Complex } from '@/lib/complex/arithmetic';
import { streamline, velocity, type Body } from '@/lib/complex/flow';
import { insidePolygon } from '@/lib/complex/zipper';
import type { View } from '@/lib/complex/portrait';
import { heatImage } from '../shared/heat';

/** Streamlines entering evenly spaced across the stream, well upstream of the body. */
export function airStreams(body: Body, alpha: number, gamma: number, half: number, lines = 17, step = 0.05): Complex[][] {
  const far = polar(1.25 * half, alpha + Math.PI);
  return Array.from({ length: lines }, (_, k) => streamline(body, add(far, polar(1.3 * half * ((2 * (k + 0.5)) / lines - 1), alpha + Math.PI / 2)), alpha, gamma, 1.4 * half, step));
}

/** Pressure compared with still upstream air: 1 − speed², from −3 (cold blue) to 1 (hot orange). */
export function pressureImage(body: Body, alpha: number, gamma: number, view: View, n = 90): HTMLCanvasElement | null {
  return heatImage((x, y) => {
    if (insidePolygon(body.outline, cx(x, y))) return 0;
    const zeta = body.toCircle(cx(x, y));
    if (!(abs(zeta) >= 1)) return 0;
    const v = velocity(body, zeta, alpha, gamma);
    const p = 1 - v.re * v.re - v.im * v.im;
    return p > 0 ? p : p / 2.5;
  }, view, n);
}
