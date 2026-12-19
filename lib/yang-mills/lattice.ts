/**
 * Additions to the SU(2) lattice engine in lib/qft/lattice-gauge.ts for the Yang–Mills lessons:
 * single-link distributions, expansions of the plaquette, cooling and topological charge, a
 * live glueball-mass measurement in three dimensions, and compact U(1) theory for comparison.
 */
import {
  advanceSu2Sim,
  besselI,
  creutzRatio,
  makeGaugeLattice,
  makeSu2Sim,
  plaquetteCount,
  quatMul,
  quatNormalise,
  su2LoopAverages,
  su2Staple,
  type Estimate,
  type GaugeLattice,
  type Su2Sim,
} from '@/lib/qft/lattice-gauge';
import { jackknife, makeRng, meanAndError, type Rng } from '@/lib/qft/numerics';

// ---------------------------------------------------------------------------
// 1. One link in a fixed background
// ---------------------------------------------------------------------------

/** Probability density of a₀ = ½ Tr U for a link with weight e^{αa₀}: √(1 − a₀²) e^{αa₀}, normalised. */
export function traceDensity(a0: number, alpha: number): number {
  if (a0 <= -1 || a0 >= 1) return 0;
  // ∫√(1 − a²)e^{αa}da = πI₁(α)/α, with limit π/2. Scaled by e^{−α} so that large α stays finite.
  const z = alpha < 1e-6 ? Math.PI / 2 : (Math.PI * besselI(1, alpha) * Math.exp(-alpha)) / alpha;
  return (Math.sqrt(1 - a0 * a0) * Math.exp(alpha * (a0 - 1))) / z;
}

/** One Metropolis step for a₀ on the 3-sphere: propose a random small rotation, accept with min(1, e^{αΔa₀}). */
export function metropolisLink(u: number[], alpha: number, size: number, rng: Rng): boolean {
  const r = [1, size * rng.gaussian(), size * rng.gaussian(), size * rng.gaussian()];
  quatNormalise(r);
  const next = [0, 0, 0, 0];
  quatMul(r, 0, u, 0, next, 0);
  const gain = alpha * (next[0] - u[0]);
  if (gain < 0 && rng.uniform() >= Math.exp(gain)) return false;
  for (let i = 0; i < 4; i++) u[i] = next[i];
  return true;
}

// ---------------------------------------------------------------------------
// 2. Expansions of the SU(2) plaquette ⟨½ Tr U_p⟩
// ---------------------------------------------------------------------------

/**
 * Strong coupling in d dimensions: u + 2(d − 2)u⁵ with u = I₂(β)/I₁(β). The first term tiles the
 * plaquette with itself and is exact in two dimensions; the second covers it with the other five
 * faces of a cube, 2(d − 2) ways. In d = 4 this is β/4 − β³/96 + 7β⁵/1536 + O(β⁷).
 */
export function su2StrongPlaquette(beta: number, d: number): number {
  const u = besselI(2, beta) / besselI(1, beta);
  return u + 2 * (d - 2) * u ** 5;
}

/** Weak coupling: 1 − 3/(dβ), from sharing the energy equally among the gluon modes. */
export const su2WeakPlaquette = (beta: number, d: number): number => 1 - 3 / (d * beta);

/** Strong-coupling string tension with its first correction: −ln u − 2(d − 2)u⁴. */
export function su2StrongTension(beta: number, d: number): number {
  const u = besselI(2, beta) / besselI(1, beta);
  return -Math.log(u) - 2 * (d - 2) * u ** 4;
}

// ---------------------------------------------------------------------------
// 3. Cooling and topological charge in four dimensions
// ---------------------------------------------------------------------------

const ST = new Float64Array(4);

