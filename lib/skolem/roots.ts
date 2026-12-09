/**
 * Roots of integer polynomials, numerically but with care.
 *
 * Repeated roots are the classic way root finders fail (they converge slowly and inaccurately, and a
 * double root can come out as two roots a little apart). So the polynomial is first split exactly into
 * square-free factors by Yun's algorithm in BigInt: each factor has only simple roots, which the
 * Aberth–Ehrlich iteration finds quickly and accurately, and each root then carries its exact
 * multiplicity. Integer roots are snapped to the exact integer after an exact check, and non-real
 * roots are made exact conjugate pairs, so equal moduli of conjugates are exact too.
 */
import { C, type Complex, cabs, carg, cconj, cdiv, cmul, cpolyEval, csub } from './complex';
import { type Poly, evalAt, squarefreeFactors, trim } from './poly';

export interface Root {
  z: Complex;
  multiplicity: number;
  modulus: number;
  arg: number;
  /** True when z is an integer, checked exactly. */
  exactInteger: boolean;
}

/** Simple roots of a square-free polynomial with float coefficients, by the Aberth–Ehrlich method. */
export function aberth(coeffs: readonly number[], maxIter = 500): Complex[] {
  const n = coeffs.length - 1;
  if (n < 1) return [];
  const lc = coeffs[n];
  const a = coeffs.map((c) => c / lc);
  if (n === 1) return [C(-a[0])];
  const da = a.slice(1).map((c, i) => c * (i + 1));
  // Start on a circle of the Cauchy radius, at angles offset so no start sits on the real axis.
  let radius = 0;
  for (let i = 0; i < n; i++) radius = Math.max(radius, Math.abs(a[i]));
  radius = Math.min(1 + radius, 1e6);
  const r0 = Math.max(radius * 0.5, 0.5);
  let z: Complex[] = Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n + 0.4;
    return C(r0 * Math.cos(t), r0 * Math.sin(t));
  });
  for (let iter = 0; iter < maxIter; iter++) {
    let maxStep = 0;
    const next: Complex[] = [];
    for (let i = 0; i < n; i++) {
      const p = cpolyEval(a, z[i]);
      const dp = cpolyEval(da, z[i]);
      if (cabs(p) === 0) {
        next.push(z[i]);
        continue;
      }
      const ratio = cdiv(p, dp);
      let sum = C(0);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const inv = cdiv(C(1), csub(z[i], z[j]));
        sum = { re: sum.re + inv.re, im: sum.im + inv.im };
      }
      const denom = csub(C(1), cmul(ratio, sum));
      const w = cdiv(ratio, denom);
      const stepOk = Number.isFinite(w.re) && Number.isFinite(w.im);
      const zn = stepOk ? csub(z[i], w) : z[i];
      maxStep = Math.max(maxStep, stepOk ? cabs(w) / Math.max(1, cabs(zn)) : 0);
      next.push(zn);
    }
    z = next;
    if (maxStep < 1e-15) break;
  }
  // A few Newton steps to polish.
  return z.map((root) => {
    let x = root;
    for (let k = 0; k < 3; k++) {
      const p = cpolyEval(a, x);
      const dp = cpolyEval(da, x);
      if (cabs(dp) === 0) break;
      const w = cdiv(p, dp);
      if (!Number.isFinite(w.re) || !Number.isFinite(w.im)) break;
      x = csub(x, w);
    }
    return x;
  });
}

/** Make the roots of a real square-free polynomial exactly conjugate-symmetric, and real roots exactly real. */
function symmetrise(roots: Complex[]): Complex[] {
  const out: Complex[] = [];
  const used = new Array(roots.length).fill(false);
  const order = roots.map((_, i) => i).sort((i, j) => roots[j].im - roots[i].im);
  for (const i of order) {
    if (used[i]) continue;
    used[i] = true;
    const r = roots[i];
    const scale = Math.max(1, cabs(r));
    if (Math.abs(r.im) <= 1e-9 * scale) {
      out.push(C(r.re));
      continue;
    }
    // Pair with the unused root closest to the conjugate.
    let best = -1;
    let bestD = Infinity;
    for (let j = 0; j < roots.length; j++) {
      if (used[j]) continue;
      const d = cabs(csub(roots[j], cconj(r)));
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    if (best < 0) {
      out.push(r);
      continue;
    }
    used[best] = true;
    const re = (r.re + roots[best].re) / 2;
    const im = (Math.abs(r.im) + Math.abs(roots[best].im)) / 2;
    out.push(C(re, im), C(re, -im));
  }
  return out;
}

/**
 * All roots of an integer polynomial with their multiplicities, sorted by modulus (largest first,
 * then by argument). A root at 0 is included when the constant term vanishes.
 */
export function polyRoots(p: Poly): Root[] {
  const poly = trim(p);
  const out: Root[] = [];
  for (const { factor, multiplicity } of squarefreeFactors(poly)) {
    const f = factor.map((c) => Number(c));
    const found = symmetrise(aberth(f));
    const snapped = new Set<number>();
    for (const z0 of found) {
      let z = z0;
      let exactInteger = false;
      if (z.im === 0 && Math.abs(z.re) < 1e12) {
        const n = Math.round(z.re);
        const close = Math.abs(z.re - n) < 1e-6 * Math.max(1, Math.abs(z.re)) + 1e-6;
        if (close && !snapped.has(n) && evalAt(factor, BigInt(n)) === BigInt(0)) {
          snapped.add(n);
          z = C(n);
          exactInteger = true;
        }
      }
      out.push({ z, multiplicity, modulus: cabs(z), arg: carg(z), exactInteger });
    }
  }
  return out.sort((a, b) => b.modulus - a.modulus || b.arg - a.arg);
}

/** Group roots whose moduli agree to a relative tolerance, largest modulus first. */
export function groupByModulus(roots: readonly Root[], relTol = 1e-9): Root[][] {
  const groups: Root[][] = [];
  for (const r of [...roots].sort((a, b) => b.modulus - a.modulus)) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(g[0].modulus - r.modulus) <= relTol * Math.max(1, g[0].modulus)) g.push(r);
    else groups.push([r]);
  }
  return groups;
}

/** The roots of largest modulus. */
export function dominantGroup(roots: readonly Root[]): Root[] {
  return groupByModulus(roots)[0] ?? [];
}

/** Total multiplicity of a set of roots. */
export const countWithMultiplicity = (roots: readonly Root[]): number => roots.reduce((s, r) => s + r.multiplicity, 0);
