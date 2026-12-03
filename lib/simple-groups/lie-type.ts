/**
 * Finite simple groups of Lie type: names, exact orders, and which twists a
 * Dynkin diagram allows.
 *
 * Every order is computed from the standard formula (Carter, "Simple Groups
 * of Lie Type", §14.3; Wilson, "The Finite Simple Groups", Table 4.1) with
 * BigInt arithmetic, then divided by d, the order of the center being
 * removed. Small q where the group is not simple are flagged explicitly.
 */

export type DynkinType = 'A' | 'B' | 'C' | 'D' | 'E6' | 'E7' | 'E8' | 'F4' | 'G2';

/** Which version of the group: untwisted, or twisted by a diagram symmetry. */
export type Twist =
  | 'none'
  | 'flip' // ²A_n, ²D_n, ²E₆
  | 'triality' // ³D₄
  | 'special'; // ²B₂, ²G₂, ²F₄ (Suzuki and Ree)

export interface LieGroupSpec {
  type: DynkinType;
  /** Rank (only meaningful for A–D; fixed for exceptional types). */
  n: number;
  q: number;
  twist: Twist;
}

export const FIXED_RANK: Partial<Record<DynkinType, number>> = {
  E6: 6,
  E7: 7,
  E8: 8,
  F4: 4,
  G2: 2,
};

/** Smallest rank for which the type is used without duplicating another. */
export const MIN_RANK: Record<'A' | 'B' | 'C' | 'D', number> = { A: 1, B: 2, C: 3, D: 4 };

function rankOf(type: DynkinType, n: number): number {
  return FIXED_RANK[type] ?? n;
}

/** If q is a prime power p^f return [p, f], else null. */
export function primePower(q: number): [number, number] | null {
  if (!Number.isInteger(q) || q < 2) return null;
  let p = 2;
  while (p * p <= q && q % p !== 0) p++;
  if (q % p !== 0) p = q;
  let f = 0;
  let m = q;
  while (m % p === 0) {
    m /= p;
    f++;
  }
  return m === 1 ? [p, f] : null;
}

/** The twists the Dynkin diagram allows for this q. */
export function availableTwists(type: DynkinType, n: number, q: number): Twist[] {
  const out: Twist[] = ['none'];
  const pp = primePower(q);
  if (type === 'A' && n >= 2) out.push('flip');
  if (type === 'D') {
    out.push('flip');
    if (n === 4) out.push('triality');
  }
  if (type === 'E6') out.push('flip');
  if (pp && pp[1] % 2 === 1) {
    if ((type === 'B' && n === 2) || type === 'F4') {
      if (pp[0] === 2) out.push('special');
    }
    if (type === 'G2' && pp[0] === 3) out.push('special');
  }
  return out;
}

