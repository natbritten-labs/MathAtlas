import type { Fn } from './formula';
import { divide, evalPoly, fromRoots, realRoots, trim, type Poly, type Root } from './polynomials';

/** Fractions of polynomials: where they have no value, and what they look like far away. */
export interface Rational {
  top: Poly;
  bottom: Poly;
}

/** A factor shared by top and bottom at x cancels, leaving a hole at height y instead of a pole. */
export interface Hole {
  x: number;
  y: number;
}

interface Pole {
  x: number;
  /** The power of (x − pole) left in the denominator. */
  order: number;
  /** Which way the graph runs off on each side. */
  left: 1 | -1;
  right: 1 | -1;
}

export interface RationalFacts {
  zeros: Root[];
  poles: Pole[];
  holes: Hole[];
  /** Long division: value = quotient + remainder/bottom, so the graph approaches the quotient. */
  quotient: number[];
  remainder: number[];
}

export const rationalFn = ({ top, bottom }: Rational): Fn => (x) => {
  const d = evalPoly(bottom, x);
  const y = evalPoly(top, x) / d;
  return d !== 0 && Number.isFinite(y) ? y : NaN;
};

const SAME = 1e-7;

/** Divide out (x − r) `times` times. */
function cancel(p: Poly, r: number, times: number): number[] {
  let out = trim(p);
  for (let i = 0; i < times; i++) out = divide(out, [-r, 1]).quotient;
  return out;
}

export function analyseRational({ top, bottom }: Rational): RationalFacts {
  const tops = realRoots(top);
  const zeros: Root[] = [];
  const holes: Hole[] = [];
  const poles: Pole[] = [];
  const zeroEverywhere = trim(top).length === 1 && trim(top)[0] === 0;
  const bottoms = realRoots(bottom);
  for (const b of bottoms) {
    const t = tops.find((r) => Math.abs(r.x - b.x) < SAME * Math.max(1, Math.abs(b.x)));
    const shared = zeroEverywhere ? b.multiplicity : Math.min(b.multiplicity, t?.multiplicity ?? 0);
    const restTop = cancel(top, b.x, zeroEverywhere ? 0 : shared);
    const restBottom = cancel(bottom, b.x, b.multiplicity);
    if (shared >= b.multiplicity) {
      holes.push({ x: b.x, y: evalPoly(restTop, b.x) / evalPoly(restBottom, b.x) });
    } else {
      const order = b.multiplicity - shared;
      const right = evalPoly(restTop, b.x) / evalPoly(restBottom, b.x) > 0 ? 1 : -1;
      poles.push({ x: b.x, order, right, left: order % 2 === 0 ? right : right === 1 ? -1 : 1 });
    }
  }
  for (const t of tops) if (!bottoms.some((b) => Math.abs(b.x - t.x) < SAME * Math.max(1, Math.abs(t.x)))) zeros.push(t);
  const { quotient, remainder } = divide(top, bottom);
  return { zeros, poles, holes, quotient: trim(quotient), remainder };
}

/** A rational function given by its zeros, its poles and a multiplier. */
export const fromZerosAndPoles = (zeros: readonly number[], poles: readonly number[], lead: number): Rational => ({
  top: fromRoots(zeros, lead),
  bottom: fromRoots(poles),
});
