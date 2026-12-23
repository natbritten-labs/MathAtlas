/**
 * Two independent computations. The arithmetic side counts points on an elliptic curve modulo primes.
 * The analytic side multiplies out products of the eta function. `matchCurve` compares any curve the
 * reader types against the forms in the bank, using the counts alone.
 */
import { factor } from '@/lib/abc/factor';
import { countPointsModP } from '@/lib/abc/frey';
import { globalData, invariants, type GlobalData, type Weierstrass } from '@/lib/abc/tate';
import { primesUpTo } from '@/lib/langlands/arith';
import { CURVES } from '@/lib/langlands/elliptic';
import { etaQuotient, type EtaFactor } from '@/lib/langlands/qseries';

export interface BankForm {
  level: number;
  eta: readonly EtaFactor[];
  label: string;
  coefficients: Float64Array;
}

const TERMS = 200;

/** The eight weight-2 newforms in the catalogue that are products of eta functions, multiplied out to q²⁰⁰. */
export const FORM_BANK: readonly BankForm[] = CURVES.flatMap((c) =>
  c.eta && c.etaLabel ? [{ level: c.conductor, eta: c.eta, label: c.etaLabel, coefficients: etaQuotient(c.eta, TERMS) }] : [],
);

export type Coefficients = readonly [number, number, number, number, number];

export const toWeierstrass = (a: Coefficients): Weierstrass => a.map((x) => BigInt(x)) as unknown as Weierstrass;

/** Conductor and local data of an integral model, or null when the curve is singular. */
export function curveData(A: Weierstrass): GlobalData | null {
  const { disc } = invariants(A);
  if (disc === BigInt(0)) return null;
  const f = factor(disc);
  return f.complete
    ? globalData(
        A,
        f.factors.map((x) => x.p),
      )
    : null;
}

export interface FormMatch {
  form: BankForm;
  /** Good primes compared before the first disagreement, and the prime where it came. */
  agreed: number;
  failsAt: number | null;
}

export interface MatchReport {
  conductor: number;
  primes: number[];
  /** aₚ = p + 1 − Nₚ at each good prime. */
  traces: number[];
  matches: FormMatch[];
  winner: BankForm | null;
}

/** Compare a curve's point counts with every form in the bank at the primes up to 199 dividing neither the conductor nor the model's discriminant. */
export function matchCurve(a: Coefficients): MatchReport | null {
  const A = toWeierstrass(a);
  const data = curveData(A);
  if (!data) return null;
  const { disc } = invariants(A);
  const primes = primesUpTo(TERMS - 1).filter((p) => disc % BigInt(p) !== BigInt(0));
  const traces = primes.map((p) => p + 1 - countPointsModP(A, p));
  const matches = FORM_BANK.map((form) => {
    const usable = primes.map((p, i) => ({ p, t: traces[i] })).filter(({ p }) => form.level % p !== 0);
    const bad = usable.findIndex(({ p, t }) => form.coefficients[p] !== t);
    return { form, agreed: bad < 0 ? usable.length : bad, failsAt: bad < 0 ? null : usable[bad].p };
  });
  return { conductor: Number(data.conductor), primes, traces, matches, winner: matches.find((m) => m.failsAt === null)?.form ?? null };
}
