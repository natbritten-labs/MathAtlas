/**
 * A chain of coupled oscillators and its quantum theory: the smallest model of
 * a free field.
 *
 * Classical chain. N unit masses q_x, each joined to its neighbours by a unit
 * spring and tied to its rest position by a pinning spring of strength m²:
 *
 *   H = ½ Σ p_x² + ½ Σ (q_{x+1} − q_x)² + ½ m² Σ q_x²
 *
 * Its normal modes are plane waves (ring) or standing waves (fixed ends) with
 * ω² = m² + 4 sin²(k/2). Units: ħ = 1, lattice spacing 1, spring constant 1.
 *
 * Quantum chain. Each mode is a harmonic oscillator with levels (n + ½) ω. A
 * state with n_k quanta in mode k has energy Σ n_k ω_k above the vacuum and
 * momentum Σ n_k k. One quantum spread over nearby modes is a wave packet; a
 * coherent state of one mode is the nearest thing to a classical wave.
 */

export type Boundary = 'ring' | 'fixed';

export interface ChainMode {
  /** Wavenumber: 2πj/N in (−π, π] on a ring, πj/(N + 1) in (0, π) with fixed ends. */
  k: number;
  /** Angular frequency, √(m² + 4 sin²(k/2)). */
  omega: number;
}

export interface Chain {
  n: number;
  m2: number;
  boundary: Boundary;
  /** Modes in ascending order of k. */
  modes: ChainMode[];
  /** cos(kx) per mode (ring), or the unit standing wave √(2/(N+1)) sin(k(x+1)) (fixed ends). */
  cosTable: Float64Array[];
  /** sin(kx) per mode (ring); unused with fixed ends. */
  sinTable: Float64Array[];
}

/** The lattice dispersion relation ω(k) = √(m² + 4 sin²(k/2)). */
export function dispersion(k: number, m2: number): number {
  const s = 2 * Math.sin(k / 2);
  return Math.sqrt(m2 + s * s);
}

/** Group velocity dω/dk = sin k / ω of the lattice dispersion relation. */
export function groupVelocity(k: number, m2: number): number {
  return Math.sin(k) / dispersion(k, m2);
}

/** The stiffness matrix K, so that the equations of motion read q̈ = −K q. */
export function stiffnessMatrix(n: number, m2: number, boundary: Boundary): number[][] {
  const K: number[][] = [];
  for (let i = 0; i < n; i++) K.push(new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    K[i][i] += 2 + m2;
    if (i + 1 < n) {
      K[i][i + 1] -= 1;
      K[i + 1][i] -= 1;
    } else if (boundary === 'ring') {
      // On a ring of two the single neighbour is reached both ways round.
      K[i][0] -= 1;
      K[0][i] -= 1;
    }
  }
  return K;
}

export function makeChain(n: number, m2: number, boundary: Boundary): Chain {
  const modes: ChainMode[] = [];
  const cosTable: Float64Array[] = [];
  const sinTable: Float64Array[] = [];
  if (boundary === 'ring') {
    for (let j = -Math.floor((n - 1) / 2); j <= Math.floor(n / 2); j++) {
      const k = (2 * Math.PI * j) / n;
      modes.push({ k, omega: dispersion(k, m2) });
      const c = new Float64Array(n);
      const s = new Float64Array(n);
      for (let x = 0; x < n; x++) {
        // Reduce j·x mod n first so the tables are exactly periodic.
        const a = (2 * Math.PI * ((((j * x) % n) + n) % n)) / n;
        c[x] = Math.cos(a);
        s[x] = Math.sin(a);
      }
      cosTable.push(c);
      sinTable.push(s);
    }
  } else {
    const norm = Math.sqrt(2 / (n + 1));
    for (let j = 1; j <= n; j++) {
      const k = (Math.PI * j) / (n + 1);
      modes.push({ k, omega: dispersion(k, m2) });
      const c = new Float64Array(n);
      for (let x = 0; x < n; x++) c[x] = norm * Math.sin(k * (x + 1));
      cosTable.push(c);
      sinTable.push(new Float64Array(0));
    }
  }
  return { n, m2, boundary, modes, cosTable, sinTable };
}

