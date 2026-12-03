/**
 * Gauge symmetry, computed three ways.
 *
 *  1. A complex matter field ψ on the sites of a periodic two-dimensional
 *     lattice with U(1) link variables U = e^(iA): the plain and the covariant
 *     hopping energy, gauge transformations, plaquette fluxes.
 *  2. The Aharonov–Bohm effect: two-slit interference round an enclosed flux
 *     in two gauges, and the spectrum and persistent current of a
 *     tight-binding ring threaded by flux, again in two gauges.
 *  3. The QED series for the electron's anomalous magnetic moment, with its
 *     coefficients and inputs as sourced data.
 *
 * Natural units ħ = c = 1; lattice spacing 1; flux in units of the flux
 * quantum h/e, so that one unit of flux is a phase of 2π.
 */
import { hermitianEigenvalues } from './numerics';

const TWO_PI = 2 * Math.PI;

// ---------------------------------------------------------------------------
// 1. Matter and links on a lattice
// ---------------------------------------------------------------------------

/**
 * ψ at each site of an n × n torus, and an angle on each link: `ax[i]` sits
 * on the link from site i to its neighbour in +x, `ay[i]` on the one in +y.
 * Site (x, y) has index x + n·y.
 */
export interface GaugeField {
  n: number;
  re: Float64Array;
  im: Float64Array;
  ax: Float64Array;
  ay: Float64Array;
}

/** ψ = 1 everywhere and every link trivial. */
export function makeGaugeField(n: number): GaugeField {
  return {
    n,
    re: new Float64Array(n * n).fill(1),
    im: new Float64Array(n * n),
    ax: new Float64Array(n * n),
    ay: new Float64Array(n * n),
  };
}

export function cloneGaugeField(f: GaugeField): GaugeField {
  return { n: f.n, re: f.re.slice(), im: f.im.slice(), ax: f.ax.slice(), ay: f.ay.slice() };
}

function linkEnergy(f: GaugeField, from: number, to: number, angle: number): number {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dr = f.re[to] - (c * f.re[from] - s * f.im[from]);
  const di = f.im[to] - (s * f.re[from] + c * f.im[from]);
  return dr * dr + di * di;
}

function energy(f: GaugeField, covariant: boolean): number {
  const { n } = f;
  let total = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = x + n * y;
      const right = ((x + 1) % n) + n * y;
      const up = x + n * ((y + 1) % n);
      total += linkEnergy(f, i, right, covariant ? f.ax[i] : 0);
      total += linkEnergy(f, i, up, covariant ? f.ay[i] : 0);
    }
  }
  return total;
}

/** Σ over neighbouring pairs of |ψ(y) − ψ(x)|²: the links are ignored. */
export function hoppingEnergy(f: GaugeField): number {
  return energy(f, false);
}

/** Σ over links of |ψ(y) − U ψ(x)|² with U = e^(iA) on the link from x to y. */
export function covariantEnergy(f: GaugeField): number {
  return energy(f, true);
}

/**
 * Rotate ψ(x) by e^(iα(x)) at every site. With `withLinks`, each link from x
 * to y also changes by A → A + α(y) − α(x), which is U → e^(iα(y)) U e^(−iα(x)):
 * a gauge transformation. Without it only the matter field is rotated.
 */
export function gaugeTransform(f: GaugeField, alpha: ArrayLike<number>, withLinks = true): void {
  const { n } = f;
  for (let i = 0; i < n * n; i++) {
    const a = alpha[i];
    if (a === 0) continue;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const re = f.re[i];
    const im = f.im[i];
    f.re[i] = c * re - s * im;
    f.im[i] = s * re + c * im;
  }
  if (!withLinks) return;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = x + n * y;
      f.ax[i] += alpha[((x + 1) % n) + n * y] - alpha[i];
      f.ay[i] += alpha[x + n * ((y + 1) % n)] - alpha[i];
    }
  }
}

/**
 * The flux through every unit square: the sum of the four link angles taken
 * anticlockwise round the square whose lower-left corner is the site, not
 * reduced modulo 2π. Its phase e^(i·flux) is the product of the four links.
 */
