/**
 * Strategies that spread by doing well: in an endless well-mixed population (the replicator equation), on a
 * grid of neighbours, and in a small population where luck matters.
 */
import type { Rng } from '@/lib/codes/random';

export type Payoffs = readonly (readonly number[])[];

export const fitness = (a: Payoffs, x: readonly number[]): number[] => a.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));
export const average = (a: Payoffs, x: readonly number[]): number => fitness(a, x).reduce((s, f, i) => s + f * x[i], 0);

function change(a: Payoffs, x: readonly number[]): number[] {
  const f = fitness(a, x);
  const mean = f.reduce((s, v, i) => s + v * x[i], 0);
  return x.map((v, i) => v * (f[i] - mean));
}

/** One Runge–Kutta step of the replicator equation, kept on the simplex. A strategy that is absent stays absent. */
export function replicatorStep(a: Payoffs, x: readonly number[], dt: number): number[] {
  const at = (k: readonly number[], h: number) => x.map((v, i) => Math.max(0, v + h * k[i]));
  const k1 = change(a, x);
  const k2 = change(a, at(k1, dt / 2));
  const k3 = change(a, at(k2, dt / 2));
  const k4 = change(a, at(k3, dt));
  const next = x.map((v, i) => Math.max(0, v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])));
  const sum = next.reduce((s, v) => s + v, 0);
  return next.map((v) => v / sum);
}

/** Follow the flow for a while. The step shrinks as the payoffs grow, so large tables stay accurate. */
export function replicatorPath(a: Payoffs, x0: readonly number[], time: number, points = 300): number[][] {
  const flat = a.flat();
  const spread = Math.max(1e-9, Math.max(...flat) - Math.min(...flat));
  const each = Math.min(40, Math.max(1, Math.ceil((time / points) * spread * 8)));
  const dt = time / points / each;
  const path = [[...x0]];
  let x: number[] = [...x0];
  for (let i = 0; i < points; i++) {
    for (let k = 0; k < each; k++) x = replicatorStep(a, x, dt);
    path.push(x);
  }
  return path;
}

const TIE = 1e-9;

/** Maynard Smith and Price's test: a strategy that no small group of any single other strategy can invade. */
export function resistsInvasion(a: Payoffs, i: number): boolean {
  return a.every((_, j) => j === i || a[i][i] > a[j][i] + TIE || (Math.abs(a[i][i] - a[j][i]) <= TIE && a[i][j] > a[j][j] + TIE));
}

/** The balance point of a two-strategy game, as the share of the first strategy, and whether it holds. */
export function balance(a: Payoffs): { share: number; stable: boolean } | null {
  const first = a[0][1] - a[1][1];
  const second = a[1][0] - a[0][0];
  if (first * second <= 0) return null;
  return { share: first / (first + second), stable: first > 0 };
}

/** The mix of three strategies at which all do equally well, if there is one with every strategy present. */
export function interior(a: Payoffs): number[] | null {
  const [p, r, s] = a;
  const c1 = [0, 1, 2].map((j) => p[j] - r[j]);
  const c2 = [0, 1, 2].map((j) => r[j] - s[j]);
  const x = [c1[1] * c2[2] - c1[2] * c2[1], c1[2] * c2[0] - c1[0] * c2[2], c1[0] * c2[1] - c1[1] * c2[0]];
  const sum = x[0] + x[1] + x[2];
  if (Math.abs(sum) < 1e-12) return null;
  const y = x.map((v) => v / sum);
  return y.every((v) => v > 1e-9) ? y : null;
}

export interface Grid { size: number; cells: Uint8Array }

export const COOPERATE = 1;

export function randomGrid(size: number, cooperators: number, rng: Rng): Grid {
  return { size, cells: Uint8Array.from({ length: size * size }, () => (rng() < cooperators ? 1 : 0)) };
}

/** Everybody cooperates except one in the middle. */
export function oneDefector(size: number): Grid {
  const cells = new Uint8Array(size * size).fill(1);
  cells[Math.floor(size / 2) * size + Math.floor(size / 2)] = 0;
  return { size, cells };
}

/** Nowak and May's game, 1992: a cooperator earns 1 from each cooperating neighbour and a defector earns b. Everyone also plays themselves; edges wrap. */
function score({ size, cells }: Grid, r: number, c: number, b: number): number {
  let n = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += cells[((r + i + size) % size) * size + ((c + j + size) % size)];
  return cells[r * size + c] ? n : b * n;
}

function imitate(grid: Grid, r: number, c: number, points: (r: number, c: number) => number): number {
  const { size, cells } = grid;
  let best = -1;
  let kind = 0;
  // A tie between a cooperator and a defector keeps the cell as it was.
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const y = (r + i + size) % size;
    const x = (c + j + size) % size;
    const p = points(y, x);
    const k = cells[y * size + x];
    if (p > best + 1e-12) { best = p; kind = k; } else if (p > best - 1e-12 && k !== kind) kind = cells[r * size + c];
  }
  return kind;
}

/** Everybody copies their best neighbour at the same moment. */
export function stepTogether(grid: Grid, b: number): Grid {
  const { size } = grid;
  const points = new Float64Array(size * size);
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) points[r * size + c] = score(grid, r, c, b);
  const cells = new Uint8Array(size * size);
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells[r * size + c] = imitate(grid, r, c, (y, x) => points[y * size + x]);
  return { size, cells };
}

/** One cell at a time, chosen at random, as many times as there are cells. */
export function stepInTurn(grid: Grid, b: number, rng: Rng): Grid {
  const next = { size: grid.size, cells: grid.cells.slice() };
  const { size } = grid;
  for (let k = 0; k < size * size; k++) {
    const r = Math.floor(rng() * size);
    const c = Math.floor(rng() * size);
    next.cells[r * size + c] = imitate(next, r, c, (y, x) => score(next, y, x, b));
  }
  return next;
}

export const cooperators = ({ cells }: Grid): number => cells.reduce((s, v) => s + v, 0) / cells.length;

/** Payoffs of the two kinds when `i` of the `n` individuals are the first kind; nobody meets themselves. */
function pair(a: Payoffs, i: number, n: number): [number, number] {
  return [(a[0][0] * (i - 1) + a[0][1] * (n - i)) / (n - 1), (a[1][0] * i + a[1][1] * (n - i - 1)) / (n - 1)];
}

/** How much likelier the first kind is to lose one than to gain one, when fitness is e^(strength × payoff). */
const odds = (a: Payoffs, i: number, n: number, strength: number) => {
  const [f, g] = pair(a, i, n);
  return Math.exp(strength * (g - f));
};

/** The Moran process: exact chance that a single newcomer of the first kind takes over a population of n. */
export function takeover(a: Payoffs, n: number, strength: number): number {
  let sum = 1;
  let product = 1;
  for (let i = 1; i < n; i++) {
    product *= odds(a, i, n, strength);
    sum += product;
    if (!Number.isFinite(sum)) return 0;
  }
  return 1 / sum;
}

/** One such story: numbers of the first kind over time, until one side is gone or the cap is reached. Rounds in which nothing changes are skipped. */
export function moranRun(a: Payoffs, n: number, strength: number, rng: Rng, start = 1, cap = 200_000): { path: number[]; won: boolean | null } {
  const path = [start];
  let i = start;
  while (i > 0 && i < n && path.length < cap) {
    const down = odds(a, i, n, strength);
    i += rng() * (1 + down) < 1 ? 1 : -1;
    path.push(i);
  }
  return { path, won: i === n ? true : i === 0 ? false : null };
}
