import { addR, deg, discriminant, divP, monic, mulP, num, rat, trim, type Poly, type Rat } from '@/lib/galois/exact';
import { integral } from '@/lib/galois/finder';
import { add, cx, div, mul, sub, type Complex } from '@/lib/complex/arithmetic';
import type { Perm } from '@/lib/group-theory/perm';

/** The sets of roots that a group of shuffles moves among themselves, largest first. */
export function orbitsOf(perms: readonly Perm[], n: number): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let i = 0; i < n; i++) if (!seen.has(i)) { const o = [...new Set(perms.map((p) => p[i]))].sort((a, b) => a - b); o.forEach((j) => seen.add(j)); out.push(o); }
  return out.sort((a, b) => b.length - a.length);
}
/** h(g(x)) modulo f. */
export function into(h: Poly, g: Poly, f: Poly): Rat[] {
  return [...h].reverse().reduce<Rat[]>((s, c) => { const t = divP(mulP(s, g), f).r; if (!t.length) return trim([c]); return trim([addR(t[0], c), ...t.slice(1)]); }, []);
}
/**
 * The polynomial h of lowest degree with h(A) = B, if B lies in ℚ(A). It takes every root to the place where the
 * group sends B when it sends A there, so it is found from its values. The coefficients are fractions whose
 * denominators divide the discriminant (for whole-number equations); what comes out is checked exactly.
 */
export function rootFromRoot(p: Poly, roots: readonly Complex[], perms: readonly Perm[], a: number, b: number): Rat[] | null {
  if (perms.some((g) => g[a] === a && g[b] !== b)) return null;
  const f = monic(p);
  const n = deg(f);
  const goes = roots.map((_, i) => perms.find((g) => g[a] === i)?.[b]);
  if (goes.some((v) => v === undefined)) return null;
  let sum = Array.from({ length: n }, () => cx(0));
  roots.forEach((r, i) => {
    let part: Complex[] = [cx(1)];
    let under = cx(1);
    roots.forEach((s, j) => { if (j === i) return; part = [cx(0), ...part].map((c, k) => sub(c, k < part.length ? mul(part[k], s) : cx(0))); under = mul(under, sub(r, s)); });
    const k = div(roots[goes[i]!], under);
    sum = sum.map((c, j) => add(c, mul(part[j], k)));
  });
  const { a: lead } = integral(f);
  const D = Math.abs(num(discriminant(f))) * Number(lead) ** (n * n);
  if (!(D < 1e13)) return null;
  const h = trim(sum.map((c) => rat(Math.round(c.re * D), Math.round(D))));
  // Exact check that f(h(x)) is a multiple of f, and that h really sends A to B.
  if (into(f, h, f).length) return null;
  const at = h.reduceRight<Complex>((s, c) => add(mul(s, roots[a]), cx(num(c))), cx(0));
  return Math.hypot(at.re - roots[b].re, at.im - roots[b].im) < 1e-6 * (1 + Math.hypot(roots[b].re, roots[b].im)) ? h : null;
}
export const valueAt = (h: Poly, x: number) => h.reduceRight((s, c) => s * x + num(c), 0);
