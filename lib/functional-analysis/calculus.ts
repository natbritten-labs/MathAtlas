/** The spectral theorem at work, distributions, and the operators of quantum mechanics. */
import { fromSines, sineParts } from './operators';
import { GRID, inner, N, sample, type Curve } from './curves';

/** h(A)f for A = −d²⁄dx² with fixed ends, whose k-th eigenvalue is (kπ)²: multiply the k-th part by h. */
export function throughRule(f: Curve, h: (k: number) => number): { out: Curve; before: number[]; after: number[] } {
  const before = sineParts(f, N);
  // On the grid the last wave is counted double by the common factor √2.
  before[N - 1] /= 2;
  const after = before.map((c, k) => c * h(k + 1));
  return { out: fromSines(after), before, after };
}

/** Three observables, each with the part E(λ)f of a function that lies at or below λ. */
export const OBSERVABLES = {
  string: { name: 'A string: −d²⁄dx²', range: [0, 26] as const, unit: '√λ ⁄ π' },
  place: { name: 'Position: times x', range: [0, 1] as const, unit: 'λ' },
  terrace: { name: 'Times a terrace', range: [0, 1] as const, unit: 'λ' },
} as const;
export type ObservableId = keyof typeof OBSERVABLES;
/** Slopes with a level stretch in the middle, so its spectrum has both kinds. */
export const terrace = (x: number) => (x < 0.35 ? (x * 0.5) / 0.35 : x < 0.65 ? 0.5 : 0.5 + ((x - 0.65) * 0.5) / 0.35);
export function upTo(id: ObservableId, f: Curve, level: number): Curve {
  if (id === 'string') return throughRule(f, (k) => (k <= level + 1e-9 ? 1 : 0)).out;
  const m = id === 'place' ? (x: number) => x : terrace;
  return f.map((v, i) => (m(GRID[i]) <= level + 1e-9 ? v : 0));
}
export const portion = (id: ObservableId, f: Curve, level: number) => {
  const g = upTo(id, f, level);
  return inner(g, g);
};

/** A smooth bump that is exactly 0 outside its width: a test function. Height 1 at its middle. */
export const bump = (x: number, c: number, w: number) => {
  const t = (x - c) / w;
  return Math.abs(t) < 1 ? Math.exp(1 - 1 / (1 - t * t)) : 0;
};
export const bumpSlope = (x: number, c: number, w: number) => {
  const t = (x - c) / w;
  return Math.abs(t) < 1 ? (bump(x, c, w) * (-2 * t)) / (1 - t * t) ** 2 / w : 0;
};
/** Families that close in on Dirac's delta: each has area 1 and lives ever nearer to 0. */
export const DELTAS = {
  box: { name: 'Box', at: (x: number, w: number) => (Math.abs(x) < w / 2 ? 1 / w : 0) },
  bell: { name: 'Bell', at: (x: number, w: number) => Math.exp(-((x / (0.4 * w)) ** 2) / 2) / (0.4 * w * Math.sqrt(2 * Math.PI)) },
  wiggle: { name: 'Wiggle', at: (x: number, w: number) => { const k = Math.PI / (0.5 * w); return Math.abs(x) < 1e-12 ? k / Math.PI : Math.sin(k * x) / (Math.PI * x); } },
  pair: { name: 'Up and down', at: (x: number, w: number) => (Math.abs(x) < w ? -Math.sign(x) / (w * w) : 0) },
} as const;
export type DeltaId = keyof typeof DELTAS;
/** ∫ δ_w(x − c) φ(x) dx over the grid's interval, with φ joined up between samples and 0 outside. */
export function askDelta(id: DeltaId, c: number, w: number, phi: Curve): number {
  const at = (x: number) => {
    if (x <= 0 || x >= 1) return 0;
    const t = Math.max(0, Math.min(N - 1, x * N - 0.5));
    const i = Math.min(N - 2, Math.floor(t));
    return phi[i] + (phi[i + 1] - phi[i]) * (t - i);
  };
  const reach = id === 'wiggle' ? 1 : id === 'bell' ? 3 * w : w;
  const n = 6000;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = -reach + (2 * reach * (i + 0.5)) / n;
    s += DELTAS[id].at(x, w) * at(c + x);
  }
  return (s * 2 * reach) / n;
}
/** Slope and jumps of a drawn curve: a step between neighbours bigger than `most` counts as a jump. */
export function slopeAndJumps(f: Curve, most: number): { slope: Curve; jumps: { at: number; size: number }[] } {
  const slope = new Float64Array(f.length - 1);
  const jumps: { at: number; size: number }[] = [];
  for (let i = 1; i < f.length; i++) {
    const d = f[i] - f[i - 1];
    if (Math.abs(d) > most) jumps.push({ at: i / f.length, size: d });
    else slope[i - 1] = d * f.length;
  }
  return { slope, jumps };
}
/** −∫ f φ′, the only definition of ∫ f′ φ that never needs f to have a slope. */
export function askSlope(f: Curve, c: number, w: number): number {
  let s = 0;
  // f is level on each cell, so the integral of φ′ over a cell is a difference of φ.
  for (let i = 0; i < f.length; i++) s -= f[i] * (bump((i + 1) / f.length, c, w) - bump(i / f.length, c, w));
  return s;
}
/** The same from the pieces: slopes and jumps against φ. */
export const askPieces = (f: Curve, most: number, c: number, w: number) => {
  const { slope, jumps } = slopeAndJumps(f, most);
  let s = 0;
  slope.forEach((v, i) => (s += (v * bump((i + 1) / f.length, c, w)) / f.length));
  return { smooth: s, jumps: jumps.reduce((t, j) => t + j.size * bump(j.at, c, w), 0) };
};