export function plaquettes(f: GaugeField, out: Float64Array = new Float64Array(f.n * f.n)): Float64Array {
  const { n } = f;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = x + n * y;
      const right = ((x + 1) % n) + n * y;
      const up = x + n * ((y + 1) % n);
      out[i] = f.ax[i] + f.ay[right] - f.ax[up] - f.ay[i];
    }
  }
  return out;
}

/** Add `theta` to one link: a physical change, not a gauge transformation. */
export function twistLink(f: GaugeField, direction: 'x' | 'y', site: number, theta: number): void {
  (direction === 'x' ? f.ax : f.ay)[site] += theta;
}

/**
 * The sum of every plaquette's flux. On a torus each link borders two
 * squares and is traversed in opposite senses by them, so the unreduced sum
 * is exactly zero whatever the links are; reduced to (−π, π] square by
 * square it is an integer multiple of 2π.
 */
export function totalFlux(f: GaugeField): number {
  let total = 0;
  const p = plaquettes(f);
  for (let i = 0; i < p.length; i++) total += p[i];
  return total;
}

/** An angle reduced to (−π, π]. */
export function wrapAngle(angle: number): number {
  const a = angle - TWO_PI * Math.round(angle / TWO_PI);
  return a <= -Math.PI ? a + TWO_PI : a;
}

/** The largest |a[i] − b[i]|. */
export function largestDifference(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let worst = 0;
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
  return worst;
}

// ---------------------------------------------------------------------------
// 2a. Two slits and an enclosed flux
// ---------------------------------------------------------------------------

export type Point = [number, number];

/** Two different vector potentials for the same flux through a thin solenoid. */
export type SolenoidGauge = 'symmetric' | 'string';

/**
 * The symmetric potential of a thin solenoid carrying one unit of flux:
 * A = φ̂ / (2πr), circulating anticlockwise. Its curl is zero away from the
 * solenoid, and its integral round any loop enclosing the solenoid once is 1.
 */
export function symmetricPotential(point: Point, solenoid: Point): Point {
  const x = point[0] - solenoid[0];
  const y = point[1] - solenoid[1];
  const r2 = x * x + y * y;
  return [-y / (TWO_PI * r2), x / (TWO_PI * r2)];
}

/**
 * The function χ whose gradient turns the symmetric potential into the
 * string one: χ = −θ/(2π), with the polar angle θ about the solenoid measured
 * on the branch that jumps across the half-line pointing straight up from
 * it. Away from that half-line the two potentials differ by ∇χ; on it the
 * jump leaves a sheet of potential carrying the whole flux.
 */
export function stringGaugeFunction(point: Point, solenoid: Point): number {
  const x = point[0] - solenoid[0];
  const y = point[1] - solenoid[1];
  // The angle measured from the upward direction, anticlockwise, in [0, 2π).
  let theta = Math.atan2(-x, y);
  if (theta < 0) theta += TWO_PI;
  return -theta / TWO_PI;
}

/**
 * ∫ A · dl along the straight segment from p to q, per unit of flux.
 *
 * Symmetric gauge: the angle the segment sweeps about the solenoid, over 2π.
 * String gauge: A vanishes except on the half-line straight up from the
 * solenoid, so the integral is −1 for a crossing of it from left to right
 * (clockwise about the solenoid), +1 from right to left, and 0 otherwise.
 */
export function potentialIntegral(gauge: SolenoidGauge, p: Point, q: Point, solenoid: Point): number {
  const px = p[0] - solenoid[0];
  const py = p[1] - solenoid[1];
  const qx = q[0] - solenoid[0];
  const qy = q[1] - solenoid[1];
  if (gauge === 'symmetric') return Math.atan2(px * qy - py * qx, px * qx + py * qy) / TWO_PI;
  if (px < 0 === qx < 0) return 0;
  const yAtCrossing = py + ((qy - py) * (0 - px)) / (qx - px);
  if (yAtCrossing <= 0) return 0;
  return px < 0 ? -1 : 1;
}

