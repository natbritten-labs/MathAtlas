/**
 * Big Bang nucleosynthesis: eight nuclei and eleven reactions, integrated from ten billion degrees
 * down to a hundred million.
 *
 * Reaction rates: M. S. Smith, L. H. Kawano and R. A. Malaney, ApJS 85, 219 (1993) and the
 * compilations they build on, except that deuterium burning by protons is 10% faster, close to what
 * LUNA measured (Nature 587, 210, 2020). Neutrons and protons change into one another by the weak force at the
 * lowest-order rates, scaled to the measured neutron lifetime. Neutrinos are taken to part from the
 * rest suddenly, before electrons and positrons annihilate. Full codes such as PRIMAT (Pitrou et al.,
 * Phys. Rep. 754, 1, 2018) find 0.0045 more helium than lowest-order rates give, and that is added.
 */
export const NUCLEI = ['n', 'p', 'd', 't', 'he3', 'he4', 'li7', 'be7'] as const;
export type Nucleus = (typeof NUCLEI)[number];
export const MASS_NUMBER = [1, 1, 2, 3, 3, 4, 7, 7] as const;

export interface NuclearInputs {
  /** Ordinary matter to light: baryons for every 10¹⁰ photons today. */
  eta10: number;
  /** Kinds of light neutrino. */
  families: number;
  /** Mean lifetime of a free neutron, seconds. */
  lifetime: number;
}
/** Planck's Ω_b h² = 0.02237, three families, and the Particle Data Group's lifetime (878.4 ± 0.5 s). */
export const STANDARD_NUCLEI: NuclearInputs = { eta10: 6.12, families: 3, lifetime: 878.4 };
/** Baryons per 10¹⁰ photons from Ω_b h². */
export const etaFrom = (omegaB: number) => 273.6 * omegaB;

const Q = 1.293332; // neutron minus proton, MeV
const ME = 0.510999; // electron, MeV
const K9 = 0.0861733; // MeV per 10⁹ K
const NA = 6.02214e23;
const BEYOND_LOWEST_ORDER = 0.0045;

/** Phase-space integral of a weak reaction, in units where free decay gives 1.6361. */
const simpson = (f: (x: number) => number, a: number, b: number, n = 64) => {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
};
const fermi = (x: number) => (x > 600 ? 0 : 1 / (1 + Math.exp(x)));
const DECAY = simpson((e) => e * (e - Q / ME) ** 2 * Math.sqrt(Math.max(0, e * e - 1)), 1, Q / ME, 400);
/** Rates of n → p and p → n per second at photon and neutrino temperatures (MeV). */
export function weakRates(T: number, Tnu: number, lifetime: number): { np: number; pn: number } {
  const z = ME / T;
  const y = ME / Tnu;
  const q = Q / ME;
  const p = (e: number) => Math.sqrt(Math.max(0, e * e - 1));
  const top = 1 + 32 * Math.max(1 / z, 1 / y) + q;
  // Electron energy e in units of its mass. Captures and decay together, both ways.
  const np =
    simpson((e) => e * (e + q) ** 2 * p(e) * fermi(e * z) * fermi(-(e + q) * y), 1, top, 120) +
    simpson((e) => e * (e - q) ** 2 * p(e) * fermi(-e * z) * fermi((e - q) * y), 1, q, 60) +
    simpson((e) => e * (e - q) ** 2 * p(e) * fermi(-e * z) * fermi((e - q) * y), q, top, 120);
  const pn =
    simpson((e) => e * (e + q) ** 2 * p(e) * fermi(-e * z) * fermi((e + q) * y), 1, top, 120) +
    simpson((e) => e * (e - q) ** 2 * p(e) * fermi(e * z) * fermi(-(e - q) * y), 1, q, 60) +
    simpson((e) => e * (e - q) ** 2 * p(e) * fermi(e * z) * fermi(-(e - q) * y), q, top, 120);
  return { np: np / DECAY / lifetime, pn: pn / DECAY / lifetime };
}

