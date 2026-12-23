/**
 * Atoms with many electrons, solved self-consistently. Each electron moves in the pull of the nucleus
 * and the average push of all the electrons, and that average is recomputed from their waves until
 * it stops changing (D. R. Hartree's idea of 1928). Exchange and correlation are treated by the local
 * spin-density approximation of density-functional theory (W. Kohn and L. J. Sham, 1965) with
 * the formula of S. H. Vosko, L. Wilk and M. Nusair (Can. J. Phys. 58, 1200, 1980). Partly filled
 * shells are averaged to a sphere, and relativity is left out.
 *
 * Atomic units throughout: Bohr radii and hartrees.
 */

export interface Shell {
  n: number;
  l: number;
  up: number;
  down: number;
}

export interface Occupied extends Shell {
  /** Energies of the up and down orbitals, hartrees (NaN where there is no electron of that spin). */
  eUp: number;
  eDown: number;
  /** u = r·R(r) for each spin, normalised. */
  uUp: Float64Array;
  uDown: Float64Array;
}

export interface AtomResult {
  Z: number;
  r: Float64Array;
  /** Spacing in ln r. */
  h: number;
  shells: Occupied[];
  total: number;
  /** 4πr²n(r), electrons per Bohr radius. */
  shellDensity: Float64Array;
  /** Self-consistent potential for an up electron, hartrees. */
  potential: Float64Array;
  iterations: number;
  converged: boolean;
}

/** Hund's first rule: fill a subshell with one spin first. */
export function shell(n: number, l: number, electrons: number): Shell {
  const cap = 2 * l + 1;
  const up = Math.min(cap, electrons);
  return { n, l, up, down: electrons - up };
}

/** Filling order for the ground states of H to Kr, and the two exceptions among them. */
const ORDER: [number, number][] = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [3, 2], [4, 1]];

/** The configuration the simple filling rule predicts. */
export function ruleConfiguration(electrons: number): Shell[] {
  const out: Shell[] = [];
  let left = electrons;
  for (const [n, l] of ORDER) {
    if (left <= 0) break;
    const k = Math.min(left, 2 * (2 * l + 1));
    out.push(shell(n, l, k));
    left -= k;
  }
  return out.sort((a, b) => a.n - b.n || a.l - b.l);
}

/** The observed ground configuration (NIST ASD): the rule, but for chromium and copper. */
export function groundConfiguration(Z: number): Shell[] {
  const c = ruleConfiguration(Z);
  if (Z !== 24 && Z !== 29) return c;
  return c.map((s) => (s.n === 4 && s.l === 0 ? shell(4, 0, 1) : s.n === 3 && s.l === 2 ? shell(3, 2, Z === 24 ? 5 : 10) : s));
}

/** The observed ground configuration of the ion with one electron fewer (NIST ASD). */
export function ionConfiguration(Z: number): Shell[] {
  // d electrons left in the ions of scandium to zinc, and how many 4s.
  const metals: Record<number, [number, number]> = { 21: [1, 1], 22: [2, 1], 23: [4, 0], 24: [5, 0], 25: [5, 1], 26: [6, 1], 27: [8, 0], 28: [9, 0], 29: [10, 0], 30: [10, 1] };
  if (metals[Z]) {
    const [d, s] = metals[Z];
    const out = [...ruleConfiguration(18), shell(3, 2, d)];
    if (s > 0) out.push(shell(4, 0, s));
    return out;
  }
  return ruleConfiguration(Z - 1).length && Z > 30 ? gallium(Z) : ruleConfiguration(Z - 1);
}