function accelerate(chain: Chain, q: Float64Array, p: Float64Array, h: number): void {
  const { n, m2, boundary } = chain;
  const diag = 2 + m2;
  for (let i = 0; i < n; i++) {
    let left: number;
    let right: number;
    if (boundary === 'ring') {
      left = q[i === 0 ? n - 1 : i - 1];
      right = q[i === n - 1 ? 0 : i + 1];
    } else {
      left = i === 0 ? 0 : q[i - 1];
      right = i === n - 1 ? 0 : q[i + 1];
    }
    p[i] += h * (left + right - diag * q[i]);
  }
}

/** Advance (q, p) in place by `steps` velocity-Verlet steps of size dt (symplectic, second order). */
export function evolveChain(chain: Chain, q: Float64Array, p: Float64Array, dt: number, steps: number): void {
  if (steps <= 0) return;
  const n = chain.n;
  accelerate(chain, q, p, dt / 2);
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n; i++) q[i] += dt * p[i];
    accelerate(chain, q, p, s === steps - 1 ? dt / 2 : dt);
  }
}

/** Total energy ½ Σ p² + ½ Σ (Δq)² + ½ m² Σ q². */
export function chainEnergy(chain: Chain, q: ArrayLike<number>, p: ArrayLike<number>): number {
  const { n, m2, boundary } = chain;
  let e = 0;
  for (let i = 0; i < n; i++) {
    e += 0.5 * p[i] * p[i] + 0.5 * m2 * q[i] * q[i];
    if (i + 1 < n) e += 0.5 * (q[i + 1] - q[i]) ** 2;
  }
  if (boundary === 'ring') e += 0.5 * (q[0] - q[n - 1]) ** 2;
  else e += 0.5 * q[0] * q[0] + 0.5 * q[n - 1] * q[n - 1];
  return e;
}

/**
 * The energy carried by each normal mode; the entries add up to chainEnergy.
 * With fixed ends the modes are standing waves and the energy is
 * ½(p_j² + ω_j² q_j²). On a ring the modes are travelling waves of signed
 * wavenumber k, with energy ω |a_k|² where a_k = (ω φ_k + i π_k)/√(2ω) and
 * φ_k, π_k are the Fourier components of q and p: a wave moving to the right
 * has all its energy at k > 0.
 */
export function modeEnergies(chain: Chain, q: ArrayLike<number>, p: ArrayLike<number>): Float64Array {
  const { n, modes, cosTable, sinTable, boundary } = chain;
  const out = new Float64Array(modes.length);
  for (let j = 0; j < modes.length; j++) {
    const w = modes[j].omega;
    const c = cosTable[j];
    if (boundary === 'fixed') {
      let qj = 0;
      let pj = 0;
      for (let x = 0; x < n; x++) {
        qj += c[x] * q[x];
        pj += c[x] * p[x];
      }
      out[j] = 0.5 * (pj * pj + w * w * qj * qj);
    } else {
      const s = sinTable[j];
      let qr = 0;
      let qi = 0;
      let pr = 0;
      let pi = 0;
      for (let x = 0; x < n; x++) {
        qr += c[x] * q[x];
        qi -= s[x] * q[x];
        pr += c[x] * p[x];
        pi -= s[x] * p[x];
      }
      out[j] = (0.5 * ((w * qr - pi) ** 2 + (w * qi + pr) ** 2)) / n;
    }
  }
  return out;
}

/**
 * The state with one mode excited at the given amplitude: a travelling wave
 * A cos(kx − ωt) on a ring, a standing wave A sin(k(x+1)) cos ωt with fixed ends.
 */
export function exciteMode(chain: Chain, index: number, amplitude: number): { q: Float64Array; p: Float64Array } {
  const { n, modes, cosTable, sinTable, boundary } = chain;
  const q = new Float64Array(n);
  const p = new Float64Array(n);
  const w = modes[index].omega;
  if (boundary === 'ring') {
    for (let x = 0; x < n; x++) {
      q[x] = amplitude * cosTable[index][x];
      p[x] = amplitude * w * sinTable[index][x];
    }
  } else {
    const norm = Math.sqrt((n + 1) / 2);
    for (let x = 0; x < n; x++) q[x] = amplitude * norm * cosTable[index][x];
  }
  return { q, p };
}