/** Set every link from `from` to `to` − 1 to the value that minimises the action given its neighbours. */
export function coolSites(lat: GaugeLattice, links: Float64Array, from = 0, to = lat.volume): void {
  for (let site = from; site < to; site++) {
    for (let mu = 0; mu < lat.nd; mu++) {
      su2Staple(lat, links, site, mu, ST);
      const k = Math.hypot(ST[0], ST[1], ST[2], ST[3]);
      if (k < 1e-12) continue;
      const i = 4 * (site * lat.nd + mu);
      links[i] = ST[0] / k;
      links[i + 1] = -ST[1] / k;
      links[i + 2] = -ST[2] / k;
      links[i + 3] = -ST[3] / k;
    }
  }
}

/** Wilson action in units of the one-instanton action: Σ(1 − ½ Tr U_p)·β ÷ (8π²/g²), and β = 4/g². */
export function instantonUnits(lat: GaugeLattice, links: Float64Array): number {
  return (plaquetteCount(lat) * (1 - su2LoopAverages(lat, links, 1)[0])) / (2 * Math.PI ** 2);
}

const A = [0, 0, 0, 0];
const D = [0, 0, 0, 0];

/** The clover average of the four plaquettes round `site` in the (μ, ν) plane; imaginary part only. */
function clover(lat: GaugeLattice, u: Float64Array, site: number, mu: number, nu: number, out: number[]): void {
  const { nd, up, down } = lat;
  out[0] = out[1] = out[2] = 0;
  const steps: [number, number][] = [[mu, 1], [nu, 1], [mu, -1], [nu, -1]];
  for (let leaf = 0; leaf < 4; leaf++) {
    A[0] = 1;
    A[1] = A[2] = A[3] = 0;
    let x = site;
    for (let s = 0; s < 4; s++) {
      const [dir, sign] = steps[(leaf + s) % 4];
      if (sign > 0) {
        quatMul(A, 0, u, 4 * (x * nd + dir), A, 0);
        x = up[x * nd + dir];
      } else {
        x = down[x * nd + dir];
        const j = 4 * (x * nd + dir);
        D[0] = u[j];
        D[1] = -u[j + 1];
        D[2] = -u[j + 2];
        D[3] = -u[j + 3];
        quatMul(A, 0, D, 0, A, 0);
      }
    }
    out[0] += A[1] / 4;
    out[1] += A[2] / 4;
    out[2] += A[3] / 4;
  }
}

/** Topological charge density at every site from the clover field strength; returns the total. */
export function topologicalCharge(lat: GaugeLattice, links: Float64Array, density?: Float64Array): number {
  const f = [0, 1, 2, 3, 4, 5].map(() => [0, 0, 0]);
  let total = 0;
  for (let x = 0; x < lat.volume; x++) {
    let k = 0;
    for (let mu = 0; mu < 4; mu++) for (let nu = mu + 1; nu < 4; nu++) clover(lat, links, x, mu, nu, f[k++]);
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // The clover's imaginary part is ½F^a, and q = F^a F̃^a/32π² = (F₀₁·F₂₃ − F₀₂·F₁₃ + F₀₃·F₁₂)/8π².
    const q = (dot(f[0], f[5]) - dot(f[1], f[4]) + dot(f[2], f[3])) / (2 * Math.PI ** 2);
    if (density) density[x] = q;
    total += q;
  }
  return total;
}

export interface CoolingRun {
  sim: Su2Sim;
  cursor: number;
  sweeps: number;
  /** Action in instanton units, and topological charge, after each sweep. */
  action: number[];
  charge: number[];
  density: Float64Array;
}

/** A thermal configuration ready to be cooled. The heat-bath updates are done by `advanceCooling` too. */
export function makeCooling(size: number, beta: number, seed: number): CoolingRun {
  return { sim: makeSu2Sim([size, size, size, size], beta, seed, 'hot'), cursor: 0, sweeps: 0, action: [], charge: [], density: new Float64Array(size ** 4) };
}

export const COOLING_WARMUP = 40;

