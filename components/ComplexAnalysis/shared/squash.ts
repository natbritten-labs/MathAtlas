import { abs, scale, type Complex } from '@/lib/complex/arithmetic';

/**
 * Pull far points in and push near ones out along rays from 0, so that a curve ranging over many
 * sizes fits one picture. Directions are exact, so turns round 0 can be read off.
 */
export function squash(w: Complex, middle: number): Complex {
  const r = abs(w);
  if (!(r > 0) || !Number.isFinite(r)) return w;
  const t = (r / middle) ** 0.6;
  return scale(w, (2 * t) / (1 + t) / r);
}

/** The typical size of a curve's points. */
export function middleSize(curve: readonly Complex[]): number {
  const sizes = curve.map(abs).filter((v) => v > 0 && Number.isFinite(v)).sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)] || 1;
}
