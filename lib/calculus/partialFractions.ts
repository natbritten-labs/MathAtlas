/**
 * Partial fractions for rational functions whose denominator splits into
 * real linear factors, repeated or not. Polynomials are arrays of
 * coefficients in ascending order: [c₀, c₁, c₂] is c₀ + c₁x + c₂x².
 *
 * For a simple root r of Q the coefficient of 1/(x − r) is the cover-up value
 * P(r)/Q′(r). For a root of multiplicity m the coefficients of 1/(x − r)ᵏ come
 * from the Taylor expansion of (x − r)ᵐ P(x)/Q(x) about r, computed here by
 * dividing two power series.
 */

export type Poly = number[];

/** Drop trailing (highest-degree) zero coefficients, keeping at least one. */
function trim(p: Poly): Poly {
  const out = [...p];
  while (out.length > 1 && Math.abs(out[out.length - 1]) < 1e-14) out.pop();
  return out;
}

/** Horner evaluation. */
export function polyEval(p: Poly, x: number): number {
  let s = 0;
  for (let i = p.length - 1; i >= 0; i--) s = s * x + p[i];
  return s;
}

function polyMul(a: Poly, b: Poly): Poly {
  const out = new Array(a.length + b.length - 1).fill(0);
  a.forEach((ai, i) => b.forEach((bj, j) => (out[i + j] += ai * bj)));
  return out;
}

/** The monic polynomial ∏ (x − rᵢ). */
export function polyFromRoots(roots: number[]): Poly {
  return roots.reduce<Poly>((p, r) => polyMul(p, [-r, 1]), [1]);
}

function polyDerivative(p: Poly): Poly {
  return p.length <= 1 ? [0] : p.slice(1).map((c, i) => c * (i + 1));
}

/** Long division n = q·d + r with deg r < deg d. */
export function polyDivide(n: Poly, d: Poly): { quotient: Poly; remainder: Poly } {
  const den = trim(d);
  const rem = [...trim(n)];
  const dd = den.length - 1;
  if (rem.length - 1 < dd) return { quotient: [0], remainder: rem };
  const quotient = new Array(rem.length - dd).fill(0);
  for (let k = rem.length - 1; k >= dd; k--) {
    const c = rem[k] / den[dd];
    quotient[k - dd] = c;
    for (let j = 0; j <= dd; j++) rem[k - dd + j] -= c * den[j];
  }
  return { quotient: trim(quotient), remainder: trim(rem.slice(0, Math.max(1, dd))) };
}

/** Coefficients of p in powers of (x − r): p(x) = ∑ cⱼ (x − r)ʲ (repeated synthetic division). */
export function taylorShift(p: Poly, r: number): Poly {
  let work = [...p];
  const out: number[] = [];
  while (work.length) {
    // divide by (x − r); the remainder is the next Taylor coefficient
    const quotient = new Array(work.length - 1).fill(0);
    let carry = 0;
    for (let i = work.length - 1; i >= 0; i--) {
      carry = work[i] + carry * r;
      if (i > 0) quotient[i - 1] = carry;
    }
    out.push(carry);
    work = quotient;
  }
  return out;
}

export interface RootGroup {
  root: number;
  multiplicity: number;
}

/** Sort roots and merge any closer than `tol` into one repeated root (at their mean). */
export function groupRoots(roots: number[], tol = 1e-9): RootGroup[] {
  const sorted = [...roots].sort((a, b) => a - b);
  const groups: { sum: number; members: number[] }[] = [];
  for (const r of sorted) {
    const last = groups[groups.length - 1];
    if (last && r - last.members[last.members.length - 1] < tol) {
      last.members.push(r);
      last.sum += r;
    } else groups.push({ sum: r, members: [r] });
  }
  return groups.map((g) => ({ root: g.sum / g.members.length, multiplicity: g.members.length }));
}

interface PartialFractionTerm {
  root: number;
  /** k in A/(x − r)ᵏ */
  power: number;
  coeff: number;
}

export interface Decomposition {
  /** the polynomial part, from long division when deg P ≥ deg Q */
  quotient: Poly;
  terms: PartialFractionTerm[];
  groups: RootGroup[];
}

/**
 * Decompose P(x)/∏(x − rᵢ) into a polynomial plus ∑ A/(x − r)ᵏ. Roots closer
 * than `tol` are treated as one repeated root.
 */
export function decompose(numer: Poly, roots: number[], tol = 1e-9): Decomposition {
  const groups = groupRoots(roots, tol);
  const Q = groups.reduce<Poly>((p, g) => polyMul(p, polyFromRoots(new Array(g.multiplicity).fill(g.root))), [1]);
  const { quotient, remainder } = polyDivide(numer, Q);
  const terms: PartialFractionTerm[] = [];
  groups.forEach((g, gi) => {
    const others = groups.reduce<Poly>(
      (p, h, hi) => (hi === gi ? p : polyMul(p, polyFromRoots(new Array(h.multiplicity).fill(h.root)))),
      [1]
    );
    const m = g.multiplicity;
    const c = taylorShift(remainder, g.root);
    const d = taylorShift(others, g.root);
    // power series c / d to m terms
    const q: number[] = [];
    for (let k = 0; k < m; k++) {
      let s = c[k] ?? 0;
      for (let j = 1; j <= k; j++) s -= (d[j] ?? 0) * q[k - j];
      q.push(s / d[0]);
    }
    // R/(x − r)ᵐ = ∑ qₖ (x − r)^(k − m)
    for (let k = 0; k < m; k++) terms.push({ root: g.root, power: m - k, coeff: q[k] });
  });
  terms.sort((a, b) => a.root - b.root || a.power - b.power);
  return { quotient, terms, groups };
}

/** The cover-up rule for distinct roots: Aᵢ = P(rᵢ)/Q′(rᵢ). */
export function coverUp(numer: Poly, roots: number[]): number[] {
  const dQ = polyDerivative(polyFromRoots(roots));
  return roots.map((r) => polyEval(numer, r) / polyEval(dQ, r));
}

/** Evaluate the decomposed form at x (it should agree with P/Q away from the roots). */
export function evaluateDecomposition(d: Decomposition, x: number): number {
  let s = polyEval(d.quotient, x);
  for (const t of d.terms) s += t.coeff / (x - t.root) ** t.power;
  return s;
}

/** An antiderivative of the decomposed form: ∫ polynomial + ∑ A ln|x − r| + ∑ A (x − r)^(1−k)/(1 − k). */
export function evaluateAntiderivative(d: Decomposition, x: number): number {
  let s = 0;
  d.quotient.forEach((c, i) => (s += (c * x ** (i + 1)) / (i + 1)));
  for (const t of d.terms) {
    s += t.power === 1 ? t.coeff * Math.log(Math.abs(x - t.root)) : (t.coeff * (x - t.root) ** (1 - t.power)) / (1 - t.power);
  }
  return s;
}