/** Energy density and pressure of electrons and positrons, in units of T⁴ (T in MeV). */
function pairs(T: number): { rho: number; p: number } {
  const z = ME / T;
  if (z > 40) return { rho: 0, p: 0 };
  const top = z + 40;
  const c = 2 / Math.PI ** 2; // 4 states
  const rho = c * simpson((e) => e * e * Math.sqrt(Math.max(0, e * e - z * z)) * fermi(e), z, top, 160);
  const p = (c / 3) * simpson((e) => Math.max(0, e * e - z * z) ** 1.5 * fermi(e), z, top, 160);
  return { rho, p };
}

type Rate = (t: number) => number;
const r3 = (t: number) => Math.cbrt(t);
/** a + b → c + d (x = photon or nothing), N_A⟨σv⟩ in cm³/s/mol, and what the way back costs. */
interface Reaction {
  from: [number, number];
  to: [number, number];
  rate: Rate;
  /** Reverse over forward: coefficient and temperature (10⁹ K). For photons, × 10¹⁰ T₉^{3/2} per density. */
  back: [number, number];
}
const X = -1;
const star = (t: number, c: number) => t / (1 + c * t);
const REACTIONS: Reaction[] = [
  { from: [0, 1], to: [2, X], rate: (t) => 4.742e4 * (1 - 0.8504 * t ** 0.5 + 0.4895 * t - 0.09623 * t ** 1.5 + 8.471e-3 * t * t - 2.8e-4 * t ** 2.5), back: [0.471, 25.82] },
  { from: [2, 1], to: [4, X], rate: (t) => ((1.1 * 2.65e3) / r3(t) ** 2) * Math.exp(-3.72 / r3(t)) * (1 + 0.112 * r3(t) + 1.99 * r3(t) ** 2 + 1.56 * t + 0.162 * r3(t) ** 4 + 0.324 * r3(t) ** 5), back: [1.63, 63.75] },
  { from: [2, 2], to: [0, 4], rate: (t) => (3.95e8 / r3(t) ** 2) * Math.exp(-4.259 / r3(t)) * (1 + 0.098 * r3(t) + 0.765 * r3(t) ** 2 + 0.525 * t + 9.61e-3 * r3(t) ** 4 + 0.0167 * r3(t) ** 5), back: [1.73, 37.935] },
  { from: [2, 2], to: [1, 3], rate: (t) => (4.17e8 / r3(t) ** 2) * Math.exp(-4.258 / r3(t)) * (1 + 0.098 * r3(t) + 0.518 * r3(t) ** 2 + 0.355 * t - 0.01 * r3(t) ** 4 - 0.018 * r3(t) ** 5), back: [1.73, 46.798] },
  { from: [4, 0], to: [1, 3], rate: (t) => 7.21e8 * (1 - 0.508 * t ** 0.5 + 0.228 * t), back: [1.002, 8.864] },
  {
    from: [3, 2],
    to: [0, 5],
    rate: (t) => (1.063e11 / r3(t) ** 2) * Math.exp(-4.559 / r3(t) - (t / 0.0754) ** 2) * (1 + 0.092 * r3(t) - 0.375 * r3(t) ** 2 - 0.242 * t + 33.82 * r3(t) ** 4 + 55.42 * r3(t) ** 5) + (8.047e8 / r3(t) ** 2) * Math.exp(-0.4857 / t),
    back: [5.54, 204.13],
  },
  {
    from: [4, 2],
    to: [1, 5],
    rate: (t) => (5.021e10 / r3(t) ** 2) * Math.exp(-7.144 / r3(t) - (t / 0.27) ** 2) * (1 + 0.058 * r3(t) + 0.603 * r3(t) ** 2 + 0.245 * t + 6.97 * r3(t) ** 4 + 7.19 * r3(t) ** 5) + (5.212e8 / t ** 0.5) * Math.exp(-1.762 / t),
    back: [5.55, 212.99],
  },
  {
    from: [5, 3],
    to: [6, X],
    rate: (t) => {
      const s = star(t, 0.1378);
      return (3.032e5 / r3(t) ** 2) * Math.exp(-8.09 / r3(t)) * (1 + 0.0516 * r3(t) + 0.0229 * r3(t) ** 2 + 8.28e-3 * t - 3.28e-4 * r3(t) ** 4 - 3.01e-4 * r3(t) ** 5) + ((5.109e5 * s ** (5 / 6)) / t ** 1.5) * Math.exp(-8.068 / r3(s));
    },
    back: [1.11, 28.63],
  },
  {
    from: [5, 4],
    to: [7, X],
    rate: (t) => {
      const s = star(t, 0.1071);
      return (4.817e6 / r3(t) ** 2) * Math.exp(-14.964 / r3(t)) * (1 + 0.0325 * r3(t) - 1.04e-3 * r3(t) ** 2 - 2.37e-4 * t - 8.11e-5 * r3(t) ** 4 - 4.69e-5 * r3(t) ** 5) + ((5.938e6 * s ** (5 / 6)) / t ** 1.5) * Math.exp(-12.859 / r3(s));
    },
    back: [1.11, 18.423],
  },
  {
    from: [7, 0],
    to: [1, 6],
    rate: (t) => {
      const s = star(t, 13.076);
      return 2.675e9 * (1 - 0.56 * t ** 0.5 + 0.179 * t - 0.0283 * t ** 1.5 + 2.214e-3 * t * t - 6.851e-5 * t ** 2.5) + (9.391e8 * s ** 1.5) / t ** 1.5 + (4.467e7 / t ** 1.5) * Math.exp(-0.07486 / t);
    },
    back: [0.998, 19.081],
  },
  {
    from: [6, 1],
    to: [5, 5],
    rate: (t) => {
      const s = star(t, 0.759);
      return (1.096e9 / r3(t) ** 2) * Math.exp(-8.472 / r3(t)) - ((4.83e8 * s ** (5 / 6)) / t ** 1.5) * Math.exp(-8.472 / r3(s)) + (1.06e10 / t ** 1.5) * Math.exp(-30.442 / t);
    },
    back: [4.69, 201.291],
  },
];

