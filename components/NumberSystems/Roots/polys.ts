import { cx, evalPoly, polyRoots, type Complex } from '@/lib/number-systems/roots';

/** Examples with leading coefficient 1, constant term first. */
export const POLYS: { id: string; name: string; p: Complex[] }[] = [
  { id: 'five', name: 'z^5 − z + 1', p: [cx(1), cx(-1), cx(0), cx(0), cx(0), cx(1)] },
  { id: 'three', name: 'z^3 − 2z + 1.5', p: [cx(1.5), cx(-2), cx(0), cx(1)] },
  { id: 'two', name: 'z^2 + z + 1', p: [cx(1), cx(1), cx(1)] },
  { id: 'four', name: 'z^4 + (1 + i)z^2 − 1', p: [cx(-1), cx(0), cx(1, 1), cx(0), cx(1)] },
];
/** Values of coefficient k at which two roots meet, with the others held: where p and its derivative vanish together. */
export function meetings(p: readonly Complex[], k: number): Complex[] {
  // With r = p − c z^k, both vanish when z r′ − k r = 0, and then c = −r/z^k.
  const q = p.map((c, j) => (j === k ? cx(0) : cx((j - k) * c.re, (j - k) * c.im)));
  const list = k === 0 ? q.slice(1) : q;
  const r = p.map((c, j) => (j === k ? cx(0) : c));
  return polyRoots(list).filter((z) => k === 0 || Math.hypot(z.re, z.im) > 1e-4).map((z) => {
    const v = evalPoly(r, z);
    let d = cx(1);
    for (let i = 0; i < k; i++) d = cx(d.re * z.re - d.im * z.im, d.re * z.im + d.im * z.re);
    const n = d.re * d.re + d.im * d.im;
    return cx(-(v.re * d.re + v.im * d.im) / n, -(v.im * d.re - v.re * d.im) / n);
  });
}