/**
 * Did the run hold a lump that has since gone? On a coarse lattice an instanton can shrink until it
 * fits between the sites and vanish, taking its charge with it.
 */
export function chargeSlipped(run: CoolingRun): boolean {
  const last = run.charge[run.charge.length - 1] ?? 0;
  return Math.abs(last) < 0.3 && run.charge.some((q, k) => k >= 20 && Math.abs(q) > 0.5);
}

/** Do up to `sites` more site visits: first warm-up updates at β, then cooling. Returns true when a cooling sweep ends. */
export function advanceCooling(run: CoolingRun, sites: number): boolean {
  const { sim } = run;
  if (sim.updates < COOLING_WARMUP) {
    advanceSu2Sim(sim, sites);
    return false;
  }
  if (run.sweeps === 0 && run.action.length === 0) recordCooling(run);
  const end = Math.min(sim.lat.volume, run.cursor + sites);
  coolSites(sim.lat, sim.links, run.cursor, end);
  run.cursor = end;
  if (end < sim.lat.volume) return false;
  run.cursor = 0;
  run.sweeps++;
  recordCooling(run);
  return true;
}

function recordCooling(run: CoolingRun) {
  run.action.push(instantonUnits(run.sim.lat, run.sim.links));
  run.charge.push(topologicalCharge(run.sim.lat, run.sim.links, run.density));
}

// ---------------------------------------------------------------------------
// 4. A glueball mass in three dimensions
// ---------------------------------------------------------------------------

/**
 * Smear the space-like links of a 2 + 1 dimensional lattice (time is the last direction): replace
 * each by itself plus `weight` times its space-like staples, back on the group. Loops of smeared
 * links look more like the lightest glueball, so its mass shows at shorter times.
 */
export function smearSpatial(lat: GaugeLattice, links: Float64Array, weight: number, out: Float64Array): void {
  const { nd, volume, up, down } = lat;
  const p = [0, 0, 0, 0];
  const inv = [0, 0, 0, 0];
  const dag = (j: number) => {
    inv[0] = links[j];
    inv[1] = -links[j + 1];
    inv[2] = -links[j + 2];
    inv[3] = -links[j + 3];
  };
  for (let x = 0; x < volume; x++) {
    for (let mu = 0; mu < nd - 1; mu++) {
      const i = 4 * (x * nd + mu);
      const acc = [links[i], links[i + 1], links[i + 2], links[i + 3]];
      for (let nu = 0; nu < nd - 1; nu++) {
        if (nu === mu) continue;
        // U_ν(x) U_μ(x+ν) U_ν†(x+μ)
        quatMul(links, 4 * (x * nd + nu), links, 4 * (up[x * nd + nu] * nd + mu), p, 0);
        dag(4 * (up[x * nd + mu] * nd + nu));
        quatMul(p, 0, inv, 0, p, 0);
        for (let k = 0; k < 4; k++) acc[k] += weight * p[k];
        // U_ν†(x−ν) U_μ(x−ν) U_ν(x−ν+μ)
        const y = down[x * nd + nu];
        dag(4 * (y * nd + nu));
        quatMul(inv, 0, links, 4 * (y * nd + mu), p, 0);
        quatMul(p, 0, links, 4 * (up[y * nd + mu] * nd + nu), p, 0);
        for (let k = 0; k < 4; k++) acc[k] += weight * p[k];
      }
      quatNormalise(acc);
      for (let k = 0; k < 4; k++) out[i + k] = acc[k];
    }
    const t = 4 * (x * nd + nd - 1);
    for (let k = 0; k < 4; k++) out[t + k] = links[t + k];
  }
}

/**
 * The zero-momentum operator on every time slice: the average of ½ Tr over space-like `size` × `size`
 * loops. Loops about as wide as a glueball excite it best.
 */