/**
 * On a ring: the momenta that send the shape q off to the right, built by
 * keeping only the k > 0 travelling waves in its Fourier decomposition. (The
 * k = 0 and k = π components cannot travel and are left at rest.)
 */
export function rightMovingMomenta(chain: Chain, q: ArrayLike<number>): Float64Array {
  const { n, modes, cosTable, sinTable } = chain;
  const p = new Float64Array(n);
  if (chain.boundary !== 'ring') return p;
  for (let j = 0; j < modes.length; j++) {
    const { k, omega } = modes[j];
    if (k <= 1e-12 || k >= Math.PI - 1e-12) continue;
    const c = cosTable[j];
    const s = sinTable[j];
    let re = 0;
    let im = 0;
    for (let x = 0; x < n; x++) {
      re += c[x] * q[x];
      im -= s[x] * q[x];
    }
    // p_x = (2/N) Re[−iω φ̃_k e^{ikx}] with φ̃_k = re + i·im
    for (let x = 0; x < n; x++) p[x] += ((2 * omega) / n) * (im * c[x] + re * s[x]);
  }
  return p;
}

// ---------------------------------------------------------------------------
// One quantum oscillator
// ---------------------------------------------------------------------------

/**
 * The normalised energy eigenfunctions ψ_0 … ψ_nMax of a unit-mass harmonic
 * oscillator of frequency ω, evaluated at q (Hermite functions, by the stable
 * three-term recurrence).
 */
export function oscillatorEigenfunctions(nMax: number, q: number, omega = 1): number[] {
  const xi = Math.sqrt(omega) * q;
  const psi = new Array<number>(nMax + 1);
  psi[0] = Math.pow(omega / Math.PI, 0.25) * Math.exp(-0.5 * xi * xi);
  if (nMax >= 1) psi[1] = Math.SQRT2 * xi * psi[0];
  for (let n = 2; n <= nMax; n++) {
    psi[n] = Math.sqrt(2 / n) * xi * psi[n - 1] - Math.sqrt((n - 1) / n) * psi[n - 2];
  }
  return psi;
}

/** Poisson probabilities e^{−μ} μ^n / n! for n = 0 … nMax: the number distribution of a coherent state. */
export function poissonWeights(mean: number, nMax: number): number[] {
  const w = new Array<number>(nMax + 1);
  w[0] = Math.exp(-mean);
  for (let n = 1; n <= nMax; n++) w[n] = (w[n - 1] * mean) / n;
  return w;
}

/** Amplitude √(2n̄/ω) of the classical oscillation a coherent state of mean number n̄ follows. */
export function coherentAmplitude(nbar: number, omega = 1): number {
  return Math.sqrt((2 * nbar) / omega);
}

/**
 * ⟨q⟩ at time t in a coherent state, computed from its expansion in number
 * states: ⟨q⟩ = √(2/ω) Re Σ c_n c_{n+1} √(n+1) e^{−iωt}.
 */
export function coherentMeanQ(nbar: number, omega: number, t: number, nMax = 200): number {
  const w = poissonWeights(nbar, nMax + 1);
  let a = 0;
  for (let n = 0; n <= nMax; n++) a += Math.sqrt(w[n] * w[n + 1] * (n + 1));
  return Math.sqrt(2 / omega) * a * Math.cos(omega * t);
}

/**
 * Probability density of q at time t in a coherent state: a Gaussian of the
 * vacuum's width (variance 1/2ω) centred on the classical trajectory.
 */
export function coherentDensity(q: number, nbar: number, omega: number, t: number): number {
  const d = q - coherentAmplitude(nbar, omega) * Math.cos(omega * t);
  return Math.sqrt(omega / Math.PI) * Math.exp(-omega * d * d);
}

/**
 * The same density from the definition, |Σ c_n ψ_n(q) e^{−i(n+½)ωt}|² with
 * c_n = e^{−n̄/2} n̄^{n/2}/√n!. Used to check the closed form.
 */
