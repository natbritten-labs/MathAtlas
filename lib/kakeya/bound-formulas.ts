/**
 * The dimension bounds that are formulas in n, taken from R3_BOUNDS in history.ts, evaluated in
 * every dimension: which is the best of them in ℝⁿ, and where one overtakes another.
 */
import { type DimensionBound, R3_BOUNDS } from './history';

interface FormulaBound {
  who: string;
  year: number;
  formulaText: string;
  kind: DimensionBound['kind'];
  f: (n: number) => number;
}

/** Every bound in R3_BOUNDS that comes with a formula in n, in date order. */
const ALL_FORMULAS: readonly FormulaBound[] = R3_BOUNDS.filter((b) => b.formula && b.formulaText).map((b) => ({
  who: b.who,
  year: b.year,
  formulaText: b.formulaText as string,
  kind: b.kind,
  f: b.formula as (n: number) => number,
}));

/** The formula with the given text, e.g. '(n + 2)/2'. Throws if history.ts has no such formula. */
export function formulaBound(text: string): FormulaBound {
  const b = ALL_FORMULAS.find((f) => f.formulaText === text);
  if (!b) throw new Error(`No bound with formula ${text} in history.ts`);
  return b;
}

/**
 * The four formulas compared on the ℝ³ records chart: the bush, the hairbrush and the two
 * arithmetic bounds that eventually overtake it. (Katz and Tao's Hausdorff formula is in history.ts
 * too, but it never leads below n = 12.)
 */
export const FORMULA_BOUNDS: readonly FormulaBound[] = ['(n + 1)/2', '(n + 2)/2', '13n/25 + 12/25', '(4n + 3)/7'].map(formulaBound);

/** The formula giving the largest value in ℝⁿ (the earliest one wins a tie), or null if none. */
export function bestFormulaAt(n: number): { bound: FormulaBound; value: number } | null {
  let best: { bound: FormulaBound; value: number } | null = null;
  for (const b of FORMULA_BOUNDS) {
    const v = b.f(n);
    if (!Number.isFinite(v)) continue;
    if (!best || v > best.value + 1e-12) best = { bound: b, value: v };
  }
  return best;
}

/** The least integer n ≥ from at which formula `later` is strictly larger than `earlier`, or null up to `max`. */
export function overtakesAt(later: FormulaBound, earlier: FormulaBound, from = 2, max = 1000): number | null {
  for (let n = from; n <= max; n++) if (later.f(n) > earlier.f(n) + 1e-12) return n;
  return null;
}