export interface NuclearHistory {
  /**
   * Seconds since the bang, temperature in 10⁹ K, neutrino temperature over photon temperature, and
   * nuclei per baryon in the order of NUCLEI.
   */
  steps: { t: number; T9: number; nu: number; y: Float64Array }[];
  /** Helium by mass, and nuclei per hydrogen nucleus once the unstable ones have decayed. */
  final: { helium: number; deuterium: number; helium3: number; lithium: number };
}
/** Solve A x = b in place (Gauss, with pivoting). */
function solveLinear(A: Float64Array[], b: Float64Array): Float64Array {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (!f) continue;
      for (let q = c; q < n; q++) A[r][q] -= f * A[c][q];
      b[r] -= f * b[c];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    for (let q = r + 1; q < n; q++) b[r] -= A[r][q] * b[q];
    b[r] /= A[r][r];
  }
  return b;
}

/** Temperature, density and weak rates against time do not depend on the amount of matter, so they are kept. */
interface Clock {
  t: Float64Array;
  T9: Float64Array;
  /** Neutrino over photon temperature. */
  nu: Float64Array;
}
const clocks = new Map<number, Clock>();
const START = 100; // 10⁹ K
const END = 0.06;
const N = 900;
function clock(families: number): Clock {
  const known = clocks.get(families);
  if (known) return known;
  const t = new Float64Array(N + 1);
  const T9 = new Float64Array(N + 1);
  const nu = new Float64Array(N + 1);
  const h = Math.log(START / END) / N;
  const entropy = (T: number) => {
    const e = pairs(T);
    return (4 * Math.PI ** 2) / 45 + e.rho + e.p;
  };
  const s0 = entropy(START * K9);
  // 8πG/3 in units that take MeV⁴ to s⁻²: H = 0.20921 s⁻¹ × √(ρ/MeV⁴) (Planck mass 1.22089e22 MeV, ħ = 6.58212e-22 MeV s).
  const root = Math.sqrt((8 * Math.PI) / 3) / 1.22089e22 / 6.58212e-22;
  const info = (T: number) => {
    const ratio = Math.cbrt(entropy(T) / s0);
    const rho = (Math.PI ** 2 / 15 + pairs(T).rho + families * (7 / 8) * (Math.PI ** 2 / 15) * ratio ** 4) * T ** 4;
    return { ratio, H: root * Math.sqrt(rho) };
  };
  let last = info(START * K9);
  t[0] = 1 / (2 * last.H);
  T9[0] = START;
  nu[0] = 1;
  for (let i = 1; i <= N; i++) {
    const T = START * Math.exp(-h * i);
    const now = info(T * K9);
    // a goes as T_ν⁻¹, so d ln a = −d ln T_ν.
    const da = h - Math.log(now.ratio / last.ratio);
    t[i] = t[i - 1] + da * 0.5 * (1 / last.H + 1 / now.H);
    T9[i] = T;
    nu[i] = now.ratio;
    last = now;
  }
  const c = { t, T9, nu };
  if (clocks.size > 40) clocks.clear();
  clocks.set(families, c);
  return c;
}
/** Moles of baryons per cm³ at this temperature, from the number of photons and η. */
const densityAt = (eta10: number, T9: number, nu: number) => {
  // n_b = η n_γ today; matter thins as a⁻³, i.e. as T_ν³, and T_ν/T today is (4/11)^{1/3}.
  const photons = 20.2872 * (T9 * 1e9) ** 3; // per cm³
  return (eta10 * 1e-10 * photons * nu ** 3 * (11 / 4)) / NA;
};
/** Weak rates along the clock, for a neutron lifetime of one second. */
const weakCache = new Map<number, { np: Float64Array; pn: Float64Array }>();
function weakTable(families: number, c: Clock) {
  const known = weakCache.get(families);
  if (known) return known;
  const np = new Float64Array(N + 1);
  const pn = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const r = weakRates(c.T9[i] * K9, c.T9[i] * K9 * c.nu[i], 1);
    np[i] = r.np;
    pn[i] = r.pn;
  }
  const w = { np, pn };
  if (weakCache.size > 40) weakCache.clear();
  weakCache.set(families, w);
  return w;
}