/** Special twists need q to be an odd power of 2 (B₂, F₄) or of 3 (G₂). */
export function specialTwistCharacteristic(type: DynkinType, n: number): number | null {
  if ((type === 'B' && n === 2) || type === 'F4') return 2;
  if (type === 'G2') return 3;
  return null;
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0 ? -a : a;
  b = b < 0 ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

const big = (x: number) => BigInt(x);

/** A factor qᵏ − 1 (sign −1), qᵏ + 1 (sign +1), or the triality factor q⁸ + q⁴ + 1. */
type Factor = { k: number; sign: 1 | -1 } | 'q8+q4+1';

export interface OrderFormula {
  /** Power of q (the number of positive roots). */
  N: number;
  factors: Factor[];
  /** The center being divided out, as text and as a number. */
  dText: string | null;
  d: bigint;
}

const minus = (...ks: number[]): Factor[] => ks.map((k) => ({ k, sign: -1 as const }));

/**
 * The standard order formula, |G| = q^N · ∏ factors / d, for each type.
 * Untwisted: the factors are q^{dᵢ} − 1 over the degrees dᵢ of the Weyl group.
 */
export function orderFormula(spec: LieGroupSpec): OrderFormula {
  const { type, twist } = spec;
  const n = rankOf(type, spec.n);
  const q = big(spec.q);
  const one = big(1);
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const whole = (N: number, factors: Factor[]): OrderFormula => ({ N, factors, dText: null, d: one });

  if (twist === 'none') {
    switch (type) {
      case 'A':
        return {
          N: (n * (n + 1)) / 2,
          factors: minus(...range(2, n + 1)),
          dText: `gcd(${n + 1}, q − 1)`,
          d: gcd(big(n + 1), q - one),
        };
      case 'B':
      case 'C':
        return {
          N: n * n,
          factors: minus(...range(1, n).map((i) => 2 * i)),
          dText: 'gcd(2, q − 1)',
          d: gcd(big(2), q - one),
        };
      case 'D':
        return {
          N: n * (n - 1),
          factors: [...minus(...range(1, n - 1).map((i) => 2 * i)), { k: n, sign: -1 }],
          dText: `gcd(4, q${superscriptDigits(n)} − 1)`,
          d: gcd(big(4), q ** big(n) - one),
        };
      case 'G2':
        return whole(6, minus(2, 6));
      case 'F4':
        return whole(24, minus(2, 6, 8, 12));
      case 'E6':
        return { N: 36, factors: minus(2, 5, 6, 8, 9, 12), dText: 'gcd(3, q − 1)', d: gcd(big(3), q - one) };
      case 'E7':
        return { N: 63, factors: minus(2, 6, 8, 10, 12, 14, 18), dText: 'gcd(2, q − 1)', d: gcd(big(2), q - one) };
      case 'E8':
        return whole(120, minus(2, 8, 12, 14, 18, 20, 24, 30));
    }
  }
  if (twist === 'flip' && type === 'A')
    return {
      N: (n * (n + 1)) / 2,
      factors: range(2, n + 1).map((i) => ({ k: i, sign: i % 2 === 0 ? -1 : 1 })),
      dText: `gcd(${n + 1}, q + 1)`,
      d: gcd(big(n + 1), q + one),
    };
  if (twist === 'flip' && type === 'D')
    return {
      N: n * (n - 1),
      factors: [...minus(...range(1, n - 1).map((i) => 2 * i)), { k: n, sign: 1 }],
      dText: `gcd(4, q${superscriptDigits(n)} + 1)`,
      d: gcd(big(4), q ** big(n) + one),
    };
  if (twist === 'flip' && type === 'E6')
    return {
      N: 36,
      factors: [...minus(2), { k: 5, sign: 1 }, ...minus(6, 8), { k: 9, sign: 1 }, ...minus(12)],
      dText: 'gcd(3, q + 1)',
      d: gcd(big(3), q + one),
    };
  if (twist === 'triality' && type === 'D' && n === 4) return whole(12, [...minus(2, 6), 'q8+q4+1']);
  if (twist === 'special') {
    if (type === 'B' && n === 2) return whole(2, [{ k: 1, sign: -1 }, { k: 2, sign: 1 }]);
    if (type === 'G2') return whole(3, [{ k: 1, sign: -1 }, { k: 3, sign: 1 }]);
    if (type === 'F4') return whole(12, [{ k: 1, sign: -1 }, { k: 3, sign: 1 }, ...minus(4), { k: 6, sign: 1 }]);
  }
  throw new Error(`No ${twist} twist for ${type}${n}`);
}

function superscriptDigits(k: number): string {
  return String(k)
    .split('')
    .map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)])
    .join('');
}

/** The formula as text, e.g. "q⁶ (q² − 1)(q³ − 1)(q⁴ − 1) / gcd(4, q − 1)". */
export function formulaText(f: OrderFormula): string {
  const pow = (k: number) => (k === 1 ? 'q' : `q${superscriptDigits(k)}`);
  const body = f.factors
    .map((x) => (x === 'q8+q4+1' ? '(q⁸ + q⁴ + 1)' : `(${pow(x.k)} ${x.sign < 0 ? '−' : '+'} 1)`))
    .join('');
  return `${pow(f.N)} ${body}${f.dText ? ` / ${f.dText}` : ''}`;
}

/** The order of the (usually simple) group of Lie type, exactly. */
export function lieOrder(spec: LieGroupSpec): bigint {
  const f = orderFormula(spec);
  const q = big(spec.q);
  let full = q ** big(f.N);
  for (const x of f.factors) {
    full *= x === 'q8+q4+1' ? q ** big(8) + q ** big(4) + big(1) : q ** big(x.k) + big(x.sign);
  }
  return full / f.d;
}

/** Order of PSL(2, q). */
export function psl2Order(q: number): bigint {
  return lieOrder({ type: 'A', n: 1, q, twist: 'none' });
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) =>
  String(k)
    .split('')
    .map((c) => SUB[Number(c)])
    .join('');

/** Lie notation, e.g. "²A₃(4)" or "E₈(2)". */
export function lieSymbol(spec: LieGroupSpec): string {
  const n = rankOf(spec.type, spec.n);
  const letter = spec.type[0];
  const prefix = spec.twist === 'none' ? '' : spec.twist === 'triality' ? '³' : '²';
  return `${prefix}${letter}${sub(n)}(${spec.q})`;
}