/**
 * A two-slit experiment seen from above. Lengths are in units of the
 * electron wavelength. The barrier is the line x = 0 with slits at
 * y = ±separation/2; the source is on the axis to the left, the solenoid on
 * the axis just behind the barrier, and the screen far to the right.
 */
export interface TwoSlit {
  wavelength: number;
  separation: number;
  slitWidth: number;
  sourceX: number;
  solenoidX: number;
  screenDistance: number;
}

export const TWO_SLIT: TwoSlit = {
  wavelength: 1,
  separation: 8,
  slitWidth: 2.5,
  sourceX: -60,
  solenoidX: 3,
  screenDistance: 4000,
};

/** The point of the distant screen in the direction with sin θ = u. */
function screenPoint(setup: TwoSlit, u: number): Point {
  return [setup.screenDistance * Math.sqrt(1 - u * u), setup.screenDistance * u];
}

/**
 * The phase each path picks up from the vector potential, (e/ħ) ∫ A · dl,
 * along source → slit → screen, for `flux` flux quanta in the solenoid. The
 * two numbers depend on the gauge; their difference does not.
 */
export function potentialPhases(
  setup: TwoSlit,
  gauge: SolenoidGauge,
  flux: number,
  u: number,
): { upper: number; lower: number } {
  const source: Point = [setup.sourceX, 0];
  const solenoid: Point = [setup.solenoidX, 0];
  const end = screenPoint(setup, u);
  const along = (slitY: number) => {
    const slit: Point = [0, slitY];
    return (
      TWO_PI *
      flux *
      (potentialIntegral(gauge, source, slit, solenoid) + potentialIntegral(gauge, slit, end, solenoid))
    );
  };
  return { upper: along(setup.separation / 2), lower: along(-setup.separation / 2) };
}

/** The single-slit diffraction envelope, 1 on the axis. */
export function slitEnvelope(setup: TwoSlit, u: number): number {
  const beta = (Math.PI * setup.slitWidth * u) / setup.wavelength;
  if (Math.abs(beta) < 1e-9) return 1;
  return (Math.sin(beta) / beta) ** 2;
}

/**
 * The intensity on a distant screen at sin θ = u, as the squared sum of the
 * two path amplitudes. Each amplitude carries its geometric phase (the path
 * from the upper slit is shorter by half of separation × u, the lower one
 * longer by the same) plus the phase from the vector potential in the chosen
 * gauge. Normalised to 1 at the centre with no flux.
 */
export function twoSlitIntensity(setup: TwoSlit, gauge: SolenoidGauge, flux: number, u: number): number {
  const geometric = (Math.PI * setup.separation * u) / setup.wavelength;
  const a = potentialPhases(setup, gauge, flux, u);
  const upper = -geometric + a.upper;
  const lower = geometric + a.lower;
  const re = Math.cos(upper) + Math.cos(lower);
  const im = Math.sin(upper) + Math.sin(lower);
  return (slitEnvelope(setup, u) * (re * re + im * im)) / 4;
}

// ---------------------------------------------------------------------------
// 2b. A ring threaded by flux
// ---------------------------------------------------------------------------

/** Where the phase 2π·flux is put: spread evenly over the links, or all on one. */
export type RingGauge = 'uniform' | 'one-link';

/** The phase on each of the n links of the ring; they sum to 2π·flux. */
export function ringLinkPhases(n: number, flux: number, gauge: RingGauge): number[] {
  const total = TWO_PI * flux;
  return Array.from({ length: n }, (_, j) => (gauge === 'uniform' ? total / n : j === n - 1 ? total : 0));
}

/**
 * Eigenvalues (ascending) of the hopping Hamiltonian on a ring of n sites,
 * H = −Σ (e^(iθ_j) |j+1⟩⟨j| + h.c.), found numerically. Energies are in
 * units of the hopping amplitude.
 */