export function coherentDensityFromNumberStates(
  q: number,
  nbar: number,
  omega: number,
  t: number,
  nMax = 120
): number {
  const w = poissonWeights(nbar, nMax);
  const psi = oscillatorEigenfunctions(nMax, q, omega);
  let re = 0;
  let im = 0;
  for (let n = 0; n <= nMax; n++) {
    const c = Math.sqrt(w[n]) * psi[n];
    re += c * Math.cos(n * omega * t);
    im -= c * Math.sin(n * omega * t);
  }
  return re * re + im * im;
}

// ---------------------------------------------------------------------------
// Many quanta: Fock states and counting
// ---------------------------------------------------------------------------

/** Energy above the vacuum, Σ n_k ω_k. */
export function fockEnergy(occupation: readonly number[], modes: readonly ChainMode[]): number {
  return occupation.reduce((e, n, j) => e + n * modes[j].omega, 0);
}

/** Total momentum Σ n_k k (on a lattice ring, meaningful modulo 2π). */
export function fockMomentum(occupation: readonly number[], modes: readonly ChainMode[]): number {
  return occupation.reduce((s, n, j) => s + n * modes[j].k, 0);
}

/** The vacuum's energy ½ Σ ω_k. */
export function zeroPointEnergy(modes: readonly ChainMode[]): number {
  return modes.reduce((e, mode) => e + 0.5 * mode.omega, 0);
}

/** Zero-point energy per site of an infinitely long chain, (1/4π) ∫ ω dk over the Brillouin zone. */
export function zeroPointEnergyPerSite(m2: number): number {
  const steps = 2000;
  // Simpson's rule on [0, π]; the integrand is even in k.
  const h = Math.PI / steps;
  let sum = dispersion(0, m2) + dispersion(Math.PI, m2);
  for (let i = 1; i < steps; i++) sum += (i % 2 ? 4 : 2) * dispersion(i * h, m2);
  return (sum * h) / 3 / (2 * Math.PI);
}

export function binomial(a: number, b: number): number {
  if (b < 0 || b > a) return 0;
  let r = 1;
  for (let i = 1; i <= Math.min(b, a - b); i++) r = (r * (a - i + 1)) / i;
  return Math.round(r);
}

/** Every way to put n identical quanta into M modes, as occupation lists (n_1, …, n_M). */
export function bosonicStates(modes: number, quanta: number): number[][] {
  const out: number[][] = [];
  const current = new Array<number>(modes).fill(0);
  const place = (mode: number, left: number) => {
    if (mode === modes - 1) {
      current[mode] = left;
      out.push(current.slice());
      return;
    }
    for (let c = left; c >= 0; c--) {
      current[mode] = c;
      place(mode + 1, left - c);
    }
  };
  if (modes > 0) place(0, quanta);
  return out;
}

/** Every way to put n labelled objects into M boxes: entry i is the box (0 … M−1) holding object i. */
export function labelledAssignments(modes: number, quanta: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < quanta; i++) {
    const next: number[][] = [];
    for (const partial of out) for (let b = 0; b < modes; b++) next.push([...partial, b]);
    out = next;
  }
  return out;
}

/** The occupation list a labelled assignment reduces to once the labels are erased. */
export function occupationOf(assignment: readonly number[], modes: number): number[] {
  const occ = new Array<number>(modes).fill(0);
  for (const b of assignment) occ[b]++;
  return occ;
}

// ---------------------------------------------------------------------------
// The field on a ring: coherent waves and one-quantum packets
// ---------------------------------------------------------------------------

/**
 * Amplitude of the mean field ⟨φ_x⟩ = A cos(kx − ωt) when one travelling mode
 * of an N-site ring is in a coherent state of mean number n̄: A = √(2n̄/(ωN)).
 */
export function coherentFieldAmplitude(nbar: number, omega: number, n: number): number {
  return Math.sqrt((2 * nbar) / (omega * n));
}

/**
 * Standard deviation of the field at one site in the vacuum,
 * ⟨φ_x²⟩ = (1/N) Σ_k 1/(2ω_k). A coherent state has exactly the same spread.
 * Needs m² > 0 on a ring (the k = 0 mode is otherwise unconfined).
 */