export function cook(input: NuclearInputs): NuclearHistory {
  const c = clock(input.families);
  const w = weakTable(input.families, c);
  const n = NUCLEI.length;
  let y: Float64Array = new Float64Array(n);
  const T0 = c.T9[0] * K9;
  const ratio = Math.exp(-Q / T0);
  y[0] = ratio / (1 + ratio);
  y[1] = 1 / (1 + ratio);
  const steps: NuclearHistory['steps'] = [{ t: c.t[0], T9: c.T9[0], nu: c.nu[0], y }];
  const gamma = 2 - Math.SQRT2;
  for (let i = 1; i <= N; i++) {
    const sub = c.T9[i] < 1.6 && c.T9[i] > 0.2 ? 4 : 1;
    for (let s = 0; s < sub; s++) {
      const mid = (s + 0.5) / sub;
      const T9 = c.T9[i - 1] ** (1 - mid) * c.T9[i] ** mid;
      const nu = c.nu[i - 1] * (1 - mid) + c.nu[i] * mid;
      const rho = densityAt(input.eta10, T9, nu);
      const h = (c.t[i] - c.t[i - 1]) / sub;
      const np = (w.np[i - 1] * (1 - mid) + w.np[i] * mid) / input.lifetime;
      const pn = (w.pn[i - 1] * (1 - mid) + w.pn[i] * mid) / input.lifetime;
      const f = REACTIONS.map((r) => {
        const k = Math.max(0, r.rate(T9)) * rho;
        const back = r.to[1] === X ? (k / rho) * r.back[0] * 1e10 * T9 ** 1.5 * Math.exp(-r.back[1] / T9) : k * r.back[0] * Math.exp(-r.back[1] / T9);
        return [k, back] as const;
      });
      // One implicit stage: v = from + dt × reactions(v), by Newton's method.
      const solve = (from: Float64Array, dt: number, guess: Float64Array) => {
        let v = guess;
        for (let it = 0; it < 4; it++) {
          const A = Array.from({ length: n }, (_, q) => {
            const row = new Float64Array(n);
            row[q] = 1;
            return row;
          });
          const b = new Float64Array(n);
          for (let q = 0; q < n; q++) b[q] = from[q] - v[q];
          const flow = (from2: number[], to2: number[], amount: number, by: [number, number][]) => {
            for (const a of from2) {
              b[a] -= dt * amount;
              for (const [q, d] of by) A[a][q] += dt * d;
            }
            for (const a of to2) {
              b[a] += dt * amount;
              for (const [q, d] of by) A[a][q] -= dt * d;
            }
          };
          flow([0], [1], np * v[0], [[0, np]]);
          flow([1], [0], pn * v[1], [[1, pn]]);
          REACTIONS.forEach((r, j) => {
            const [k, back] = f[j];
            const [a, e] = r.from;
            const to = r.to.filter((q) => q !== X);
            // Two identical nuclei: half as many pairs, but two are used up.
            const same = a === e ? 0.5 : 1;
            flow([a, e], to, same * k * v[a] * v[e], a === e ? [[a, 2 * same * k * v[a]]] : [[a, k * v[e]], [e, k * v[a]]]);
            if (to.length === 1) flow(to, [a, e], back * v[to[0]], [[to[0], back]]);
            else {
              const [g, m] = to;
              const s2 = g === m ? 0.5 : 1;
              flow(to, [a, e], s2 * back * v[g] * v[m], g === m ? [[g, 2 * s2 * back * v[g]]] : [[g, back * v[m]], [m, back * v[g]]]);
            }
          });
          const d = solveLinear(A, b);
          const next = new Float64Array(n);
          let change = 0;
          for (let q = 0; q < n; q++) {
            next[q] = v[q] + d[q];
            change = Math.max(change, Math.abs(d[q]) / (Math.abs(next[q]) + 1e-14));
          }
          v = next;
          if (change < 1e-6) break;
        }
        return v;
      };
      // SDIRK2: two implicit stages, stiffly accurate.
      const g = gamma / 2;
      const s1 = solve(y, g * h, y);
      const slope = s1.map((v, q) => (v - y[q]) / g);
      const base = y.map((v, q) => v + (1 - g) * slope[q]);
      y = solve(base, g * h, s1);
    }
    steps.push({ t: c.t[i], T9: c.T9[i], nu: c.nu[i], y });
  }
  return { steps, final: { helium: y[5] > 0 ? 4 * y[5] + BEYOND_LOWEST_ORDER : 0, deuterium: y[2] / y[1], helium3: (y[4] + y[3]) / y[1], lithium: (y[6] + y[7]) / y[1] } };
}
/** Neutrons per proton in balance at this temperature (10⁹ K). */
export const balance = (T9: number) => Math.exp(-Q / (K9 * T9));

