/** Polynomials given by coefficients, constant term first. */
import { abs, add, cx, div, isFinite2, mul, ONE, polar, scale, sub, ZERO, type Complex } from './arithmetic';

export function evalPoly(p: readonly Complex[], z: Complex): Complex {
  let v = ZERO;
  for (let k = p.length - 1; k >= 0; k--) v = add(mul(v, z), p[k]);
  return v;
}

export function fromRoots(roots: readonly Complex[]): Complex[] {
  let p: Complex[] = [ONE];
  for (const r of roots) {
    const q: Complex[] = [ZERO, ...p];
    p.forEach((c, k) => (q[k] = sub(q[k], mul(r, c))));
    p = q;
  }
  return p;
}

/** All roots, by the Aberth–Ehrlich iteration with a final Newton polish. */
export function polyRoots(coefficients: readonly Complex[]): Complex[] {
  let n = coefficients.length - 1;
  while (n > 0 && abs(coefficients[n]) === 0) n--;
  if (n < 1) return [];
  const p = coefficients.slice(0, n + 1).map((c) => div(c, coefficients[n]));
  const d = p.slice(1).map((c, k) => scale(c, k + 1));
  // Fujiwara's bound on the size of the roots
  const bound = 2 * Math.max(...p.slice(0, n).map((c, k) => abs(c) ** (1 / (n - k))), 1e-12);
  const z = Array.from({ length: n }, (_, k) => polar(0.6 * bound * (1 - (0.3 * k) / n), (2 * Math.PI * k) / n + 0.4));
  for (let step = 0; step < 300; step++) {
    let moved = 0;
    for (let k = 0; k < n; k++) {
      const v = evalPoly(p, z[k]);
      if (abs(v) === 0) continue;
      const newton = div(v, evalPoly(d, z[k]));
      let s = ZERO;
      for (let j = 0; j < n; j++) if (j !== k) s = add(s, div(ONE, sub(z[k], z[j])));
      const w = isFinite2(newton) ? div(newton, sub(ONE, mul(newton, s))) : cx(1e-3 * bound, 1e-3 * bound);
      if (!isFinite2(w)) continue;
      z[k] = sub(z[k], w);
      moved = Math.max(moved, abs(w));
    }
    if (moved < 1e-15 * bound) break;
  }
  return z;
}