function gallium(Z: number): Shell[] {
  const out = [...ruleConfiguration(18), shell(3, 2, 10), shell(4, 0, 2)];
  if (Z > 31) out.push(shell(4, 1, Z - 31));
  return out;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const letters = 'spdf';
export const configurationText = (c: readonly Shell[]) =>
  c
    .filter((s) => s.up + s.down > 0)
    .map((s) => `${s.n}${letters[s.l]}${String(s.up + s.down).split('').map((d) => SUP[Number(d)]).join('')}`)
    .join(' ');

// ---- Exchange and correlation -------------------------------------------------------------------

interface Fit {
  A: number;
  x0: number;
  b: number;
  c: number;
}
const PARA: Fit = { A: 0.0310907, x0: -0.10498, b: 3.72744, c: 12.9352 };
const FERRO: Fit = { A: 0.01554535, x0: -0.325, b: 7.06042, c: 18.0578 };
const STIFF: Fit = { A: -1 / (6 * Math.PI * Math.PI), x0: -0.0047584, b: 1.13107, c: 13.0045 };

/** The fitted function and its derivative in x = √rs. */
function fit({ A, x0, b, c }: Fit, x: number): [number, number] {
  const X = x * x + b * x + c;
  const X0 = x0 * x0 + b * x0 + c;
  const Q = Math.sqrt(4 * c - b * b);
  const at = Math.atan(Q / (2 * x + b));
  const k = (b * x0) / X0;
  const f = A * (Math.log((x * x) / X) + ((2 * b) / Q) * at - k * (Math.log((x - x0) ** 2 / X) + ((2 * (b + 2 * x0)) / Q) * at));
  const den = Q * Q + (2 * x + b) ** 2;
  const df = A * (2 / x - (2 * x + b) / X - (4 * b) / den - k * (2 / (x - x0) - (2 * x + b) / X - (4 * (b + 2 * x0)) / den));
  return [f, df];
}

/** Exchange–correlation energy per electron, and the potentials for up and down, at given densities. */
export function exchangeCorrelation(nUp: number, nDown: number): [number, number, number] {
  const n = nUp + nDown;
  if (n < 1e-18) return [0, 0, 0];
  const cx = (6 / Math.PI) ** (1 / 3);
  const vxUp = -cx * Math.cbrt(nUp);
  const vxDown = -cx * Math.cbrt(nDown);
  const ex = (0.75 * (vxUp * nUp + vxDown * nDown)) / n;
  const rs = Math.cbrt(3 / (4 * Math.PI * n));
  const x = Math.sqrt(rs);
  const z = Math.max(-1, Math.min(1, (nUp - nDown) / n));
  const [ep, dp] = fit(PARA, x);
  const [ef, df] = fit(FERRO, x);
  const [es, ds] = fit(STIFF, x);
  const F2 = 1.7099209341613657;
  const norm = 2 ** (4 / 3) - 2;
  const g = ((1 + z) ** (4 / 3) + (1 - z) ** (4 / 3) - 2) / norm;
  const dg = ((4 / 3) * (Math.cbrt(1 + z) - Math.cbrt(1 - z))) / norm;
  const z3 = z * z * z;
  const z4 = z3 * z;
  const ec = ep + ((es * g) / F2) * (1 - z4) + (ef - ep) * g * z4;
  const dx = dp + ((ds * g) / F2) * (1 - z4) + (df - dp) * g * z4;
  const dz = (es / F2) * (dg * (1 - z4) - 4 * z3 * g) + (ef - ep) * (dg * z4 + 4 * z3 * g);
  // rs dεc/drs = x/2 dεc/dx
  const common = ec - (x / 6) * dx;
  return [ex + ec, vxUp + common + (1 - z) * dz, vxDown + common - (1 + z) * dz];
}

// ---- One orbital in a given potential -------------------------------------------------------------

/**
 * The state with n − l − 1 nodes in potential V, by Numerov's rule on a grid even in ln r. With
 * u = √r y the equation is y″ = [(l + ½)² + 2r²(V − E)] y.
 */
export function radialState(r: Float64Array, h: number, V: Float64Array, n: number, l: number, guess = NaN): { E: number; u: Float64Array } {
  const N = r.length;
  const want = n - l - 1;
  const q = (l + 0.5) ** 2;
  const k = (h * h) / 12;
  const y = new Float64Array(N);
  const g = (i: number, E: number) => q + 2 * r[i] * r[i] * (V[i] - E);
  /** Nodes of the solution that starts at the nucleus. */
  const nodes = (E: number): number => {
    let a = r[0] ** (l + 0.5);
    let b = r[1] ** (l + 0.5);
    let wa = a * (1 - k * g(0, E));
    let wb = b * (1 - k * g(1, E));
    let count = 0;
    for (let i = 1; i + 1 < N; i++) {
      const gi = g(i, E);
      // Deep in the forbidden tail the solution only grows: no more nodes to find.
      if (gi * h * h > 6 && i > N / 2) break;
      const w = 2 * wb - wa + 12 * k * gi * b;
      const c = w / (1 - k * g(i + 1, E));
      if (c * b < 0) count++;
      wa = wb;
      wb = w;
      a = b;
      b = c;
      if (Math.abs(b) > 1e200) {
        wa *= 1e-200;
        wb *= 1e-200;
        b *= 1e-200;
      }
    }
    return count;
  };
  let lo = -Infinity;
  for (let i = 0; i < N; i++) lo = i === 0 ? V[0] + q / (2 * r[0] ** 2) : Math.min(lo, V[i] + (l * (l + 1)) / (2 * r[i] ** 2));
  let hi = 0;
  if (Number.isFinite(guess) && guess < 0) {
    const w = Math.max(0.02, Math.abs(guess) * 0.03);
    if (guess - w > lo && nodes(guess - w) <= want) lo = guess - w;
    if (guess + w < hi && nodes(guess + w) > want) hi = guess + w;
  }
  for (let it = 0; it < 60 && hi - lo > 1e-9 * Math.max(1, Math.abs(lo)); it++) {
    const mid = 0.5 * (lo + hi);
    if (nodes(mid) > want) hi = mid;
    else lo = mid;
  }
  const E = 0.5 * (lo + hi);
  // Join a solution from the nucleus to one from far away at the outer turning point.
  let turn = N - 3;
  while (turn > 2 && g(turn, E) > 0) turn--;
  if (turn < 3 || turn > N - 4) turn = Math.floor(N / 2);
  y[0] = r[0] ** (l + 0.5);
  y[1] = r[1] ** (l + 0.5);
  for (let i = 1; i < turn; i++) y[i + 1] = (2 * y[i] * (1 + 5 * k * g(i, E)) - y[i - 1] * (1 - k * g(i - 1, E))) / (1 - k * g(i + 1, E));
  const join = y[turn];
  let last = N - 1;
  let decay = 0;
  for (let i = turn; i < N; i++) {
    decay += h * Math.sqrt(Math.max(0, g(i, E)));
    if (decay > 40) {
      last = i;
      break;
    }
  }
  y[last] = 1e-30;
  y[last - 1] = y[last] * Math.exp(h * Math.sqrt(Math.max(0, g(last, E))));
  for (let i = last - 1; i > turn; i--) y[i - 1] = (2 * y[i] * (1 + 5 * k * g(i, E)) - y[i + 1] * (1 - k * g(i + 1, E))) / (1 - k * g(i - 1, E));
  const f = join / y[turn];
  for (let i = turn; i <= last; i++) y[i] *= f;
  // ∫u² dr = ∫ y² r² dx
  let s = 0;
  for (let i = 0; i < N; i++) s += y[i] * y[i] * r[i] * r[i] * h;
  const a = 1 / Math.sqrt(s);
  const u = new Float64Array(N);
  for (let i = 0; i < N; i++) u[i] = a * y[i] * Math.sqrt(r[i]);
  return { E, u };
}

/** Running integral of f over ln r, with the end correction that makes the trapezium rule fourth order. */
function runningIntegral(f: Float64Array, h: number): Float64Array {
  const N = f.length;
  const out = new Float64Array(N);
  const d = (i: number) => (i <= 0 ? f[1] - f[0] : i >= N - 1 ? f[N - 1] - f[N - 2] : 0.5 * (f[i + 1] - f[i - 1]));
  let s = 0;
  for (let i = 1; i < N; i++) {
    s += 0.5 * (f[i] + f[i - 1]);
    out[i] = h * (s - (d(i) - d(0)) / 12);
  }
  return out;
}

export interface AtomOptions {
  /** Points per unit of ln r. */
  resolution?: number;
  maxIterations?: number;
  /** Start from the potential of a solved atom, which saves iterations. */
  from?: AtomResult;
}

/** Solve an atom or ion with nuclear charge Z and the given shells. */
export function solveAtom(Z: number, shells: readonly Shell[], { resolution = 45, maxIterations = 120, from }: AtomOptions = {}): AtomResult {
  const r0 = 1e-6 / Z;
  const rMax = 45;
  const N = Math.ceil(Math.log(rMax / r0) * resolution);
  const h = Math.log(rMax / r0) / (N - 1);
  const r = Float64Array.from({ length: N }, (_, i) => r0 * Math.exp(i * h));
  const active = shells.filter((s) => s.up + s.down > 0);
  const electrons = active.reduce((s, c) => s + c.up + c.down, 0);
  let vUp: Float64Array;
  let vDown: Float64Array;
  if (from && from.r.length === N && Math.abs(from.r[0] - r0) < 1e-12) {
    vUp = from.potential.slice();
    vDown = from.potential.slice();
  } else {
    // A screened nucleus: the outermost electron still sees about one charge.
    vUp = r.map((x) => -((Z - electrons + 1) + (electrons - 1) / (1 + 0.9 * Math.cbrt(Z) * x) ** 2) / x);
    vDown = vUp.slice();
  }
  const state: Occupied[] = active.map((s) => ({ ...s, eUp: NaN, eDown: NaN, uUp: new Float64Array(N), uDown: new Float64Array(N) }));
  const nUp = new Float64Array(N);
  const nDown = new Float64Array(N);
  let total = 0;
  let converged = false;
  let iterations = 0;
  let previous = Infinity;
  let mix = 0.45;
  let lastChange = Infinity;
  const polarised = active.some((s) => s.up !== s.down);
  for (; iterations < maxIterations; ) {
    iterations++;
    nUp.fill(0);
    nDown.fill(0);
    let sum = 0;
    for (const s of state) {
      if (s.up > 0) {
        const a = radialState(r, h, vUp, s.n, s.l, s.eUp);
        s.eUp = a.E;
        s.uUp = a.u;
        sum += s.up * a.E;
        for (let i = 0; i < N; i++) nUp[i] += (s.up * a.u[i] * a.u[i]) / (4 * Math.PI * r[i] * r[i]);
      }
      if (s.down > 0) {
        if (!polarised) {
          s.eDown = s.eUp;
          s.uDown = s.uUp;
        } else {
          const a = radialState(r, h, vDown, s.n, s.l, s.eDown);
          s.eDown = a.E;
          s.uDown = a.u;
        }
        sum += s.down * s.eDown;
        for (let i = 0; i < N; i++) nDown[i] += (s.down * s.uDown[i] * s.uDown[i]) / (4 * Math.PI * r[i] * r[i]);
      }
    }
    // Charge inside r, and the potential of the charge outside it.
    const q = new Float64Array(N);
    const p = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const n = nUp[i] + nDown[i];
      q[i] = 4 * Math.PI * n * r[i] ** 3;
      p[i] = 4 * Math.PI * n * r[i] ** 2;
    }
    const Q = runningIntegral(q, h);
    const P = runningIntegral(p, h);
    let eVin = 0;
    let eHartree = 0;
    let eXc = 0;
    let change = 0;
    const outUp = new Float64Array(N);
    const outDown = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const vh = Q[i] / r[i] + (P[N - 1] - P[i]);
      const [e, a, b] = exchangeCorrelation(nUp[i], nDown[i]);
      outUp[i] = -Z / r[i] + vh + a;
      outDown[i] = -Z / r[i] + vh + b;
      const w = 4 * Math.PI * r[i] ** 3 * h;
      // Kinetic energy is Σε less the potential the orbitals were solved in.
      eVin += w * (nUp[i] * vUp[i] + nDown[i] * vDown[i]);
      eHartree += w * (nUp[i] + nDown[i]) * (0.5 * vh - Z / r[i]);
      eXc += w * (nUp[i] + nDown[i]) * e;
      change = Math.max(change, r[i] * Math.abs(outUp[i] - vUp[i]), polarised ? r[i] * Math.abs(outDown[i] - vDown[i]) : 0);
    }
    total = sum - eVin + eHartree + eXc;
    if (change < 1e-4 || (Math.abs(total - previous) < 1e-8 && change < 1e-3)) {
      converged = true;
      break;
    }
    previous = total;
    // Take smaller steps when the potential starts to swing back and forth, as a filled d shell makes it.
    if (change > 0.9 * lastChange) mix = Math.max(0.05, mix * 0.6);
    lastChange = change;
    for (let i = 0; i < N; i++) {
      vUp[i] += mix * (outUp[i] - vUp[i]);
      vDown[i] += mix * (outDown[i] - vDown[i]);
    }
  }
  return {
    Z,
    r,
    h,
    shells: state,
    total,
    shellDensity: r.map((x, i) => 4 * Math.PI * x * x * (nUp[i] + nDown[i])),
    potential: vUp,
    iterations,
    converged,
  };
}

/** Energy to remove one electron: the ion's total energy less the atom's, hartrees. */
export function ionisationEnergy(Z: number, options?: AtomOptions): number {
  const atom = solveAtom(Z, groundConfiguration(Z), options);
  const ion = Z === 1 ? 0 : solveAtom(Z, ionConfiguration(Z), { ...options, from: atom }).total;
  return ion - atom.total;
}
