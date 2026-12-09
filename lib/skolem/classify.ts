/**
 * Which method decides a given recurrence? A classifier for low orders, following the case analysis
 * of Mignotte–Shorey–Tijdeman (1984) and Vereshchagin (1985) as presented in the 2026 survey of
 * Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and Worrell:
 *
 *  - degenerate: split into the subsequences u(Ln + r), each non-degenerate, and classify those;
 *  - one real root strictly largest: an explicit threshold (lib/skolem/dominant.ts);
 *  - a conjugate pair strictly largest, or a pair and a real root on one circle: Baker’s theorem
 *    bounds how close the dominant part can come to zero (lib/skolem/baker.ts);
 *  - two conjugate pairs on one circle: a p-adic place where at most two roots dominate (always
 *    exists at order 4, by Lemma 24 of the survey; at order 5 it may not, and that is the wall).
 */
import { analyseDegeneracy, subsequence } from './degenerate';
import { type PairAnalysis, analysePair, bakerHorizon } from './baker';
import { analyseDominant, minimalRecurrence, zerosBelow } from './dominant';
import { type Recurrence, charPoly, order } from './recurrence';
import { type Shape, type ShapeReport, decidedByKnownMethods, dominantShape } from './shapes';

export type Method =
  /** Every term zero, or a root at 0 (excluded by the demos). */
  | 'trivial'
  | 'threshold'
  | 'baker'
  | 'padic-place'
  | 'split'
  /** Order 5, all roots on one circle (Lipton et al., LICS 2022), or repeated roots at order 5. */
  | 'special'
  | 'open';

export interface PieceReport {
  r: number;
  shape: Shape | 'zero';
  decided: boolean;
}

export interface Classification {
  order: number;
  minimalOrder: number;
  shape: Shape | 'zero' | 'root-at-zero';
  report: ShapeReport | null;
  method: Method;
  decided: boolean;
  /** For 'threshold': N with u(n) ≠ 0 for n ≥ N, and the zeros below it. */
  threshold: number | null;
  zeros: number[];
  /** For a dominant pair: ρ, K and Baker’s horizon for an illustrative C = 10¹². */
  pair: (PairAnalysis & { horizon: number }) | null;
  /** For 'split': the period and the shape of each subsequence. */
  period: number | null;
  pieces: PieceReport[];
}

/** Classify a recurrence of order at most 6 by the method that decides it. */
export function classify(rec: Recurrence, searchTo = 2000): Classification {
  const k = order(rec);
  const minimal = minimalRecurrence(rec);
  const base = { order: k, threshold: null, zeros: [] as number[], pair: null, period: null, pieces: [] as PieceReport[] };
  if (!minimal) return { ...base, minimalOrder: 0, shape: 'zero', report: null, method: 'trivial', decided: true };
  const m = order(minimal);
  if (minimal.coeffs[m - 1] === BigInt(0)) return { ...base, minimalOrder: m, shape: 'root-at-zero', report: null, method: 'trivial', decided: true };
  const report = dominantShape(charPoly(minimal.coeffs));
  const decided = decidedByKnownMethods(report);
  const found = zerosBelow(minimal, searchTo).zeros;
  const common = { ...base, minimalOrder: m, shape: report.shape, report, decided, zeros: found };
  switch (report.shape) {
    case 'degenerate': {
      const L = analyseDegeneracy(minimal.coeffs).period;
      const pieces: PieceReport[] = [];
      for (let r = 0; r < Math.min(L, 24); r++) {
        const sub = minimalRecurrence(subsequence(minimal, L, r));
        if (!sub) {
          pieces.push({ r, shape: 'zero', decided: true });
          continue;
        }
        const s = dominantShape(charPoly(sub.coeffs));
        pieces.push({ r, shape: s.shape, decided: decidedByKnownMethods(s) });
      }
      return { ...common, method: 'split', period: L, pieces };
    }
    case 'single-real': {
      const a = analyseDominant(minimal);
      const N = a.threshold;
      return { ...common, method: 'threshold', threshold: N, zeros: N !== null ? zerosBelow(minimal, N).zeros : found };
    }
    case 'conjugate-pair': {
      const pa = analysePair(minimal);
      return { ...common, method: 'baker', pair: pa ? { ...pa, horizon: bakerHorizon(pa, 12) } : null };
    }
    case 'three-on-circle':
      return { ...common, method: 'baker' };
    case 'two-pairs':
    case 'two-pairs-and-smaller':
      return { ...common, method: report.padicPrime !== null ? 'padic-place' : 'open' };
    case 'five-on-circle':
    case 'repeated-crowded':
      return { ...common, method: decided ? 'special' : 'open' };
    default:
      return { ...common, method: decided ? 'padic-place' : 'open' };
  }
}
