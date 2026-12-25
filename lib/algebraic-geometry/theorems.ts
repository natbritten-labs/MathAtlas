/** Theorems of plane geometry written as polynomial equations, and a prover that asks whether they can fail. */
import { buchberger, isOne, type Step } from './groebner';
import { constant, make, mul, poly, sub, terms, variable, type Poly } from './poly';

export interface Theorem {
  id: 'altitudes' | 'diagonals' | 'nine' | 'pappus' | 'false';
  name: string;
  /** What the letters are. One letter each. */
  letters: string;
  /** Equations that say the figure is what it is meant to be. */
  hypotheses: { eq: string; say: string }[];
  claim: { eq: string; say: string };
  /** Something that must not be zero, or the figure collapses. */
  condition: { eq: string; say: string } | null;
}
export const THEOREMS: Theorem[] = [
  {
    id: 'altitudes',
    name: 'Three altitudes',
    letters: 'xyab',
    hypotheses: [
      { eq: 'x - a', say: 'H is on the altitude from C' },
      { eq: 'x*(a - 1) + y*b', say: 'H is on the altitude from A' },
    ],
    claim: { eq: '(x - 1)*a + y*b', say: 'H is on the altitude from B' },
    condition: null,
  },
  {
    id: 'diagonals',
    name: 'Diagonals of a parallelogram',
    letters: 'pqxyuvw',
    hypotheses: [
      { eq: 'y - w', say: 'CD is parallel to AB' },
      { eq: '(x - u)*w - y*v', say: 'BD is parallel to AC' },
      { eq: 'q*x - p*y', say: 'N is on AD' },
      { eq: 'q*(v - u) - w*(p - u)', say: 'N is on BC' },
    ],
    claim: { eq: '(x - p)^2 + (y - q)^2 - p^2 - q^2', say: 'N is as far from A as from D' },
    condition: { eq: 'u*w', say: 'A, B and C are not in a row' },
  },
  {
    id: 'nine',
    name: 'Nine-point circle',
    letters: 'pqabc',
    hypotheses: [
      { eq: 'p*c + q*b - b*c', say: 'F is on BC' },
      { eq: '(p - a)*b - q*c', say: 'AF is at right angles to BC' },
    ],
    claim: { eq: '2*c*(p^2 + q^2) - (a + b)*c*p - (c^2 - a*b)*q', say: 'F is on the circle through the midpoints of the sides' },
    condition: null,
  },
  {
    id: 'pappus',
    name: 'Pappus',
    letters: 'pqrstuabcd',
    hypotheses: [
      { eq: 'c*p + q - c', say: 'P is on AE' },
      { eq: 'p + a*q - a', say: 'P is on BD' },
      { eq: 'd*r + s - d', say: 'Q is on AF' },
      { eq: 'r + b*s - b', say: 'Q is on CD' },
      { eq: 'd*t + a*u - a*d', say: 'R is on BF' },
      { eq: 'c*t + b*u - b*c', say: 'R is on CE' },
    ],
    claim: { eq: '(r - p)*(u - q) - (t - p)*(s - q)', say: 'P, Q and R are in a row' },
    condition: null,
  },
  {
    id: 'false',
    name: 'Something false',
    letters: 'xab',
    hypotheses: [{ eq: 'x - a', say: 'F is the foot of the altitude from C' }],
    claim: { eq: '2*x - 1', say: 'F is halfway from A to B' },
    condition: null,
  },
];

/** The question "is there a figure that meets the hypotheses and breaks the claim?" as equations with one extra letter t. */
export function counterexampleSystem(th: Theorem, withCondition: boolean): Poly[] {
  const n = th.letters.length;
  const wide = (p: Poly) => make(n + 1, terms(p).map((t) => ({ e: [0, ...t.e], c: t.c })));
  const read = (s: string) => wide(poly(s, th.letters));
  let product = mul(variable(n + 1, 0), read(th.claim.eq));
  if (withCondition && th.condition) product = mul(product, read(th.condition.eq));
  return [...th.hypotheses.map((h) => read(h.eq)), sub(constant(n + 1, 1), product)];
}
export interface Verdict {
  /** True: the equations contradict each other, so no figure over the complex numbers breaks the claim. */
  proved: boolean;
  complete: boolean;
  steps: Step[];
  size: number;
}
export function prove(th: Theorem, withCondition = true): Verdict {
  const run = buchberger(counterexampleSystem(th, withCondition), 'grevlex', { pairs: 3000 });
  const steps: Step[] = [];
  for (;;) {
    const r = run.next();
    if (r.done) return { proved: isOne(r.value.basis), complete: r.value.complete, steps, size: r.value.basis.length };
    steps.push(r.value);
  }
}
