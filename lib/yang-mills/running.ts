/**
 * The running coupling: what each kind of particle adds to it, the two-loop flow, and the
 * two-dimensional O(3) model, where a live simulation can reach a correlation length that grows
 * exponentially.
 */
import { jackknife, makeRng, type Rng } from '@/lib/qft/numerics';
import type { Estimate } from '@/lib/qft/lattice-gauge';

// --- 1. Who screens and who antiscreens -------------------------------------------------------------------

/**
 * A massless particle of helicity ±s in a representation with index T changes the one-loop
 * coefficient b₀ (μ dg/dμ = −b₀g³/16π²) by (−1)^{2s}(4s² − 1/3)T. The −1/3 is ordinary screening by
 * charge; the 4s² is the magnetic response of spin (Nielsen, 1981).
 */
export function helicityContribution(spin: 0 | 0.5 | 1, index: number): { charge: number; spin: number; total: number } {
  const sign = spin === 0.5 ? -1 : 1;
  const charge = (sign * -index) / 3;
  const magnetic = sign * 4 * spin * spin * index;
  return { charge, spin: magnetic, total: charge + magnetic };
}

export interface Matter {
  /** Number of colours N of SU(N); 1 means electromagnetism. */
  colours: number;
  /** Dirac fermions and complex scalars in the fundamental representation (charge 1 for U(1)). */
  fermions: number;
  scalars: number;
}

export interface BetaParts {
  gluons: number;
  fermions: number;
  scalars: number;
  b0: number;
  b1: number;
}

/** One- and two-loop coefficients: 11N/3 − 2n_f/3 − n_s/6, and the Caswell–Jones second coefficient. */
export function betaCoefficients({ colours: N, fermions, scalars }: Matter): BetaParts {
  const abelian = N === 1;
  const T = abelian ? 1 : 0.5;
  const CA = abelian ? 0 : N;
  const CF = abelian ? 1 : (N * N - 1) / (2 * N);
  const g = helicityContribution(1, CA).total;
  const f = fermions * 2 * helicityContribution(0.5, T).total;
  const s = scalars * helicityContribution(0, T).total;
  return {
    gluons: g,
    fermions: f,
    scalars: s,
    b0: g + f + s,
    b1: (34 / 3) * CA * CA - fermions * T * ((20 / 3) * CA + 4 * CF) - scalars * T * ((2 / 3) * CA + 4 * CF),
  };
}

/**
 * α(μ) from α(μ₀), by fourth-order Runge–Kutta in ln μ for dα/d ln μ = −(b₀/2π)α² − (b₁/8π²)α³.
 * Returns [log₁₀(μ/μ₀), α] points and stops when α leaves (0, 3).
 */
export function runCoupling(alpha0: number, b: { b0: number; b1: number }, decades: number, steps = 200): [number, number][] {
  const f = (a: number) => -(b.b0 / (2 * Math.PI)) * a * a - (b.b1 / (8 * Math.PI ** 2)) * a ** 3;
  const h = (decades * Math.LN10) / steps;
  const out: [number, number][] = [[0, alpha0]];
  let a = alpha0;
  for (let i = 1; i <= steps; i++) {
    const k1 = f(a);
    const k2 = f(a + (h / 2) * k1);
    const k3 = f(a + (h / 2) * k2);
    const k4 = f(a + h * k3);
    a += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (!Number.isFinite(a) || a > 3 || a <= 0) break;
    out.push([(i * decades) / steps, a]);
  }
  return out;
}

/**
 * The lattice spacing in units of 1/Λ for SU(N) without quarks at β = 2N/g², from two loops:
 * aΛ = (c₀g²)^(−c₁/2c₀²) e^{−1/2c₀g²}, with c₀ = b₀/16π² and c₁ = b₁/(16π²)².
 */
export function twoLoopSpacing(colours: number, beta: number): number {
  const { b0, b1 } = betaCoefficients({ colours, fermions: 0, scalars: 0 });
  const c0 = b0 / (16 * Math.PI ** 2);
  const x = (c0 * 2 * colours) / beta;
  return x ** (-b1 / (2 * b0 * b0)) * Math.exp(-1 / (2 * x));
}

// --- 2. The O(3) model in two dimensions ---------------------------------------------------------------------

/** Spins on an L × L torus with weight e^{β Σ s·s′}, updated by Wolff's cluster algorithm (1989). */
export interface SpinSim {
  L: number;
  beta: number;
  rng: Rng;
  spins: Float64Array;
  stack: Int32Array;
  inCluster: Uint8Array;
}