/**
 * What is measured in the oldest gas. Helium: E. Aver et al., arXiv:2601.22238 (January 2026).
 * Deuterium: R. J. Cooke, M. Pettini and C. C. Steidel, arXiv:1710.11129. Lithium, in old stars:
 * L. Sbordone et al., A&A 522, A26 (2010).
 */
export const MEASURED = {
  helium: { value: 0.2458, error: 0.0013 },
  deuterium: { value: 2.527e-5, error: 0.03e-5 },
  lithium: { value: 1.58e-10, error: 0.31e-10 },
} as const;
/** The race that leaves neutrons over: how often a nucleon changes kind, and how fast space grows, per second. */
export function race(h: NuclearHistory, lifetime: number, every = 8): { t: number; weak: number; growth: number }[] {
  const out: { t: number; weak: number; growth: number }[] = [];
  for (let i = 1; i < h.steps.length - 1; i += every) {
    const [a, s, b] = [h.steps[i - 1], h.steps[i], h.steps[i + 1]];
    const T = s.T9 * K9;
    const w = weakRates(T, T * s.nu, lifetime);
    out.push({ t: s.t, weak: w.np + w.pn, growth: Math.log((a.T9 * a.nu) / (b.T9 * b.nu)) / (b.t - a.t) });
  }
  return out;
}
