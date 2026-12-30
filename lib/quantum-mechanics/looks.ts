/**
 * Looking for the electron: places drawn at random with the chances |ψ|² gives them, for one hydrogen
 * state or for two at once, and the pieces of a state that a shader needs to work ψ out for itself.
 */
import { drawRadius, radial, type Orbital } from './hydrogen';

/** Coefficients of p in Y = sin^|m|θ · p(cos θ) · e^(imφ), lowest power first */
export function harmonicPolynomial(l: number, m: number): number[] {
  const am = Math.abs(m);
  let pmm = Math.sqrt(1 / (4 * Math.PI));
  for (let k = 1; k <= am; k++) pmm *= Math.sqrt((2 * k + 1) / (2 * k));
  let prev = [0];
  let cur = [pmm];
  for (let k = am + 1; k <= l; k++) {
    const a = Math.sqrt((4 * k * k - 1) / (k * k - am * am));
    const b = k === am + 1 ? 0 : Math.sqrt(((k - 1) ** 2 - am * am) / (4 * (k - 1) ** 2 - 1));
    const next = [0, ...cur].map((c, i) => a * (c - b * (prev[i] ?? 0)));
    [prev, cur] = [cur, next];
  }
  return cur;
}

const TABLE = 1024;
export interface State {
  orbital: Orbital;
  /** Where the table of R ends, in Bohr radii */
  reach: number;
  /** R(r) at TABLE evenly spaced radii from 0 to `reach` */
  table: Float32Array;
  polynomial: number[];
  /** Chance of the electron being within each of those radii */
  within: Float64Array;
  /** The largest value of |Y|² */
  peak: number;
}

const states = new Map<string, State>();
export function stateOf(orbital: Orbital): State {
  const key = [orbital.n, orbital.l, orbital.m, orbital.real].join();
  const known = states.get(key);
  if (known) return known;
  const reach = drawRadius(orbital.n) * 1.05;
  const table = new Float32Array(TABLE);
  const within = new Float64Array(TABLE);
  for (let i = 0; i < TABLE; i++) {
    const r = (i / (TABLE - 1)) * reach;
    table[i] = radial(orbital.n, orbital.l, r);
    within[i] = (within[i - 1] ?? 0) + (table[i] * r) ** 2;
  }
  for (let i = 0; i < TABLE; i++) within[i] /= within[TABLE - 1];
  const polynomial = harmonicPolynomial(orbital.l, orbital.m);
  let peak = 0;
  for (let i = 0; i <= 400; i++) {
    const c = i / 400;
    const y = polynomial.reduceRight((s, k) => s * c + k, 0);
    peak = Math.max(peak, y * y * (1 - c * c) ** Math.abs(orbital.m) * (orbital.real && orbital.m ? 2 : 1));
  }
  const state = { orbital, reach, table, polynomial, within, peak: peak * 1.0001 };
  states.set(key, state);
  return state;
}

/** ψ at a place in Bohr radii, as [re, im], without the sign some books give odd m */
export function waveAt({ orbital, reach, table, polynomial }: State, x: number, y: number, z: number): [number, number] {
  const r = Math.max(Math.hypot(x, y, z), 1e-9);
  const t = (r / reach) * (TABLE - 1);
  const i = Math.floor(t);
  if (i >= TABLE - 1) return [0, 0];
  let re = (table[i] + (t - i) * (table[i + 1] - table[i])) * polynomial.reduceRight((s, k) => (s * z) / r + k, 0);
  let im = 0;
  for (let k = 0; k < Math.abs(orbital.m); k++) [re, im] = [(re * x - im * y) / r, (re * y + im * x) / r];
  if (orbital.m < 0) im = -im;
  return orbital.real && orbital.m ? [Math.SQRT2 * re, 0] : [re, im];
}

function lookAt(state: State, random: () => number): [number, number, number] {
  const u = random();
  let lo = 0;
  let hi = TABLE - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (state.within[mid] < u) lo = mid; else hi = mid; }
  const r = ((lo + random()) / (TABLE - 1)) * state.reach;
  for (;;) {
    const c = 2 * random() - 1;
    const phi = 2 * Math.PI * random();
    const s = Math.sqrt(1 - c * c);
    const { m, real } = state.orbital;
    const y = state.polynomial.reduceRight((sum, k) => sum * c + k, 0);
    const chance = y * y * s ** (2 * Math.abs(m)) * (real && m ? 2 * Math.cos(m * phi) ** 2 : 1);
    if (random() * state.peak < chance) return [r * s * Math.cos(phi), r * s * Math.sin(phi), r * c];
  }
}

/**
 * Look once for an electron whose wave is √(1 − share)·a + √share·e^(i·angle)·b. A place is drawn from
 * one state or the other, and kept with a chance that makes up for how the two waves add or cancel there.
 */
export function look(a: State, b: State, share: number, angle: number, random: () => number = Math.random): [number, number, number] {
  if (share <= 0) return lookAt(a, random);
  if (share >= 1) return lookAt(b, random);
  const [ka, kb] = [Math.sqrt(1 - share), Math.sqrt(share)];
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (;;) {
    const at = lookAt(random() < share ? b : a, random);
    const [ar, ai] = waveAt(a, ...at).map((v) => v * ka);
    const [br, bi] = waveAt(b, ...at).map((v) => v * kb);
    const both = (ar + br * c - bi * s) ** 2 + (ai + br * s + bi * c) ** 2;
    if (random() * 2 * (ar * ar + ai * ai + br * br + bi * bi) <= both) return at;
  }
}
