/**
 * Ordinals below ε₀ in Cantor normal form, and Goodstein sequences, for the Set Theory demos.
 *
 * Every ordinal α < ε₀ can be written uniquely as
 *     α = ω^β₁·c₁ + ω^β₂·c₂ + … + ω^βₖ·cₖ   with β₁ > β₂ > … > βₖ and positive integers cᵢ,
 * where the exponents βᵢ are again ordinals below ε₀ (smaller than α unless α = 0). That makes an
 * ordinal a finite tree, which is how it is stored here: a list of terms, largest exponent first.
 * 0 is the empty list; a natural number n is [ω⁰·n]; ω is [ω¹·1].
 *
 * Ordinal arithmetic is not commutative: 1 + ω = ω but ω + 1 > ω, and 2·ω = ω but ω·2 = ω + ω.
 * `add` and `mul` implement the standard rules on normal forms; `compare` is lexicographic on terms.
 *
 * Goodstein sequences: write n in hereditary base b (exponents written in base b too, all the way
 * down), replace every b by b + 1, subtract 1, and repeat with the next base. The sequence grows
 * astronomically but always reaches 0 (Goodstein 1944), because replacing the base by ω gives a
 * strictly decreasing sequence of ordinals below ε₀; Kirby and Paris (1982) showed Peano arithmetic
 * cannot prove this. Values are BigInt; `goodstein` stops when a term would exceed a digit budget.
 */

export interface Term {
  exp: Ordinal;
  coeff: number;
}
/** An ordinal below ε₀ in Cantor normal form: terms with strictly decreasing exponents. */
export type Ordinal = readonly Term[];

export const ZERO_ORD: Ordinal = [];
export const ONE_ORD: Ordinal = [{ exp: ZERO_ORD, coeff: 1 }];
export const OMEGA: Ordinal = [{ exp: ONE_ORD, coeff: 1 }];

/** The natural number n as an ordinal. */
export function nat(n: number): Ordinal {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a non-negative integer');
  return n === 0 ? ZERO_ORD : [{ exp: ZERO_ORD, coeff: n }];
}

/** ω^α. */
export function omegaPow(a: Ordinal): Ordinal {
  return [{ exp: a, coeff: 1 }];
}

/** Compare: negative if a < b, 0 if equal, positive if a > b. */
export function compare(a: Ordinal, b: Ordinal): number {
  const k = Math.min(a.length, b.length);
  for (let i = 0; i < k; i++) {
    const c = compare(a[i].exp, b[i].exp);
    if (c !== 0) return c;
    if (a[i].coeff !== b[i].coeff) return a[i].coeff - b[i].coeff;
  }
  return a.length - b.length;
}

export const equals = (a: Ordinal, b: Ordinal): boolean => compare(a, b) === 0;
export const isZero = (a: Ordinal): boolean => a.length === 0;

/** Finite ordinals are the natural numbers. */
function isFinite(a: Ordinal): boolean {
  return a.length === 0 || (a.length === 1 && isZero(a[0].exp));
}

/** The natural number a is, or null if a is infinite. */
export function toNat(a: Ordinal): number | null {
  if (a.length === 0) return 0;
  return isFinite(a) ? a[0].coeff : null;
}

/** A successor ordinal is α + 1 for some α: its last term has exponent 0. */
export function isSuccessor(a: Ordinal): boolean {
  return a.length > 0 && isZero(a[a.length - 1].exp);
}

/** A limit ordinal: not zero and not a successor (ω, ω·2, ω², …). */
export const isLimit = (a: Ordinal): boolean => a.length > 0 && !isSuccessor(a);

/** α + 1. */
export const successor = (a: Ordinal): Ordinal => add(a, ONE_ORD);

/**
 * α + β. Terms of α smaller than β's leading term are absorbed: ω + ω² = ω², and n + ω = ω.
 */
export function add(a: Ordinal, b: Ordinal): Ordinal {
  if (b.length === 0) return a;
  if (a.length === 0) return b;
  const lead = b[0].exp;
  const out: Term[] = [];
  for (const t of a) {
    const c = compare(t.exp, lead);
    if (c > 0) out.push(t);
    else {
      if (c === 0) {
        out.push({ exp: lead, coeff: t.coeff + b[0].coeff });
        return [...out, ...b.slice(1)];
      }
      break;
    }
  }
  return [...out, ...b];
}

/**
 * α · β. Distributes on the right: α·(β₁ + β₂) = α·β₁ + α·β₂. For a term ω^γ·c of β:
 *   γ = 0:  α·c  = ω^{α₁}·(a₁c) + (rest of α)   (only the leading coefficient multiplies)
 *   γ > 0:  α·ω^γ·c = ω^{α₁ + γ}·c              (α₁ the leading exponent of α)
 */
export function mul(a: Ordinal, b: Ordinal): Ordinal {
  if (a.length === 0 || b.length === 0) return ZERO_ORD;
  let out: Ordinal = ZERO_ORD;
  for (const t of b) {
    let piece: Ordinal;
    if (isZero(t.exp)) piece = [{ exp: a[0].exp, coeff: a[0].coeff * t.coeff }, ...a.slice(1)];
    else piece = [{ exp: add(a[0].exp, t.exp), coeff: t.coeff }];
    out = add(out, piece);
  }
  return out;
}