export function ringSpectrum(n: number, flux: number, gauge: RingGauge): number[] {
  const theta = ringLinkPhases(n, flux, gauge);
  const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    a[k][j] -= Math.cos(theta[j]);
    a[j][k] -= Math.cos(theta[j]);
    b[k][j] -= Math.sin(theta[j]);
    b[j][k] += Math.sin(theta[j]);
  }
  return hermitianEigenvalues(a, b);
}

/** The same spectrum from the formula −2 cos(2π(m + flux)/n), ascending. */
export function ringSpectrumExact(n: number, flux: number): number[] {
  return Array.from({ length: n }, (_, m) => -2 * Math.cos((TWO_PI * (m + flux)) / n)).sort((x, y) => x - y);
}

/** One level followed continuously in the flux: −2 cos(2π(m + flux)/n). */
export function ringLevel(n: number, m: number, flux: number): number {
  return -2 * Math.cos((TWO_PI * (m + flux)) / n);
}

/** The lowest level, exactly. */
export function ringGroundEnergy(n: number, flux: number): number {
  return -2 * Math.cos((TWO_PI * (flux - Math.round(flux))) / n);
}

/**
 * The persistent current of one electron in the lowest level,
 * I = −dE₀/dΦ, exactly: units of hopping amplitude per flux quantum. It
 * jumps where two levels cross, at half-integer flux.
 */
export function ringCurrent(n: number, flux: number): number {
  return (-2 * TWO_PI * Math.sin((TWO_PI * (flux - Math.round(flux))) / n)) / n;
}

/** The same current as a central difference of the numerically diagonalised ground energy. */
export function ringCurrentNumeric(n: number, flux: number, gauge: RingGauge, h = 1e-4): number {
  return -(ringSpectrum(n, flux + h, gauge)[0] - ringSpectrum(n, flux - h, gauge)[0]) / (2 * h);
}

// ---------------------------------------------------------------------------
// 3. The electron's anomalous magnetic moment
// ---------------------------------------------------------------------------

/** A number taken from the literature, with where it was checked. */
export interface Sourced {
  value: number;
  /** One standard deviation; 0 where the value is exact or known far beyond need. */
  uncertainty: number;
  /** Who, where and when. */
  citation: string;
  url: string;
}

/** A coefficient C_n of (α/π)^n in a = (g − 2)/2, from diagrams with electrons and photons only. */
export interface SeriesCoefficient extends Sourced {
  order: number;
  /** Feynman vertex diagrams at this order. */
  diagrams: number;
}

/** The first four coefficients, known exactly or to more digits than a double holds. */
export const G2_COEFFICIENTS: SeriesCoefficient[] = [
  {
    order: 1,
    value: 0.5,
    uncertainty: 0,
    diagrams: 1,
    citation: 'J. Schwinger, Phys. Rev. 73, 416 (1948)',
    url: 'https://doi.org/10.1103/PhysRev.73.416',
  },
  {
    order: 2,
    value: -0.328478965579193,
    uncertainty: 0,
    diagrams: 7,
    citation:
      'A. Petermann, Helv. Phys. Acta 30, 407 (1957); C. Sommerfield, Phys. Rev. 107, 328 (1957); value as quoted in Aoyama, Kinoshita and Nio, Phys. Rev. D 97, 036001 (2018)',
    url: 'https://arxiv.org/abs/1712.06060',
  },
  {
    order: 3,
    value: 1.181241456587,
    uncertainty: 0,
    diagrams: 72,
    citation: 'S. Laporta and E. Remiddi, Phys. Lett. B 379, 283 (1996)',
    url: 'https://arxiv.org/abs/hep-ph/9602417',
  },
  {
    order: 4,
    value: -1.912245764926445,
    uncertainty: 0,
    diagrams: 891,
    citation: 'S. Laporta, Phys. Lett. B 772, 232 (2017), to 1100 digits',
    url: 'https://arxiv.org/abs/1704.06996',
  },
];

export type TenthOrderKey = 'volkov-2024' | 'ahkn-2025' | 'akn-2019';

/**
 * The tenth-order coefficient (12 672 diagrams, integrated numerically) has
 * been computed by two groups. Their results for the 6 354 diagrams without
 * fermion loops differed by about five standard deviations until the Aoyama
 * group re-ran 98 of its integrals in 2024–25.
 */