export function vacuumFieldSigma(chain: Chain): number {
  let s = 0;
  for (const mode of chain.modes) s += 1 / (2 * mode.omega);
  return Math.sqrt(s / chain.n);
}

export interface QuantumPacket {
  /** Real and imaginary parts of the amplitude c_k of each ring mode; Σ |c_k|² = 1. */
  re: Float64Array;
  im: Float64Array;
}

/**
 * One quantum shared between ring modes near k0: Σ_k c_k a†_k |0⟩ with
 * c_k ∝ exp(−(k − k0)²/4σ²) e^{−ik x0}, a packet centred on site x0.
 */
export function makeQuantumPacket(chain: Chain, k0: number, sigmaK: number, x0: number): QuantumPacket {
  const m = chain.modes.length;
  const re = new Float64Array(m);
  const im = new Float64Array(m);
  let norm = 0;
  for (let j = 0; j < m; j++) {
    const k = chain.modes[j].k;
    let d = k - k0;
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const g = Math.exp(-(d * d) / (4 * sigmaK * sigmaK));
    re[j] = g * Math.cos(k * x0);
    im[j] = -g * Math.sin(k * x0);
    norm += g * g;
  }
  const scale = 1 / Math.sqrt(norm);
  for (let j = 0; j < m; j++) {
    re[j] *= scale;
    im[j] *= scale;
  }
  return { re, im };
}

/** Energy of the packet above the vacuum, Σ |c_k|² ω_k. */
export function packetEnergy(chain: Chain, packet: QuantumPacket): number {
  let e = 0;
  for (let j = 0; j < chain.modes.length; j++) {
    e += (packet.re[j] ** 2 + packet.im[j] ** 2) * chain.modes[j].omega;
  }
  return e;
}

/**
 * Expected energy density of a one-quantum packet at time t, above the vacuum
 * (normal ordered): with f_x = Σ c_k e^{i(kx − ωt)}/√(2ωN) and g_x = ∂f_x/∂t,
 *
 *   ⟨h_x⟩ = |g_x|² + m² |f_x|² + ½ (|f_{x+1} − f_x|² + |f_x − f_{x−1}|²).
 *
 * Its sum over sites is packetEnergy. The expected field ⟨φ_x⟩ of such a state
 * is zero at every site and time.
 */
export function packetEnergyDensity(chain: Chain, packet: QuantumPacket, t: number): Float64Array {
  const { n, m2, modes, cosTable, sinTable } = chain;
  const fr = new Float64Array(n);
  const fi = new Float64Array(n);
  const gr = new Float64Array(n);
  const gi = new Float64Array(n);
  for (let j = 0; j < modes.length; j++) {
    const mag2 = packet.re[j] ** 2 + packet.im[j] ** 2;
    if (mag2 < 1e-24) continue;
    const w = modes[j].omega;
    const amp = 1 / Math.sqrt(2 * w * n);
    const ct = Math.cos(w * t);
    const st = Math.sin(w * t);
    // a = c_k e^{−iωt} / √(2ωN)
    const ar = amp * (packet.re[j] * ct + packet.im[j] * st);
    const ai = amp * (packet.im[j] * ct - packet.re[j] * st);
    const c = cosTable[j];
    const s = sinTable[j];
    for (let x = 0; x < n; x++) {
      const zr = ar * c[x] - ai * s[x];
      const zi = ar * s[x] + ai * c[x];
      fr[x] += zr;
      fi[x] += zi;
      // multiply by −iω
      gr[x] += w * zi;
      gi[x] -= w * zr;
    }
  }
  const h = new Float64Array(n);
  for (let x = 0; x < n; x++) {
    const xp = (x + 1) % n;
    const xm = (x + n - 1) % n;
    const up = (fr[xp] - fr[x]) ** 2 + (fi[xp] - fi[x]) ** 2;
    const down = (fr[x] - fr[xm]) ** 2 + (fi[x] - fi[xm]) ** 2;
    h[x] = gr[x] ** 2 + gi[x] ** 2 + m2 * (fr[x] ** 2 + fi[x] ** 2) + 0.5 * (up + down);
  }
  return h;
}