/** The classical name where there is one, e.g. "PSU(4, 4)". */
export function classicalName(spec: LieGroupSpec): string | null {
  const n = rankOf(spec.type, spec.n);
  const q = spec.q;
  if (spec.twist === 'none') {
    if (spec.type === 'A') return `PSL(${n + 1}, ${q})`;
    if (spec.type === 'B') return `PΩ(${2 * n + 1}, ${q})`;
    if (spec.type === 'C') return `PSp(${2 * n}, ${q})`;
    if (spec.type === 'D') return `PΩ⁺(${2 * n}, ${q})`;
  }
  if (spec.twist === 'flip') {
    if (spec.type === 'A') return `PSU(${n + 1}, ${q})`;
    if (spec.type === 'D') return `PΩ⁻(${2 * n}, ${q})`;
  }
  if (spec.twist === 'special') {
    if (spec.type === 'B') return `Sz(${q})`;
    if (spec.type === 'G2') return `Ree(${q})`;
  }
  return null;
}

export interface LieGroupNote {
  /** False when the formula's group is not simple for this q. */
  simple: boolean;
  text: string;
}

/**
 * Known small exceptions and coincidences. Only well-established facts:
 * Wilson, "The Finite Simple Groups", §§1.5, 3.12, 4.2; Artin (1955).
 */
export function lieGroupNotes(spec: LieGroupSpec): LieGroupNote[] {
  const n = rankOf(spec.type, spec.n);
  const { type, twist, q } = spec;
  const notes: LieGroupNote[] = [];
  const pp = primePower(q);
  const add = (simple: boolean, text: string) => notes.push({ simple, text });

  if (twist === 'none') {
    if (type === 'A' && n === 1) {
      if (q === 2) add(false, 'PSL(2, 2) ≅ S₃ has the normal subgroup A₃, so it is not simple.');
      if (q === 3) add(false, 'PSL(2, 3) ≅ A₄ has the normal Klein four-group, so it is not simple.');
      if (q === 4 || q === 5) add(true, 'PSL(2, 4) ≅ PSL(2, 5) ≅ A₅, the smallest non-abelian simple group.');
      if (q === 7) add(true, 'PSL(2, 7) ≅ PSL(3, 2) = GL(3, 2): the 168 symmetries of the Fano plane.');
      if (q === 9) add(true, 'PSL(2, 9) ≅ A₆.');
    }
    if (type === 'A' && n === 2 && q === 2) add(true, 'PSL(3, 2) ≅ PSL(2, 7).');
    if (type === 'A' && n === 2 && q === 4)
      add(true, 'Same order as PSL(4, 2) ≅ A₈ (20,160), but the two groups are not isomorphic.');
    if (type === 'A' && n === 3 && q === 2) add(true, 'PSL(4, 2) ≅ A₈.');
    if (type === 'B' && n === 2 && q === 2)
      add(false, 'PSp(4, 2) ≅ S₆ is not simple; its index-2 subgroup A₆ is.');
    if (type === 'B' && n === 2 && q === 3) add(true, 'PSp(4, 3) ≅ PSU(4, 2), of order 25,920.');
    if ((type === 'B' || type === 'C') && pp && pp[0] === 2 && !(n === 2 && q === 2))
      add(true, 'In characteristic 2, Bₙ(q) and Cₙ(q) are the same group.');
    if ((type === 'B' || type === 'C') && n >= 3 && pp && pp[0] !== 2)
      add(true, 'Bₙ(q) and Cₙ(q) have the same order but are different groups when q is odd and n ≥ 3.');
    if (type === 'G2' && q === 2)
      add(false, 'G₂(2) is not simple: its index-2 subgroup G₂(2)′ ≅ PSU(3, 3) is.');
  }
  if (twist === 'flip' && type === 'A') {
    if (n === 2 && q === 2) add(false, 'PSU(3, 2) has order 72 and is solvable, so it is not simple.');
    if (n === 3 && q === 2) add(true, 'PSU(4, 2) ≅ PSp(4, 3).');
  }
  if (twist === 'special') {
    if (type === 'B' && q === 2)
      add(false, 'Sz(2) has order 20 and is solvable. The Suzuki groups are simple from q = 8 on.');
    if (type === 'G2' && q === 3)
      add(false, '²G₂(3) ≅ PΓL(2, 8) is not simple; its index-3 subgroup PSL(2, 8) is.');
    if (type === 'F4' && q === 2)
      add(false, '²F₄(2) is not simple; its index-2 subgroup, the Tits group ²F₄(2)′, is.');
    if (type === 'B') add(true, 'The Suzuki groups are the only non-abelian simple groups whose order is not divisible by 3.');
  }
  return notes;
}

export function isSimple(spec: LieGroupSpec): boolean {
  return lieGroupNotes(spec).every((note) => note.simple);
}

/** Prime powers up to `max`. */
export function primePowers(max: number): number[] {
  const out: number[] = [];
  for (let q = 2; q <= max; q++) if (primePower(q)) out.push(q);
  return out;
}

/** Odd powers p, p³, p⁵, … of a prime, up to `max`. */
export function oddPowers(p: number, max: number): number[] {
  const out: number[] = [];
  for (let q = p; q <= max; q *= p * p) out.push(q);
  return out;
}
