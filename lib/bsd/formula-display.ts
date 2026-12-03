/**
 * The full Birch and Swinnerton-Dyer formula, laid out term by term for the
 * "The Full Formula" demos.
 *
 *   L⁽ʳ⁾(E, 1) / r!  =  Ω · R · ∏ c_p · #Sha  /  #E(ℚ)²_tors
 *
 * All the mathematics is in ./formula and the files it draws on. This file
 * runs the same computations one term at a time (so a demo can fill the
 * formula in step by step, each term by its own method), solves for Sha,
 * formats the numbers without ever printing NaN, builds the rows of the
 * catalogue table and the columns of the isogeny comparison for 11a.
 */

import { traceOfFrobenius } from '@/lib/langlands/elliptic';
import { analyticRank, leadingTaylorCoefficient } from '@/lib/langlands/lfunction';
import { primesUpTo } from '@/lib/langlands/arith';
import type { CatalogueEntry } from './catalogue';
import { lDataOf, nearestSquare, tamagawaNumbers } from './formula';
import { canonicalHeight, regulator } from './heights';
import { realComponents, realPeriod } from './period';
import { torsionPoints, type TorsionPoint } from './torsion';

/** A Taylor coefficient below this counts as zero when finding the order of vanishing. */
const VANISHING_TOLERANCE = 1e-10;

/** The six cards of the formula, in the order the demo fills them. */
export const TERM_ORDER = ['leading', 'period', 'regulator', 'tamagawa', 'torsion', 'sha'] as const;
export type TermKey = (typeof TERM_ORDER)[number];

/** The lesson that builds each term. */
export const TERM_LESSON: Record<TermKey, { slug: string; title: string }> = {
  leading: { slug: 'the-l-function', title: 'The L-function' },
  period: { slug: 'local-pieces', title: 'The Local Pieces' },
  regulator: { slug: 'measuring-points', title: 'Measuring Points' },
  tamagawa: { slug: 'local-pieces', title: 'The Local Pieces' },
  torsion: { slug: 'points-of-finite-order', title: 'Points of Finite Order' },
  sha: { slug: 'the-missing-points', title: 'Points That Are Not There' },
};

export interface FormulaBreakdown {
  /** Order of vanishing of L(E, s) at s = 1, found numerically. */
  analyticRank: number;
  /** How many Dirichlet coefficients a(n), from point counts, went into the L-value. */
  coefficientCount: number;
  /** L⁽ʳ⁾(E, 1)/r!. */
  leading: number;
  realPeriod: number;
  /** 1 or 2 pieces of the real curve. */
  realComponents: 1 | 2;
  /** Number of generators of the free part found by searching for points. */
  rankFromPoints: number;
  /** Canonical heights of the generators (the diagonal of the height matrix). */
  generatorHeights: number[];
  /** 1 when there are no generators. */
  regulator: number;
  tamagawa: { p: number; c: number }[];
  tamagawaProduct: number;
  torsion: TorsionPoint[];
  torsionOrder: number;
  /** Ω · R · ∏c / tors²: the right side without Sha. */
  rightWithoutSha: number;
  /** L⁽ʳ⁾(E, 1)/r! ÷ (Ω · R · ∏c / tors²): the analytic order of Sha, or null if a term is unusable. */
  shaAnalytic: number | null;
  /** The nearest perfect square to it, and the distance. */
  nearest: { square: number; root: number; error: number } | null;
}