export function sliceLoops(lat: GaugeLattice, links: Float64Array, size: number, out: Float64Array): void {
  const { nd, dims, up } = lat;
  const nt = dims[nd - 1];
  const space = lat.volume / nt;
  const a = [0, 0, 0, 0];
  const b = [0, 0, 0, 0];
  const path = (q: number[], x: number, first: number, second: number) => {
    q[0] = 1;
    q[1] = q[2] = q[3] = 0;
    for (let k = 0; k < 2 * size; k++) {
      const i = x * nd + (k < size ? first : second);
      quatMul(q, 0, links, 4 * i, q, 0);
      x = up[i];
    }
  };
  for (let t = 0; t < nt; t++) {
    let sum = 0;
    for (let s = 0; s < space; s++) {
      path(a, t * space + s, 0, 1);
      path(b, t * space + s, 1, 0);
      sum += a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    }
    out[t] = sum / space;
  }
}

export interface GlueballRun {
  sim: Su2Sim;
  smearing: number;
  loopSize: number;
  warmup: number;
  cap: number;
  count: number;
  nt: number;
  /** series[0] is the slice average of O; series[1 + t] is the average of O(t₀)O(t₀ + t). */
  series: Float64Array[];
  slices: Float64Array;
  buffers: [Float64Array, Float64Array];
  plaquette: Float64Array;
}

export function makeGlueballRun(size: number, nt: number, beta: number, seed: number, cap = 20_000, smearing = 5, loopSize = 3): GlueballRun {
  const sim = makeSu2Sim([size, size, nt], beta, seed, 'cold', 2);
  return {
    sim,
    smearing,
    loopSize,
    warmup: 150,
    cap,
    count: 0,
    nt,
    series: Array.from({ length: 2 + Math.floor(nt / 2) }, () => new Float64Array(cap)),
    slices: new Float64Array(nt),
    buffers: [new Float64Array(sim.links.length), new Float64Array(sim.links.length)],
    plaquette: new Float64Array(cap),
  };
}

/** One full update, then a measurement once the warm-up is over. Returns false when the store is full. */
export function stepGlueball(run: GlueballRun): boolean {
  const { sim, series, slices, nt } = run;
  if (run.count >= run.cap) return false;
  while (!advanceSu2Sim(sim, sim.lat.volume));
  if (sim.updates <= run.warmup) return true;
  let from = sim.links;
  for (let k = 0; k < run.smearing; k++) {
    const to = run.buffers[k % 2];
    smearSpatial(sim.lat, from, 0.5, to);
    from = to;
  }
  sliceLoops(sim.lat, from, run.loopSize, slices);
  let mean = 0;
  for (let t = 0; t < nt; t++) mean += slices[t];
  series[0][run.count] = mean / nt;
  for (let d = 0; d + 1 < series.length; d++) {
    let c = 0;
    for (let t = 0; t < nt; t++) c += slices[t] * slices[(t + d) % nt];
    series[d + 1][run.count] = c / nt;
  }
  run.plaquette[run.count] = su2LoopAverages(sim.lat, sim.links, 1)[0];
  run.count++;
  return true;
}

export interface GlueballResult {
  /** Connected correlator C(t) divided by C(0). */
  correlator: Estimate[];
  /** Effective mass ln[C(t)/C(t + 1)], corrected for the periodic time direction. */
  mass: Estimate[];
  plaquette: Estimate;
}

const NONE: Estimate = { value: NaN, error: NaN };