/** A tent of height 1 held up on a ball of radius r in the middle of the unit ball: height at distance x, and ½∫|∇u|². */
export function tent(d: 1 | 2 | 3, r: number): { height: (x: number) => number; energy: number } {
  if (d === 1) return { height: (x) => (x <= r ? 1 : (1 - x) / (1 - r)), energy: 1 / (1 - r) };
  if (d === 2) return { height: (x) => (x <= r ? 1 : Math.log(1 / x) / Math.log(1 / r)), energy: Math.PI / Math.log(1 / r) };
  return { height: (x) => (x <= r ? 1 : (1 / x - 1) / (1 / r - 1)), energy: (2 * Math.PI) / (1 / r - 1) };
}

/** Momentum on [0, 1] with ψ(1) = e^{iθ}ψ(0): parts along the waves e^{i(2πn+θ)x}, n from −reach to reach. */
export function momentumParts(re: Curve, im: Curve, theta: number, reach: number): { p: number; weight: number }[] {
  return Array.from({ length: 2 * reach + 1 }, (_, k) => {
    const p = 2 * Math.PI * (k - reach) + theta;
    let [a, b] = [0, 0];
    for (let i = 0; i < N; i++) {
      const [c, s] = [Math.cos(p * GRID[i]), Math.sin(p * GRID[i])];
      a += (re[i] * c + im[i] * s) / N;
      b += (im[i] * c - re[i] * s) / N;
    }
    return { p, weight: a * a + b * b };
  });
}
/** A packet on [0, 1] of length 1. */
export function packetIn(c: number, width: number, p: number): { re: Curve; im: Curve } {
  const g = sample((x) => Math.exp(-((x - c) ** 2) / (4 * width * width)));
  const l = Math.sqrt(inner(g, g));
  return { re: g.map((v, i) => (v / l) * Math.cos(p * GRID[i])), im: g.map((v, i) => (v / l) * Math.sin(p * GRID[i])) };
}
/** The packet after sliding by t. What leaves at 1 comes back at 0 turned by −θ, or is lost if θ is null. */
export function slide(psi: { re: Curve; im: Curve }, t: number, theta: number | null): { re: Curve; im: Curve } {
  const [re, im] = [new Float64Array(N), new Float64Array(N)];
  const shift = Math.round(t * N);
  for (let i = 0; i < N; i++) {
    const from = i - shift;
    const laps = Math.floor(from / N);
    if (theta === null && laps < 0) continue;
    const j = from - laps * N;
    const turn = (theta ?? 0) * laps;
    re[i] = psi.re[j] * Math.cos(turn) - psi.im[j] * Math.sin(turn);
    im[i] = psi.re[j] * Math.sin(turn) + psi.im[j] * Math.cos(turn);
  }
  return { re, im };
}

/** "Multiply by x" and "take the slope" for an oscillator cut down to n levels: X = (a + a*)⁄√2 and D = (a − a*)⁄√2. */
export function oscillatorPair(n: number): { X: number[][]; D: number[][] } {
  const down = (i: number, j: number) => (j === i + 1 ? Math.sqrt(j) : 0);
  const make = (sign: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (down(i, j) + sign * down(j, i)) / Math.SQRT2));
  return { X: make(1), D: make(-1) };
}
/** AB − BA. */
export const commutator = (A: number[][], B: number[][]): number[][] =>
  A.map((_, i) => A.map((_, j) => A.reduce((s, _row, k) => s + A[i][k] * B[k][j] - B[i][k] * A[k][j], 0)));