export function makeSpinSim(L: number, beta: number, seed: number): SpinSim {
  const rng = makeRng(seed);
  const n = L * L;
  const spins = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) {
    const z = 2 * rng.uniform() - 1;
    const a = 2 * Math.PI * rng.uniform();
    const r = Math.sqrt(1 - z * z);
    spins[3 * i] = r * Math.cos(a);
    spins[3 * i + 1] = r * Math.sin(a);
    spins[3 * i + 2] = z;
  }
  return { L, beta, rng, spins, stack: new Int32Array(n), inCluster: new Uint8Array(n) };
}

/** Grow and reflect one cluster; returns its size. */
export function wolffStep(sim: SpinSim): number {
  const { L, beta, rng, spins, stack, inCluster } = sim;
  const n = L * L;
  const z = 2 * rng.uniform() - 1;
  const a = 2 * Math.PI * rng.uniform();
  const q = Math.sqrt(1 - z * z);
  const r0 = q * Math.cos(a);
  const r1 = q * Math.sin(a);
  inCluster.fill(0);
  let top = 0;
  let size = 0;
  const start = rng.int(n);
  stack[top++] = start;
  inCluster[start] = 1;
  while (top > 0) {
    const x = stack[--top];
    size++;
    const p = spins[3 * x] * r0 + spins[3 * x + 1] * r1 + spins[3 * x + 2] * z;
    const col = x % L;
    const row = x - col;
    for (let d = 0; d < 4; d++) {
      const y = d === 0 ? row + ((col + 1) % L) : d === 1 ? row + ((col + L - 1) % L) : d === 2 ? (x + L) % n : (x + n - L) % n;
      if (inCluster[y]) continue;
      const w = p * (spins[3 * y] * r0 + spins[3 * y + 1] * r1 + spins[3 * y + 2] * z);
      if (w > 0 && rng.uniform() < -Math.expm1(-2 * beta * w)) {
        inCluster[y] = 1;
        stack[top++] = y;
      }
    }
    spins[3 * x] -= 2 * p * r0;
    spins[3 * x + 1] -= 2 * p * r1;
    spins[3 * x + 2] -= 2 * p * z;
  }
  return size;
}

/** |Σ s e^{ikx}|²/V at k = 0 and averaged over the two smallest momenta. */
export function structureFactors(sim: SpinSim): [number, number] {
  const { L, spins } = sim;
  const c = Float64Array.from({ length: L }, (_, i) => Math.cos((2 * Math.PI * i) / L));
  const s = Float64Array.from({ length: L }, (_, i) => Math.sin((2 * Math.PI * i) / L));
  let g0 = 0;
  let g1 = 0;
  for (let k = 0; k < 3; k++) {
    let m = 0;
    let xc = 0;
    let xs = 0;
    let yc = 0;
    let ys = 0;
    for (let y = 0; y < L; y++) {
      let row = 0;
      for (let x = 0; x < L; x++) {
        const v = spins[3 * (y * L + x) + k];
        row += v;
        xc += c[x] * v;
        xs += s[x] * v;
      }
      m += row;
      yc += c[y] * row;
      ys += s[y] * row;
    }
    g0 += m * m;
    g1 += (xc * xc + xs * xs + yc * yc + ys * ys) / 2;
  }
  return [g0 / (L * L), g1 / (L * L)];
}

/** The second-moment correlation length √(G(0)/G(k) − 1)/(2 sin(π/L)) from a run of measurements. */
export function correlationLength(g0: ArrayLike<number>, g1: ArrayLike<number>, L: number): Estimate {
  if (g0.length < 20) return { value: NaN, error: NaN };
  return jackknife([g0, g1], ([a, b]) => Math.sqrt(Math.max(0, a / b - 1)) / (2 * Math.sin(Math.PI / L)), 20);
}

/**
 * Two-loop asymptotic freedom for the O(3) model: ξ grows like e^{2πβ}/(2πβ), times a constant. The
 * constant is exact too, 1/ξ = (8/e)Λ with Λ/Λ_lattice = 2^{5/2}e^{π/2} (Hasenfratz, Maggiore and
 * Niedermayer, 1990).
 */
export function o3AsymptoticLength(beta: number): number {
  return (Math.exp(1 - Math.PI / 2) * Math.exp(2 * Math.PI * beta)) / (2 ** 5.5 * 2 * Math.PI * beta);
}