/** The m with cosh(m(T/2 − t))/cosh(m(T/2 − t − 1)) = ratio, by bisection; NaN when there is none. */
export function coshMass(ratio: number, t: number, T: number): number {
  if (!(ratio > 1)) return NaN;
  const f = (m: number) => Math.log(Math.cosh(m * (T / 2 - t))) - Math.log(Math.cosh(m * (T / 2 - t - 1))) - Math.log(ratio);
  let lo = 0;
  let hi = 12;
  if (f(hi) < 0) return Math.log(ratio);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function glueballResult(run: GlueballRun): GlueballResult {
  const n = run.count;
  const times = run.series.length - 1;
  if (n < 40) return { correlator: Array(times).fill(NONE), mass: Array(times - 1).fill(NONE), plaquette: NONE };
  const s = run.series.map((x) => x.subarray(0, n));
  const bins = 20;
  const correlator: Estimate[] = [];
  const mass: Estimate[] = [];
  for (let d = 0; d < times; d++) {
    correlator.push(jackknife([s[0], s[1], s[d + 1]], ([m, c0, c]) => (c - m * m) / (c0 - m * m), bins));
    if (d + 1 < times) mass.push(jackknife([s[0], s[d + 1], s[d + 2]], ([m, a, b]) => coshMass((a - m * m) / (b - m * m), d, run.nt), bins));
  }
  const p = meanAndError(run.plaquette.subarray(0, n), bins);
  return { correlator, mass, plaquette: { value: p.mean, error: p.error } };
}

// ---------------------------------------------------------------------------
// 5. Compact U(1) theory, electromagnetism on the lattice, for comparison
// ---------------------------------------------------------------------------

/** Links e^{iθ} stored as cos and sin. Weight e^{β Σ cos θ_p}. */
export interface U1Sim {
  lat: GaugeLattice;
  c: Float64Array;
  s: Float64Array;
  beta: number;
  rng: Rng;
}

export function makeU1Sim(dims: number[], beta: number, seed: number, start: 'hot' | 'cold' = 'hot'): U1Sim {
  const lat = makeGaugeLattice(dims);
  const rng = makeRng(seed);
  const n = lat.volume * lat.nd;
  const c = new Float64Array(n).fill(1);
  const s = new Float64Array(n);
  if (start === 'hot') {
    for (let i = 0; i < n; i++) {
      const t = 2 * Math.PI * rng.uniform();
      c[i] = Math.cos(t);
      s[i] = Math.sin(t);
    }
  }
  return { lat, c, s, beta, rng };
}

/** An angle from the density e^{κ cos x}, by Best and Fisher's rejection method (1979). */
export function vonMises(kappa: number, rng: Rng): number {
  if (kappa < 1e-6) return 2 * Math.PI * (rng.uniform() - 0.5);
  const tau = 1 + Math.sqrt(1 + 4 * kappa * kappa);
  const rho = (tau - Math.sqrt(2 * tau)) / (2 * kappa);
  const r = (1 + rho * rho) / (2 * rho);
  for (;;) {
    const z = Math.cos(Math.PI * rng.uniform());
    const f = (1 + r * z) / (r + z);
    const y = kappa * (r - f);
    const u = 1 - rng.uniform();
    if (y * (2 - y) > u || Math.log(y / u) + 1 >= y) return rng.uniform() < 0.5 ? Math.acos(f) : -Math.acos(f);
  }
}

/** A heat-bath pass followed by a reflection pass over every link. */
export function u1Update(sim: U1Sim): void {
  const { lat, c, s, beta, rng } = sim;
  const { nd, volume, up, down } = lat;
  for (let pass = 0; pass < 2; pass++) {
    for (let x = 0; x < volume; x++) {
      for (let mu = 0; mu < nd; mu++) {
        let A0 = 0;
        let B0 = 0;
        const xm = up[x * nd + mu];
        for (let nu = 0; nu < nd; nu++) {
          if (nu === mu) continue;
          // e^{i(θ_ν(x+μ) − θ_μ(x+ν) − θ_ν(x))} and its reflection below.
          const i1 = xm * nd + nu;
          const i2 = up[x * nd + nu] * nd + mu;
          const i3 = x * nd + nu;
          let re = c[i1] * c[i2] + s[i1] * s[i2];
          let im = s[i1] * c[i2] - c[i1] * s[i2];
          A0 += re * c[i3] + im * s[i3];
          B0 += im * c[i3] - re * s[i3];
          const y = down[x * nd + nu];
          const j1 = down[xm * nd + nu] * nd + nu;
          const j2 = y * nd + mu;
          const j3 = y * nd + nu;
          re = c[j1] * c[j2] - s[j1] * s[j2];
          im = -(s[j1] * c[j2] + c[j1] * s[j2]);
          A0 += re * c[j3] - im * s[j3];
          B0 += im * c[j3] + re * s[j3];
        }
        const k = Math.hypot(A0, B0);
        const i = x * nd + mu;
        if (k < 1e-12) continue;
        // Weight e^{βk cos(θ + φ)} with e^{iφ} = (A0 + iB0)/k.
        const pc = A0 / k;
        const ps = B0 / k;
        if (pass === 0) {
          const t = vonMises(beta * k, rng);
          const ct = Math.cos(t);
          const st = Math.sin(t);
          c[i] = ct * pc + st * ps;
          s[i] = st * pc - ct * ps;
        } else {
          // θ → −θ − 2φ keeps the action and moves the link.
          const c2 = pc * pc - ps * ps;
          const s2 = 2 * pc * ps;
          const oc = c[i];
          const os = s[i];
          c[i] = oc * c2 - os * s2;
          s[i] = -(os * c2 + oc * s2);
        }
      }
    }
  }
}

/** The average of cos(angle) over every R × T loop, for R, T ≤ maxLen. */
export function u1LoopAverages(sim: U1Sim, maxLen: number): Float64Array {
  const { lat, c, s } = sim;
  const { nd, volume, up } = lat;
  // Lines of length L from every site, by extension.
  const lineC: Float64Array[][] = [];
  const lineS: Float64Array[][] = [];
  const hop: Int32Array[][] = [];
  for (let mu = 0; mu < nd; mu++) {
    lineC.push([]);
    lineS.push([]);
    hop.push([]);
    for (let L = 1; L <= maxLen; L++) {
      const a = new Float64Array(volume);
      const b = new Float64Array(volume);
      const h = new Int32Array(volume);
      for (let x = 0; x < volume; x++) {
        const y = L === 1 ? x : hop[mu][L - 2][x];
        const i = y * nd + mu;
        const pc = L === 1 ? 1 : lineC[mu][L - 2][x];
        const ps = L === 1 ? 0 : lineS[mu][L - 2][x];
        a[x] = pc * c[i] - ps * s[i];
        b[x] = pc * s[i] + ps * c[i];
        h[x] = up[i];
      }
      lineC[mu].push(a);
      lineS[mu].push(b);
      hop[mu].push(h);
    }
  }
  const out = new Float64Array(maxLen * maxLen);
  for (let mu = 0; mu < nd; mu++) {
    for (let nu = mu + 1; nu < nd; nu++) {
      for (let R = 0; R < maxLen; R++) {
        for (let T = 0; T < maxLen; T++) {
          let sum = 0;
          for (let x = 0; x < volume; x++) {
            const r = hop[mu][R][x];
            const t = hop[nu][T][x];
            const ac = lineC[mu][R][x] * lineC[nu][T][r] - lineS[mu][R][x] * lineS[nu][T][r];
            const as = lineC[mu][R][x] * lineS[nu][T][r] + lineS[mu][R][x] * lineC[nu][T][r];
            const bc = lineC[nu][T][x] * lineC[mu][R][t] - lineS[nu][T][x] * lineS[mu][R][t];
            const bs = lineC[nu][T][x] * lineS[mu][R][t] + lineS[nu][T][x] * lineC[mu][R][t];
            sum += ac * bc + as * bs;
          }
          out[R * maxLen + T] += sum / volume;
          out[T * maxLen + R] += sum / volume;
        }
      }
    }
  }
  const norm = 1 / (nd * (nd - 1));
  for (let i = 0; i < out.length; i++) out[i] *= norm;
  return out;
}

/** Multiply links by a random gauge transformation, for checking invariance. */
export function u1RandomGauge(sim: U1Sim): void {
  const { lat, c, s, rng } = sim;
  const a = Float64Array.from({ length: lat.volume }, () => 2 * Math.PI * rng.uniform());
  for (let x = 0; x < lat.volume; x++) {
    for (let mu = 0; mu < lat.nd; mu++) {
      const i = x * lat.nd + mu;
      const t = a[x] - a[lat.up[i]];
      const [ct, st] = [Math.cos(t), Math.sin(t)];
      [c[i], s[i]] = [c[i] * ct - s[i] * st, c[i] * st + s[i] * ct];
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Scanning β for one or both gauge groups
// ---------------------------------------------------------------------------

export type ScanGroup = 'SU(2)' | 'U(1)';

interface TensionPoint {
  beta: number;
  plaquette: Estimate;
  /** The Creutz ratio χ(2, 2), an estimate of the force at two lattice spacings. */
  force: Estimate;
}

export interface TensionScan {
  group: ScanGroup;
  betas: readonly number[];
  warmup: number;
  measurements: number;
  index: number;
  done: number;
  points: TensionPoint[];
  su2: Su2Sim | null;
  u1: U1Sim | null;
  data: Float64Array[];
}

export function makeTensionScan(group: ScanGroup, size: number, betas: readonly number[], warmup: number, measurements: number, seed: number): TensionScan {
  const dims = [size, size, size, size];
  return {
    group,
    betas,
    warmup,
    measurements,
    index: 0,
    done: 0,
    points: [],
    su2: group === 'SU(2)' ? makeSu2Sim(dims, betas[0], seed, 'hot') : null,
    u1: group === 'U(1)' ? makeU1Sim(dims, betas[0], seed) : null,
    data: [0, 1, 2].map(() => new Float64Array(measurements)),
  };
}

/** One update (and, after the warm-up, one measurement) at the current β. Returns false when finished. */
export function stepTensionScan(scan: TensionScan): boolean {
  if (scan.index >= scan.betas.length) return false;
  const beta = scan.betas[scan.index];
  let loops: Float64Array | null = null;
  const measure = scan.done >= scan.warmup;
  if (scan.su2) {
    scan.su2.beta = beta;
    while (!advanceSu2Sim(scan.su2, scan.su2.lat.volume));
    if (measure) loops = su2LoopAverages(scan.su2.lat, scan.su2.links, 2);
  } else if (scan.u1) {
    scan.u1.beta = beta;
    u1Update(scan.u1);
    if (measure) loops = u1LoopAverages(scan.u1, 2);
  }
  if (loops) {
    const k = scan.done - scan.warmup;
    scan.data[0][k] = loops[0];
    scan.data[1][k] = loops[1];
    scan.data[2][k] = loops[3];
  }
  scan.done++;
  if (scan.done < scan.warmup + scan.measurements) return true;
  const p = meanAndError(scan.data[0], 12);
  const force = jackknife(scan.data, ([w11, w12, w22]) => creutzRatio((r, t) => (r * t === 1 ? w11 : r * t === 2 ? w12 : w22), 2, 2), 12);
  scan.points.push({ beta, plaquette: { value: p.mean, error: p.error }, force });
  scan.index++;
  scan.done = 0;
  return scan.index < scan.betas.length;
}

/**
 * The midpoint of the largest fall in the force between neighbouring couplings. Falls smaller than
 * three standard errors are passed over, since short runs at strong coupling are mostly noise.
 */
export function steepestFall(points: readonly { beta: number; force: Estimate }[]): number {
  let best = 0;
  let where = NaN;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const fall = a.force.value - b.force.value;
    if (fall > best && fall > 3 * Math.hypot(a.force.error, b.force.error)) {
      best = fall;
      where = (a.beta + b.beta) / 2;
    }
  }
  return where;
}
