/**
 * The j-invariant, exactly and numerically, and McKay–Thompson's
 * decompositions of its coefficients into Monster representations.
 *
 * j(τ) = E₄(τ)³ / Δ(τ), with E₄ = 1 + 240 Σ σ₃(n) qⁿ and
 * Δ = q ∏ (1 − qⁿ)²⁴, q = e^{2πiτ}. The coefficients c(n) of
 * j = q⁻¹ + 744 + Σ c(n) qⁿ are computed exactly with BigInt (OEIS A000521).
 *
 * Monster dimensions are the degrees of the first irreducible characters in
 * the ATLAS of Finite Groups (OEIS A001379). The decompositions of c(1)…c(4)
 * are the graded pieces of the moonshine module V♮ (Conway & Norton,
 * "Monstrous Moonshine", Bull. LMS 11 (1979); Thompson, "Some numerology
 * between the Fischer–Griess Monster and the elliptic modular function",
 * Bull. LMS 11 (1979)); c(4) follows arXiv:1809.02913. The tests check every
 * sum against the exact coefficients.
 */

/** Exact coefficients of j: entry k is the coefficient of q^(k−1), so j[0] = 1 (q⁻¹) and j[1] = 744. */
export function jCoefficients(count: number): bigint[] {
  const N = count; // series length needed for E4³ and the product
  const sigma3 = (n: number) => {
    let s = BigInt(0);
    for (let d = 1; d <= n; d++) if (n % d === 0) s += BigInt(d) ** BigInt(3);
    return s;
  };
  const e4: bigint[] = Array.from({ length: N }, (_, n) => (n === 0 ? BigInt(1) : BigInt(240) * sigma3(n)));
  const mul = (a: bigint[], b: bigint[]) => {
    const out = new Array<bigint>(N).fill(BigInt(0));
    for (let i = 0; i < N; i++) if (a[i]) for (let j = 0; i + j < N; j++) out[i + j] += a[i] * b[j];
    return out;
  };
  const e4cubed = mul(mul(e4, e4), e4);
  // P = ∏ (1 − qⁿ)²⁴, built one factor (1 − qⁿ) at a time.
  let P: bigint[] = Array.from({ length: N }, (_, i) => (i === 0 ? BigInt(1) : BigInt(0)));
  for (let n = 1; n < N; n++)
    for (let r = 0; r < 24; r++) {
      const next = [...P];
      for (let i = n; i < N; i++) next[i] -= P[i - n];
      P = next;
    }
  // B = E4³ / P (P[0] = 1), so j = q⁻¹ · B.
  const B = new Array<bigint>(N).fill(BigInt(0));
  for (let i = 0; i < N; i++) {
    let s = e4cubed[i];
    for (let k = 1; k <= i; k++) s -= P[k] * B[i - k];
    B[i] = s;
  }
  return B;
}

/** Degrees of the first irreducible representations of the Monster (ATLAS; OEIS A001379). */
export const MONSTER_DIMS: readonly bigint[] = [
  BigInt(1),
  BigInt(196883),
  BigInt(21296876),
  BigInt(842609326),
  BigInt('18538750076'),
  BigInt('19360062527'),
  BigInt('293553734298'),
];

export interface MoonshineRow {
  /** n in c(n) qⁿ. */
  n: number;
  coefficient: bigint;
  /** multiplicities[i] copies of the representation of dimension MONSTER_DIMS[i]. */
  multiplicities: number[];
}

/** The graded pieces V₁…V₄ of the moonshine module as Monster representations. */
export const MOONSHINE_ROWS: readonly MoonshineRow[] = [
  { n: 1, coefficient: BigInt(196884), multiplicities: [1, 1] },
  { n: 2, coefficient: BigInt(21493760), multiplicities: [1, 1, 1] },
  { n: 3, coefficient: BigInt(864299970), multiplicities: [2, 2, 1, 1] },
  { n: 4, coefficient: BigInt('20245856256'), multiplicities: [2, 3, 2, 1, 0, 1] },
];

/** Σ multiplicity × dimension. */
export function decompositionSum(row: Pick<MoonshineRow, 'multiplicities'>): bigint {
  return row.multiplicities.reduce((s, m, i) => s + BigInt(m) * MONSTER_DIMS[i], BigInt(0));
}

/**
 * A second way to write c(4) with the same dimensions. It adds up just as
 * well, which is why dimensions alone cannot decide the decomposition: the
 * traces of other Monster elements (the McKay–Thompson series) do.
 */
export const C4_IMPOSTOR: Pick<MoonshineRow, 'multiplicities'> = { multiplicities: [3, 3, 1, 2, 1] };

// ---------------------------------------------------------------------------
// Numerical j for hover read-outs (double precision; the shader does the same in float).

export interface Cx {
  re: number;
  im: number;
}

/** Reduce τ in the upper half-plane to the standard fundamental domain; also return how many inversions it took. */
export function reduceTau(tau: Cx): { tau: Cx; inversions: number; translations: number } {
  let { re, im } = tau;
  let inversions = 0;
  let translations = 0;
  for (let k = 0; k < 200; k++) {
    const shift = Math.round(re);
    if (shift !== 0) {
      re -= shift;
      translations += Math.abs(shift);
    }
    const r2 = re * re + im * im;
    if (r2 >= 1 - 1e-12) break;
    re = -re / r2;
    im = im / r2;
    inversions++;
  }
  return { tau: { re, im }, inversions, translations };
}

const cmul = (a: Cx, b: Cx): Cx => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cdiv = (a: Cx, b: Cx): Cx => {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
};

/**
 * j(τ) = E₄³ / Δ, after reducing τ to the fundamental domain. Δ is taken as
 * q ∏ (1 − qⁿ)²⁴, not (E₄³ − E₆²)/1728: high up the strip (near any cusp,
 * after reduction) E₄³ and E₆² agree to more digits than a double holds, and
 * their difference would round to 0. The factor 1/q is applied last, so j
 * stays finite until |j| itself exceeds the double range (Im τ′ ≳ 110).
 */
export function jInvariant(tau: Cx): Cx {
  const t = reduceTau(tau).tau;
  const mag = Math.exp(-2 * Math.PI * t.im);
  const q: Cx = { re: mag * Math.cos(2 * Math.PI * t.re), im: mag * Math.sin(2 * Math.PI * t.re) };
  let e4: Cx = { re: 1, im: 0 };
  let prod: Cx = { re: 1, im: 0 };
  let qn: Cx = { re: 1, im: 0 };
  for (let n = 1; n <= 12; n++) {
    qn = cmul(qn, q);
    let s3 = 0;
    for (let d = 1; d <= n; d++) if (n % d === 0) s3 += d ** 3;
    e4 = { re: e4.re + 240 * s3 * qn.re, im: e4.im + 240 * s3 * qn.im };
    const f: Cx = { re: 1 - qn.re, im: -qn.im };
    let f24: Cx = { re: 1, im: 0 };
    for (let k = 0; k < 24; k++) f24 = cmul(f24, f);
    prod = cmul(prod, f24);
  }
  const w = cdiv(cmul(cmul(e4, e4), e4), prod);
  // multiply by 1/q = e^{2π Im t} · e^{−2πi Re t}
  const inv = Math.exp(2 * Math.PI * t.im);
  const c = Math.cos(2 * Math.PI * t.re);
  const sn = Math.sin(2 * Math.PI * t.re);
  return { re: inv * (w.re * c + w.im * sn), im: inv * (w.im * c - w.re * sn) };
}