/** The ordinal written out: "ω^2·3 + ω + 5", "ω^(ω+1)", "0". Use MathText to render the carets. */
export function format(a: Ordinal): string {
  if (a.length === 0) return '0';
  return a
    .map(({ exp, coeff }) => {
      if (isZero(exp)) return String(coeff);
      const e = toNat(exp);
      const base = e === 1 ? 'ω' : e !== null ? `ω^${e}` : `ω^(${format(exp)})`;
      return coeff === 1 ? base : `${base}·${coeff}`;
    })
    .join(' + ');
}

// ---------------------------------------------------------------------------------------------
// Hereditary base notation and Goodstein sequences

/** A number in hereditary base b: terms b^e·c with e itself in hereditary base b, largest first. */
export interface HTerm {
  exp: Hereditary;
  coeff: bigint;
}
export type Hereditary = readonly HTerm[];

const BZERO = BigInt(0);
const BONE = BigInt(1);

/** Write n in hereditary base b (b ≥ 2). */
export function hereditary(n: bigint, b: bigint): Hereditary {
  if (n < BZERO) throw new RangeError('n must be non-negative');
  if (b < BigInt(2)) throw new RangeError('base must be at least 2');
  const terms: HTerm[] = [];
  let e = BZERO;
  let x = n;
  const digits: { e: bigint; c: bigint }[] = [];
  while (x > BZERO) {
    const c = x % b;
    if (c !== BZERO) digits.push({ e, c });
    x /= b;
    e += BONE;
  }
  for (let i = digits.length - 1; i >= 0; i--) terms.push({ exp: hereditary(digits[i].e, b), coeff: digits[i].c });
  return terms;
}

/** Evaluate a hereditary representation with base b (bump the base by evaluating with b + 1). */
export function evaluate(h: Hereditary, b: bigint): bigint {
  let s = BZERO;
  for (const t of h) s += t.coeff * pow(b, evaluate(t.exp, b));
  return s;
}

function pow(b: bigint, e: bigint): bigint {
  let r = BONE;
  let base = b;
  let k = e;
  while (k > BZERO) {
    if (k & BONE) r *= base;
    base *= base;
    k >>= BONE;
  }
  return r;
}

/**
 * An upper bound for log₁₀ of `evaluate(h, b)` without computing it (Infinity when even the exponent
 * is astronomically large). The value is below b^(e + 1) for e the leading exponent's value.
 */
export function log10Bound(h: Hereditary, b: bigint): number {
  if (h.length === 0) return -Infinity;
  const lead = h[0].exp;
  let e = 0;
  if (lead.length > 0) {
    if (log10Bound(lead, b) > 15) return Infinity;
    e = Number(evaluate(lead, b));
  }
  return (e + 1) * Math.log10(Number(b));
}

/** Replace the base by ω: the ordinal that bounds the Goodstein sequence from this point. */
export function toOrdinal(h: Hereditary): Ordinal {
  return h.map((t) => ({ exp: toOrdinal(t.exp), coeff: Number(t.coeff) }));
}

/** Hereditary notation as text with the base written out: "2^(2^1) + 2^1 + 1" → "2^2^1…". */
export function formatHereditary(h: Hereditary, b: bigint | string): string {
  if (h.length === 0) return '0';
  const B = String(b);
  return h
    .map(({ exp, coeff }) => {
      if (exp.length === 0) return coeff.toString();
      const e = exp.length === 1 && exp[0].exp.length === 0 ? exp[0].coeff.toString() : `(${formatHereditary(exp, b)})`;
      const p = e === '1' ? B : `${B}^${e}`;
      return coeff === BONE ? p : `${coeff.toString()}·${p}`;
    })
    .join(' + ');
}

export interface GoodsteinStep {
  /** The base the value is written in at this step. */
  base: bigint;
  value: bigint;
  /** The value written in hereditary base `base`. */
  form: Hereditary;
  /** The same form with the base replaced by ω. */
  ordinal: Ordinal;
}

/**
 * The Goodstein sequence starting from n in base 2, until it reaches 0, `maxSteps` steps have been
 * taken, or a value would have more than `maxDigits` decimal digits.
 */
export function goodstein(n: number | bigint, maxSteps = 50, maxDigits = 2000): { steps: GoodsteinStep[]; reachedZero: boolean; truncated: boolean } {
  let value = typeof n === 'bigint' ? n : BigInt(n);
  let base = BigInt(2);
  const steps: GoodsteinStep[] = [];
  for (let i = 0; i <= maxSteps; i++) {
    const form = hereditary(value, base);
    steps.push({ base, value, form, ordinal: toOrdinal(form) });
    if (value === BZERO) return { steps, reachedZero: true, truncated: false };
    if (i === maxSteps) break;
    // Estimate the size first: the next value may have millions of digits.
    if (log10Bound(form, base + BONE) > maxDigits + 1) return { steps, reachedZero: false, truncated: true };
    const bumped = evaluate(form, base + BONE);
    const next = bumped - BONE;
    if (next.toString().length > maxDigits) return { steps, reachedZero: false, truncated: true };
    value = next;
    base += BONE;
  }
  return { steps, reachedZero: false, truncated: false };
}