export const G2_TENTH_ORDER: Record<TenthOrderKey, Sourced & { name: string; superseded: boolean }> = {
  'volkov-2024': {
    name: 'Volkov 2024',
    value: 5.891,
    uncertainty: 0.061,
    superseded: false,
    citation: 'S. Volkov, arXiv:2404.00649 (2024): the complete coefficient',
    url: 'https://arxiv.org/abs/2404.00649',
  },
  'ahkn-2025': {
    name: 'Aoyama et al. 2025',
    // 6.800(128) for the diagrams without fermion loops (arXiv:2412.06473)
    // plus −0.93042(361) for the rest (arXiv:1712.06060); the sum is ours.
    value: 6.8 - 0.93042,
    uncertainty: 0.128,
    superseded: false,
    citation:
      'T. Aoyama, M. Hayakawa, A. Hirayama and M. Nio, arXiv:2412.06473 (2025): revised no-fermion-loop part 6.800(128), added here to the fermion-loop part −0.93042(361) of Aoyama, Kinoshita and Nio (2018)',
    url: 'https://arxiv.org/abs/2412.06473',
  },
  'akn-2019': {
    name: 'Aoyama et al. 2019',
    value: 6.737,
    uncertainty: 0.159,
    superseded: true,
    citation: 'T. Aoyama, T. Kinoshita and M. Nio, Atoms 7, 28 (2019); revised by the same group in 2025',
    url: 'https://doi.org/10.3390/atoms7010028',
  },
};

/** Diagrams at tenth order. */
export const G2_TENTH_ORDER_DIAGRAMS = 12672;

/**
 * Everything that is not a loop of electrons and photons alone, as
 * contributions to a. All three as given in Aoyama, Kinoshita and Nio,
 * Phys. Rev. D 97, 036001 (2018).
 */
export const G2_OTHER_TERMS: (Sourced & { name: string })[] = [
  {
    name: 'muon and tau loops',
    value: 2.7475719e-12,
    uncertainty: 0.0000013e-12,
    citation: 'mass-dependent QED terms, Aoyama, Kinoshita and Nio (2018)',
    url: 'https://arxiv.org/abs/1712.06060',
  },
  {
    name: 'hadrons',
    value: 1.6927e-12,
    uncertainty: 0.012e-12,
    citation: 'hadronic vacuum polarisation and light-by-light, as compiled in Aoyama, Kinoshita and Nio (2018)',
    url: 'https://arxiv.org/abs/1712.06060',
  },
  {
    name: 'weak interaction',
    value: 0.03053e-12,
    uncertainty: 0.00023e-12,
    citation: 'electroweak contribution, as compiled in Aoyama, Kinoshita and Nio (2018)',
    url: 'https://arxiv.org/abs/1712.06060',
  },
];

/** The measured anomaly a = (g − 2)/2 of the electron. */
export const G2_MEASURED: Sourced = {
  value: 0.00115965218059,
  uncertainty: 0.00000000000013,
  citation: 'X. Fan, T. G. Myers, B. A. D. Sukra and G. Gabrielse, Phys. Rev. Lett. 130, 071801 (2023)',
  url: 'https://arxiv.org/abs/2209.13084',
};

export type AlphaKey = 'rubidium' | 'caesium';

/** 1/α from the recoil of an atom that absorbs a photon, independent of g. */
export const ALPHA_INVERSE: Record<AlphaKey, Sourced & { name: string }> = {
  rubidium: {
    name: 'Rubidium, Paris 2020',
    value: 137.035999206,
    uncertainty: 0.000000011,
    citation: 'L. Morel, Z. Yao, P. Cladé and S. Guellati-Khélifa, Nature 588, 61 (2020)',
    url: 'https://doi.org/10.1038/s41586-020-2964-7',
  },
  caesium: {
    name: 'Caesium, Berkeley 2018',
    value: 137.035999046,
    uncertainty: 0.000000027,
    citation: 'R. H. Parker, C. Yu, W. Zhong, B. Estey and H. Müller, Science 360, 191 (2018)',
    url: 'https://arxiv.org/abs/1812.04130',
  },
};

