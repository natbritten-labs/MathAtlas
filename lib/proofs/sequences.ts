/**
 * The ε–N game for “aₙ → c”: a sceptic names ε > 0, a prover answers with N, and the sceptic
 * wins by finding some n ≥ N with |aₙ − c| ≥ ε. The statement “for every ε there is an N” is
 * true exactly when the prover can always answer.
 *
 * Both players are computed. The computer as prover uses a proved tail bound B(n) ≥ |aₘ − ℓ| for
 * every m ≥ n (ℓ the true limit) and the triangle inequality, so its N is certified, not guessed:
 * every n ≥ N has |aₙ − c| ≤ B(N) + |ℓ − c| < ε. The computer as sceptic scans terms for a
 * violation and, when the claim is wrong, picks ε as half the limsup of |aₙ − c|, which no N can
 * beat. Each sequence’s bound is proved in the lesson’s deep dive.
 */

export interface Sequence {
  id: string;
  label: string;
  /** The true limit, or null if the sequence diverges. */
  limit: number | null;
  limitLabel: string;
  /** aₙ for n ≥ 1. */
  term: (n: number) => number;
  /** A proved bound on |aₘ − limit| for every m ≥ n, non-increasing in n. */
  bound?: (n: number) => number;
  boundLabel?: string;
  /** For a divergent sequence: limsup of |aₙ − c|. */
  limsupDistance?: (c: number) => number;
  /**
   * The wrong limit offered to the reader is limit + offClaim. Its sign puts the wrong limit on
   * the side away from the terms (infinitely often), so |aₙ − c| ≥ |offClaim| for infinitely
   * many n and the prover rightly concedes every ε ≤ |offClaim|, ε = |offClaim| included.
   */
  offClaim?: number;
}

/** The size of the error in the wrong claims. */
export const OFF_BY = 0.1;

export const SEQUENCES: Sequence[] = [
  { id: 'alternating-reciprocal', label: '(−1)ⁿ/n', limit: 0, limitLabel: '0', term: (n) => (n % 2 === 0 ? 1 : -1) / n, bound: (n) => 1 / n, boundLabel: '1/n' },
  { id: 'ratio', label: 'n/(n + 1)', limit: 1, limitLabel: '1', term: (n) => n / (n + 1), bound: (n) => 1 / (n + 1), boundLabel: '1/(n + 1)' },
  { id: 'sine', label: 'sin(n)/n', limit: 0, limitLabel: '0', term: (n) => Math.sin(n) / n, bound: (n) => 1 / n, boundLabel: '1/n' },
  { id: 'compound', label: '(1 + 1/n)ⁿ', limit: Math.E, limitLabel: 'e', term: (n) => Math.exp(n * Math.log1p(1 / n)), bound: (n) => Math.E / (2 * n), boundLabel: 'e/(2n)' },
  { id: 'slow', label: '1/ln(n + 1)', limit: 0, limitLabel: '0', term: (n) => 1 / Math.log(n + 1), bound: (n) => 1 / Math.log(n + 1), boundLabel: '1/ln(n + 1)', offClaim: -OFF_BY },
  { id: 'sign', label: '(−1)ⁿ', limit: null, limitLabel: 'none', term: (n) => (n % 2 === 0 ? 1 : -1), limsupDistance: (c) => Math.max(Math.abs(1 - c), Math.abs(1 + c)) },
];

export const findSequence = (id: string) => SEQUENCES.find((s) => s.id === id) ?? SEQUENCES[0];

/**
 * The claimed limit c and its label. For a convergent sequence the wrong claim is the limit
 * moved by OFF_BY, away from the terms; for (−1)ⁿ the claims are 0 and 1.
 */
export function claimedLimit(seq: Sequence, wrong: boolean): { c: number; label: string } {
  if (seq.limit === null) return wrong ? { c: 1, label: '1' } : { c: 0, label: '0' };
  if (!wrong) return { c: seq.limit, label: seq.limitLabel };
  const off = seq.offClaim ?? OFF_BY;
  const c = seq.limit + off;
  if (seq.limit === 0) return { c, label: off < 0 ? `−${-off}` : `${off}` };
  return { c, label: `${seq.limitLabel} ${off < 0 ? '−' : '+'} ${Math.abs(off)}` };
}

