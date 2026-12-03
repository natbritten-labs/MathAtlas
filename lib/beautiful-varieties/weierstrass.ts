/**
 * Weierstrass Theory for Complex Tori
 *
 * A lattice Λ = Z + Zτ (Im τ > 0) determines a torus C/Λ. The Weierstrass
 * ℘-function and its derivative embed this torus as the cubic curve
 *   (℘′)² = 4℘³ − g₂℘ − g₃,
 * with lattice invariants g₂ = 60·Σ′ ω⁻⁴ and g₃ = 140·Σ′ ω⁻⁶.
 * The j-invariant j(τ) is the isomorphism-class fingerprint, computed here
 * from its q-expansion after reduction to the SL₂(Z) fundamental domain.
 */

export interface Complex {
  re: number;
  im: number;
}

export function complex(re: number, im: number = 0): Complex {
  return { re, im };
}

function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

function cMul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cScale(a: Complex, s: number): Complex {
  return { re: a.re * s, im: a.im * s };
}

/** Squared modulus |a|² */
function cAbs2(a: Complex): number {
  return a.re * a.re + a.im * a.im;
}

/** Reciprocal 1/a */
function cInv(a: Complex): Complex {
  const d = cAbs2(a);
  return { re: a.re / d, im: -a.im / d };
}

/** Complex exponential e^a */
function cExp(a: Complex): Complex {
  const r = Math.exp(a.re);
  return { re: r * Math.cos(a.im), im: r * Math.sin(a.im) };
}

/** Default truncation for lattice sums: |m|, |n| ≤ LATTICE_N (excluding ω = 0). */
const LATTICE_N = 20;

/**
 * Lattice invariants g₂ = 60·Σ′ ω⁻⁴, g₃ = 140·Σ′ ω⁻⁶ over ω = m + nτ,
 * (m, n) ≠ (0, 0), truncated to |m|, |n| ≤ N.
 */
export function latticeInvariants(
  tau: Complex,
  N: number = LATTICE_N
): { g2: Complex; g3: Complex } {
  let g2 = complex(0);
  let g3 = complex(0);
  for (let m = -N; m <= N; m++) {
    for (let n = -N; n <= N; n++) {
      if (m === 0 && n === 0) continue;
      const w = complex(m + n * tau.re, n * tau.im);
      const w2 = cInv(cMul(w, w)); // ω⁻²
      const w4 = cMul(w2, w2); // ω⁻⁴
      g2 = cAdd(g2, w4);
      g3 = cAdd(g3, cMul(w4, w2)); // ω⁻⁶
    }
  }
  return { g2: cScale(g2, 60), g3: cScale(g3, 140) };
}

/**
 * Weierstrass ℘(z) for the lattice Z + Zτ, via the standard sum
 *   ℘(z) = 1/z² + Σ′ [ 1/(z−ω)² − 1/ω² ]
 * truncated to |m|, |n| ≤ N. The (0,0) term is the leading 1/z².
 * (Odd-order tail terms cancel over the symmetric box, so the truncation
 * error is O(|z|²/N²) — plenty for visualization.)
 */
export function weierstrassP(
  z: Complex,
  tau: Complex,
  N: number = LATTICE_N
): Complex {
  let sum = cInv(cMul(z, z)); // 1/z²
  for (let m = -N; m <= N; m++) {
    for (let n = -N; n <= N; n++) {
      if (m === 0 && n === 0) continue;
      const w = complex(m + n * tau.re, n * tau.im);
      const zw = cSub(z, w);
      const term = cSub(cInv(cMul(zw, zw)), cInv(cMul(w, w)));
      sum = cAdd(sum, term);
    }
  }
  return sum;
}

/**
 * Weierstrass ℘′(z) = −2 Σ 1/(z−ω)³, summed over all ω = m + nτ
 * (including ω = 0), truncated to |m|, |n| ≤ N.
 */
export function weierstrassPPrime(
  z: Complex,
  tau: Complex,
  N: number = LATTICE_N
): Complex {
  let sum = complex(0);
  for (let m = -N; m <= N; m++) {
    for (let n = -N; n <= N; n++) {
      const w = complex(m + n * tau.re, n * tau.im);
      const zw = cSub(z, w);
      sum = cAdd(sum, cInv(cMul(cMul(zw, zw), zw))); // 1/(z−ω)³
    }
  }
  return cScale(sum, -2);
}

/**
 * Reduce τ in the upper half-plane to the standard SL₂(Z) fundamental domain
 * (|Re τ| ≤ 1/2, |τ| ≥ 1) by alternating T: τ ↦ τ − round(Re τ) and
 * S: τ ↦ −1/τ.
 */
export function reduceToFundamentalDomain(tau: Complex): Complex {
  let t = { ...tau };
  for (let i = 0; i < 100; i++) {
    t = { re: t.re - Math.round(t.re), im: t.im };
    const norm2 = cAbs2(t);
    if (norm2 >= 1 - 1e-12) break;
    // S: τ ↦ −1/τ = −conj(τ)/|τ|²
    t = { re: -t.re / norm2, im: t.im / norm2 };
  }
  return t;
}

/** Coefficients c(n) of j(τ) = 1/q + 744 + Σ_{n≥1} c(n) qⁿ (OEIS A000521). */
const J_COEFFICIENTS = [
  196884, 21493760, 864299970, 20245856256, 333202640600, 4252023300096,
  44656994071935, 401490886656000, 3176440229784420, 22567393309593600,
];

/**
 * j-invariant of the lattice Z + Zτ via the q-expansion, q = e^{2πiτ}.
 * τ is first reduced to the fundamental domain so Im τ ≥ √3/2 and
 * |q| ≤ e^{−π√3} ≈ 0.0043 — ten terms give ~10 significant digits.
 */
export function jInvariant(tau: Complex): Complex {
  const t = reduceToFundamentalDomain(tau);
  const q = cExp(cMul(complex(0, 2 * Math.PI), t));
  let j = cAdd(cInv(q), complex(744));
  let qPow = complex(1);
  for (const c of J_COEFFICIENTS) {
    qPow = cMul(qPow, q);
    j = cAdd(j, cScale(qPow, c));
  }
  return j;
}

/**
 * Real data for a rectangular lattice Z + Z(it), t > 0: real invariants
 * g₂, g₃ and the three real branch points e₁ > e₂ > e₃ of
 * 4x³ − g₂x − g₃ = 4(x − e₁)(x − e₂)(x − e₃), taken as ℘ at the
 * half-periods 1/2, (1 + it)/2, it/2.
 */
export function rectangularCurveData(
  t: number,
  N: number = LATTICE_N
): { g2: number; g3: number; roots: [number, number, number] } {
  const tau = complex(0, t);
  const { g2, g3 } = latticeInvariants(tau, N);
  const es = [
    weierstrassP(complex(0.5, 0), tau, N).re,
    weierstrassP(complex(0.5, t / 2), tau, N).re,
    weierstrassP(complex(0, t / 2), tau, N).re,
  ].sort((a, b) => b - a) as [number, number, number];
  return { g2: g2.re, g3: g3.re, roots: es };
}

/**
 * Wrap z into the fundamental parallelogram: z ↦ u + vτ with u, v ∈ [0, 1).
 */
export function wrapToFundamentalParallelogram(
  z: Complex,
  tau: Complex
): Complex {
  let v = z.im / tau.im;
  let u = z.re - v * tau.re;
  u -= Math.floor(u);
  v -= Math.floor(v);
  return { re: u + v * tau.re, im: v * tau.im };
}