export function g2OtherTermsTotal(): number {
  return G2_OTHER_TERMS.reduce((s, t) => s + t.value, 0);
}

/** The order at which the non-electron terms first arise, and from which they are added. */
export const G2_OTHER_TERMS_FROM_ORDER = 2;

/** The five terms C_n (α/π)^n, n = 1 … 5. */
export function g2Terms(alphaInverse: number, tenthOrder: number): number[] {
  const x = 1 / (alphaInverse * Math.PI);
  return [...G2_COEFFICIENTS.map((c) => c.value), tenthOrder].map((c, i) => c * x ** (i + 1));
}

/**
 * The predicted anomaly: the series summed through `order` (0 is Dirac's
 * g = 2), plus the muon, tau, hadronic and weak terms if asked for and the
 * order has reached two loops, where they first arise.
 */
export function g2Prediction(alphaInverse: number, tenthOrder: number, order = 5, withOtherTerms = true): number {
  const terms = g2Terms(alphaInverse, tenthOrder);
  let total = 0;
  for (let n = 0; n < Math.min(order, terms.length); n++) total += terms[n];
  if (withOtherTerms && order >= G2_OTHER_TERMS_FROM_ORDER) total += g2OtherTermsTotal();
  return total;
}

/**
 * The uncertainty of the full prediction, split by where it comes from: the
 * input α, the numerically integrated tenth-order coefficient, and the
 * hadronic terms.
 */
export function g2PredictionUncertainty(
  alpha: Pick<Sourced, 'value' | 'uncertainty'>,
  tenthOrder: Pick<Sourced, 'value' | 'uncertainty'>,
): { alpha: number; tenthOrder: number; hadronic: number; total: number } {
  const fromAlpha = Math.abs(
    g2Prediction(alpha.value - alpha.uncertainty, tenthOrder.value) -
      g2Prediction(alpha.value + alpha.uncertainty, tenthOrder.value),
  ) / 2;
  const fromTenth = tenthOrder.uncertainty / (alpha.value * Math.PI) ** 5;
  const hadronic = Math.hypot(...G2_OTHER_TERMS.map((t) => t.uncertainty));
  return { alpha: fromAlpha, tenthOrder: fromTenth, hadronic, total: Math.hypot(fromAlpha, fromTenth, hadronic) };
}

/** Run the theory backwards: the 1/α for which the full prediction equals a given anomaly. */
export function alphaInverseFromAnomaly(anomaly: number, tenthOrder: number): number {
  let lo = 130;
  let hi = 145;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    // The prediction falls as 1/α rises.
    if (g2Prediction(mid, tenthOrder) > anomaly) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The uncertainty of that 1/α from the measurement, the tenth-order coefficient and the hadronic terms. */
export function alphaInverseFromAnomalyUncertainty(
  measured: Pick<Sourced, 'value' | 'uncertainty'>,
  tenthOrder: Pick<Sourced, 'value' | 'uncertainty'>,
): number {
  const centre = alphaInverseFromAnomaly(measured.value, tenthOrder.value);
  const theory = Math.hypot(
    tenthOrder.uncertainty / (centre * Math.PI) ** 5,
    ...G2_OTHER_TERMS.map((t) => t.uncertainty),
  );
  const shifted = alphaInverseFromAnomaly(measured.value + Math.hypot(measured.uncertainty, theory), tenthOrder.value);
  return Math.abs(shifted - centre);
}

/**
 * How many digits after the decimal point two numbers share before the first
 * that differs, when both are written to `decimals` places.
 */
export function matchingDecimals(a: number, b: number, decimals = 14): number {
  const s = a.toFixed(decimals).split('.')[1];
  const t = b.toFixed(decimals).split('.')[1];
  if (Math.trunc(a) !== Math.trunc(b)) return 0;
  let k = 0;
  while (k < decimals && s[k] === t[k]) k++;
  return k;
}