/** Compute one term of the formula, given those before it (Sha needs all the others). */
export function computeStep(entry: CatalogueEntry, key: TermKey, sofar: Partial<FormulaBreakdown>): Partial<FormulaBreakdown> {
  switch (key) {
    case 'leading': {
      const data = lDataOf(entry);
      const r = analyticRank(data, VANISHING_TOLERANCE);
      return { analyticRank: r, coefficientCount: data.coefficients.length - 1, leading: leadingTaylorCoefficient(data, r) };
    }
    case 'period':
      return { realPeriod: realPeriod(entry.curve), realComponents: realComponents(entry.curve) };
    case 'regulator':
      return {
        rankFromPoints: entry.generators.length,
        generatorHeights: entry.generators.map((G) => canonicalHeight(entry.curve, G)),
        regulator: regulator(entry.curve, entry.generators),
      };
    case 'tamagawa': {
      const tamagawa = tamagawaNumbers(entry);
      return { tamagawa, tamagawaProduct: tamagawa.reduce((s, t) => s * t.c, 1) };
    }
    case 'torsion': {
      const torsion = torsionPoints(entry.curve);
      return { torsion, torsionOrder: torsion.length };
    }
    case 'sha': {
      const { leading, realPeriod: omega, regulator: reg, tamagawaProduct: c, torsionOrder: t } = sofar;
      if (leading === undefined || omega === undefined || reg === undefined || c === undefined || t === undefined) {
        return { rightWithoutSha: NaN, shaAnalytic: null, nearest: null };
      }
      const rightWithoutSha = (omega * reg * c) / (t * t);
      const sha = solveForSha(leading, rightWithoutSha);
      return { rightWithoutSha, shaAnalytic: sha, nearest: sha === null ? null : nearestSquare(sha) };
    }
  }
}

/** leading ÷ (Ω · R · ∏c / tors²), or null when that is not a positive finite number. */
export function solveForSha(leading: number, rightWithoutSha: number): number | null {
  if (!Number.isFinite(leading) || !Number.isFinite(rightWithoutSha) || rightWithoutSha <= 0) return null;
  const sha = leading / rightWithoutSha;
  return Number.isFinite(sha) && sha > 0 ? sha : null;
}

/** Every term, computed in the order of TERM_ORDER. */
export function computeBreakdown(entry: CatalogueEntry): FormulaBreakdown {
  let sofar: Partial<FormulaBreakdown> = {};
  for (const key of TERM_ORDER) sofar = { ...sofar, ...computeStep(entry, key, sofar) };
  return sofar as FormulaBreakdown;
}

/** The value a card shows for a term, or null if it has not been computed. */
export function termValue(b: Partial<FormulaBreakdown>, key: TermKey): number | null {
  const v =
    key === 'leading' ? b.leading
    : key === 'period' ? b.realPeriod
    : key === 'regulator' ? b.regulator
    : key === 'tamagawa' ? b.tamagawaProduct
    : key === 'torsion' ? b.torsionOrder
    : b.shaAnalytic;
  return v === undefined || v === null || !Number.isFinite(v) ? null : v;
}

/** The LMFDB reference value for a card, where the catalogue holds one. */
export function lmfdbValue(entry: CatalogueEntry, key: TermKey): number | null {
  const ref = entry.ref;
  if (key === 'sha') return entry.sha;
  if (!ref) return null;
  const v = key === 'leading' ? ref.special : key === 'period' ? ref.realPeriod : key === 'regulator' ? ref.regulator : key === 'torsion' ? ref.torsion : undefined;
  return v ?? null;
}

// ─── Formatting ──────────────────────────────────────────────────────────────

const SUPER: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

/** 10⁻¹² and the like, with real superscripts. */
export function powerOfTen(exponent: number): string {
  return '10' + String(exponent).split('').map((ch) => SUPER[ch] ?? ch).join('');
}

/** A value to a fixed number of decimals with a real minus sign, or "—" if it is not finite. */
export function formatFixed(x: number | null | undefined, decimals: number): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(decimals);
  return (Number(s) === 0 ? s.replace(/^-/, '') : s).replace(/^-/, '−');
}

/** A small positive distance as "3 × 10⁻¹¹" (one significant figure), "below 10⁻¹⁵" at rounding level, or "—". */
export function formatDistance(d: number | null | undefined): string {
  if (d === null || d === undefined || !Number.isFinite(d) || d < 0) return '—';
  if (d < 1e-15) return 'below 10⁻¹⁵';
  const exponent = Math.floor(Math.log10(d));
  let mantissa = Math.round(d / Math.pow(10, exponent));
  let e = exponent;
  if (mantissa >= 10) {
    mantissa = 1;
    e += 1;
  }
  if (e >= -2 && e <= 2) return formatFixed(d, Math.max(0, 2 - e));
  return mantissa === 1 ? powerOfTen(e) : `${mantissa} × ${powerOfTen(e)}`;
}