/** Largest index the game uses for N; terms are scanned up to N + SCAN. */
export const MAX_N = 1e15;
export const SCAN = 200_000;

/** limsup of |aₙ − c|: the distance from c to the limit, or the oscillation’s reach. */
function limsupDistance(seq: Sequence, c: number): number {
  if (seq.limit !== null) return Math.abs(seq.limit - c);
  return seq.limsupDistance!(c);
}

/** A proved bound on sup over m ≥ n of |aₘ − c|, or null when none is available. */
export function tailBound(seq: Sequence, c: number, n: number): number | null {
  if (seq.limit === null || !seq.bound) return null;
  return seq.bound(n) + Math.abs(seq.limit - c);
}

export type ProverAnswer =
  | { kind: 'N'; N: number }
  /** An N exists, but it is beyond MAX_N; `log10N` estimates its size. */
  | { kind: 'astronomical'; log10N: number }
  /** No N works: the claim fails for this ε. */
  | { kind: 'concede'; reach: number };

/**
 * The computer as prover: the smallest N with B(N) + |ℓ − c| < ε, found by doubling and then
 * bisection on the non-increasing bound. Concedes when ε ≤ limsup |aₙ − c|, because then terms
 * at distance at least ε from c occur beyond every N.
 */
export function proverAnswer(seq: Sequence, c: number, eps: number): ProverAnswer {
  const e = Number.isFinite(eps) && eps > 0 ? eps : 1;
  const reach = limsupDistance(seq, c);
  if (e <= reach || seq.limit === null) {
    // A divergent sequence still loses only when ε does not exceed its reach.
    if (seq.limit === null && e > reach) return { kind: 'N', N: 1 };
    return { kind: 'concede', reach };
  }
  const ok = (n: number) => tailBound(seq, c, n)! < e;
  if (ok(1)) return { kind: 'N', N: 1 };
  let hi = 2;
  while (!ok(hi)) {
    if (hi >= MAX_N) {
      // Only the slow sequence gets here: 1/ln(N + 1) < ε − gap needs N + 1 > e^(1/(ε − gap)).
      return { kind: 'astronomical', log10N: 1 / ((e - Math.abs((seq.limit ?? 0) - c)) * Math.LN10) };
    }
    hi = Math.min(MAX_N, hi * 2);
  }
  let lo = hi / 2;
  // ok(hi) holds and ok(lo) fails: bisect to the boundary.
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) hi = mid;
    else lo = mid;
  }
  return { kind: 'N', N: hi };
}

export interface ScanResult {
  /** The first n ≥ N found with |aₙ − c| ≥ ε, or null. */
  violation: number | null;
  /** The largest |aₙ − c| seen for n from N to N + SCAN − 1. */
  largest: number;
  largestAt: number;
  /** Whether the proved bound covers every n ≥ N. */
  certified: boolean;
}

/** The computer as sceptic: scan n = N, …, N + SCAN − 1 for a term at distance ε or more. */
export function scanTail(seq: Sequence, c: number, N: number, eps: number): ScanResult {
  const start = Math.max(1, Math.min(MAX_N, Math.floor(Number.isFinite(N) ? N : 1)));
  const e = Number.isFinite(eps) && eps > 0 ? eps : 1;
  let violation: number | null = null;
  let largest = -1;
  let largestAt = start;
  for (let i = 0; i < SCAN; i++) {
    const n = start + i;
    const d = Math.abs(seq.term(n) - c);
    if (d > largest) {
      largest = d;
      largestAt = n;
    }
    if (violation === null && d >= e) violation = n;
  }
  const b = tailBound(seq, c, start);
  return { violation, largest, largestAt, certified: b !== null && b < e };
}

/**
 * The computer sceptic’s next ε. Against a wrong claim it takes half the limsup of |aₙ − c|, which
 * wins outright. Against a true claim it cannot win, so it presses: half the largest distance it
 * finds beyond the prover’s last N, which forces a larger N next time.
 */
export function scepticEpsilon(seq: Sequence, c: number, lastN: number | null): number {
  const reach = limsupDistance(seq, c);
  if (reach > 0) return reach / 2;
  const from = lastN ?? 1;
  const { largest } = scanTail(seq, c, from, 1);
  const eps = largest / 2;
  return Math.max(1e-12, Number.isFinite(eps) && eps > 0 ? eps : 1e-12);
}