/** The torsion points as text: "O, (5, 5), (5, −6), …" (whole-number or fractional coordinates). */
export function formatTorsionPoint(P: TorsionPoint): string {
  if (P.point === null) return 'O';
  const f = (v: { num: bigint; den: bigint }) => {
    const s = v.den === BigInt(1) ? v.num.toString() : `${v.num.toString()}/${v.den.toString()}`;
    return s.replace(/^-/, '−');
  };
  return `(${f(P.point.x)}, ${f(P.point.y)})`;
}

// ─── The catalogue table ─────────────────────────────────────────────────────

export interface ShaSummary {
  count: number;
  /** Largest distance from a perfect square over the rows. */
  worstDistance: number;
  /** Every row's order of Sha within `tolerance` of a perfect square. */
  allSquares: boolean;
  /** Labels whose order of Sha is a square above 1. */
  nontrivial: string[];
}

/** What the catalogue table's readout says about its rows. */
export function summariseSha(rows: { label: string; b: FormulaBreakdown }[], tolerance = 1e-6): ShaSummary {
  let worst = 0;
  let all = rows.length > 0;
  const nontrivial: string[] = [];
  for (const { label, b } of rows) {
    if (!b.nearest) {
      all = false;
      worst = Infinity;
      continue;
    }
    worst = Math.max(worst, b.nearest.error);
    if (b.nearest.error >= tolerance) all = false;
    if (b.nearest.square > 1) nontrivial.push(label);
  }
  return { count: rows.length, worstDistance: worst, allSquares: all, nontrivial };
}

/** Vertical position (0 at the bottom, 1 at the top) of a value on the log-scale plot of Sha from lo to hi. */
export function logPosition(value: number, lo: number, hi: number): number {
  if (!(value > 0) || !(lo > 0) || !(hi > lo)) return 0;
  const t = (Math.log(value) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
  return Math.max(0, Math.min(1, t));
}

// ─── The isogeny class 11a ───────────────────────────────────────────────────

/** The three curves of conductor 11, linked by isogenies of degree 5. */
export const ISOGENY_CLASS_11 = ['11a1', '11a2', '11a3'] as const;

/** a_p for each curve at each prime up to pMax, and whether every column agrees. */
export function apTable(entries: readonly CatalogueEntry[], pMax: number): { primes: number[]; rows: number[][]; allAgree: boolean } {
  const primes = primesUpTo(pMax);
  const rows = entries.map((e) => primes.map((p) => traceOfFrobenius(e.curve, p)));
  const allAgree = primes.every((_, j) => rows.every((row) => row[j] === rows[0][j]));
  return { primes, rows, allAgree };
}

export interface BalanceColumn {
  omega: number;
  tamagawaProduct: number;
  torsionOrder: number;
  /** Ω · ∏c / tors²: what the formula sets equal to L(E, 1) for a rank-0 curve with Sha trivial. */
  product: number;
  /** L(E, 1) from this curve's own point counts. */
  lValue: number;
}

/** One column of the isogeny comparison, from a breakdown of a rank-0 curve. */
export function balanceColumn(b: FormulaBreakdown): BalanceColumn {
  return {
    omega: b.realPeriod,
    tamagawaProduct: b.tamagawaProduct,
    torsionOrder: b.torsionOrder,
    product: balanceProduct(b.realPeriod, b.tamagawaProduct, b.torsionOrder),
    lValue: b.leading,
  };
}

/** Ω · c / t², NaN-free: non-finite or zero torsion gives NaN only if the inputs were unusable. */
export function balanceProduct(omega: number, c: number, torsion: number): number {
  if (!(torsion > 0)) return NaN;
  return (omega * c) / (torsion * torsion);
}

/**
 * Tilt of the balance beam in radians: zero when the pans weigh the same,
 * growing with the log of their ratio and saturating at ±maxAngle. Positive
 * means the first pan is heavier (sits lower).
 */
export function beamAngle(left: number, right: number, maxAngle = 0.35): number {
  if (!(left > 0) || !(right > 0)) return 0;
  return maxAngle * Math.tanh(0.6 * Math.log(left / right));
}
