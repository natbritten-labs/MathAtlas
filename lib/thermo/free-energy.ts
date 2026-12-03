/**
 * Free energy, from the particles up: chains, folding, crowding, reactions,
 * binding, osmosis, and molecules pulled faster than they can follow.
 *
 * Units are stated section by section. Each simulation is a Markov chain or a
 * trajectory whose long-run or exact answer is given beside it.
 */

import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { K_B, R_GAS } from './constants';
import { logBinomial, logFactorial, logOmega } from './counting';
import { createGas, resetCounters, stepGas, type Gas } from './gas';

/** ln Σ exp(aᵢ), without overflow. */
export function logSum(a: ArrayLike<number>): number {
  let top = -Infinity;
  for (let i = 0; i < a.length; i++) if (a[i] > top) top = a[i];
  if (!Number.isFinite(top)) return top;
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.exp(a[i] - top);
  return top + Math.log(s);
}

/** exp(aᵢ) / Σ exp(aⱼ). */
export function shares(a: ArrayLike<number>): number[] {
  const total = logSum(a);
  return Array.from(a, (v) => Math.exp(v - total));
}

/** Mean and variance of 0, 1, 2, … with the given probabilities. */
export function spreadOf(p: ArrayLike<number>): { mean: number; variance: number } {
  let mean = 0;
  let square = 0;
  for (let i = 0; i < p.length; i++) {
    mean += i * p[i];
    square += i * i * p[i];
  }
  return { mean, variance: square - mean * mean };
}

// ---------------------------------------------------------------------------
// A chain of freely jointed links. Lengths in links, energies in any unit: only
// u = (force × link)/kT matters.

/** ⟨cos θ⟩ of one link in the plane under a pull: I₁(u)/I₀(u). */
export function planarExtension(u: number): number {
  // The integrals ∫cos θ e^{u cos θ} and ∫e^{u cos θ}, by the midpoint rule, which converges exponentially here.
  const n = 64 + Math.ceil(16 * Math.sqrt(Math.abs(u)));
  let top = 0;
  let bottom = 0;
  for (let i = 0; i < n; i++) {
    const c = Math.cos(((i + 0.5) * Math.PI) / n);
    const w = Math.exp(u * c - Math.abs(u));
    top += c * w;
    bottom += w;
  }
  return top / bottom;
}

/** ⟨cos θ⟩ of one link in space under a pull: Langevin's coth u − 1/u. */
export function langevinExtension(u: number): number {
  if (Math.abs(u) < 1e-3) return u / 3 - (u * u * u) / 45;
  return 1 / Math.tanh(u) - 1 / u;
}

/** The pull u that gives a planar link the average extension m. */
export function planarPull(m: number): number {
  if (m <= 0) return 0;
  let lo = 0;
  let hi = 1;
  while (planarExtension(hi) < m) hi *= 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (planarExtension(mid) < m) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Entropy of a long planar chain per link, in k, when drawn out to a share m of its length; zero when limp. */
export function planarEntropy(m: number): number {
  if (m <= 0) return 0;
  const u = planarPull(m);
  const n = 400;
  let s = 0;
  for (let i = 0; i < n; i++) s += Math.exp(u * Math.cos(((i + 0.5) * Math.PI) / n) - u) / n;
  return Math.log(s) + u - u * m;
}

/**
 * Average force (in kT per link length) on the held end of a planar chain of n
 * links at height m·n: the large-chain answer with its first correction in 1/n.
 */
export function heldPull(m: number, n: number): number {
  if (m <= 0) return 0;
  const u = planarPull(m);
  const slope = (v: number) => {
    const r = planarExtension(v);
    return v < 1e-4 ? 0.5 : 1 - r / v - r * r;
  };
  const g2 = slope(u);
  const h = 1e-3 * (1 + u);
  const g3 = (slope(u + h) - slope(Math.max(1e-4, u - h))) / (u + h - Math.max(1e-4, u - h));
  return u + (0.5 * g3) / (n * g2 * g2);
}

/** Average length of the chain, in links, when a soft hand holds its end: where the two forces are equal. */
export function heldLength(n: number, hand: Grip): number {
  let lo = 0;
  let hi = Math.min(hand.at, 0.999 * n);
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (heldPull(mid / n, n) < hand.stiffness * (hand.at - mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface Chain {
  /** Angle of each link from the direction of the pull. */
  angle: Float64Array;
  /** Where the far end is, in links: across, and along the pull. */
  x: number;
  y: number;
  rng: Rng;
}

export function createChain(n: number, seed: number): Chain {
  const rng = makeRng(seed);
  const angle = new Float64Array(n);
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    angle[i] = 2 * Math.PI * rng.uniform();
    x += Math.sin(angle[i]);
    y += Math.cos(angle[i]);
  }
  return { angle, x, y, rng };
}

/** Where a hand holds the chain's end along the pull, and the hand's stiffness in kT per link². */
export interface Grip {
  at: number;
  stiffness: number;
}

/** Metropolis: turn links one at a time, `tries` in all, under a load u (kT per link) and perhaps a hand. */
export function stepChain(c: Chain, u: number, tries: number, hand: Grip | null = null): void {
  const { angle, rng } = c;
  const n = angle.length;
  for (let k = 0; k < tries; k++) {
    const i = rng.int(n);
    const next = angle[i] + 2.4 * (rng.uniform() - 0.5);
    const dy = Math.cos(next) - Math.cos(angle[i]);
    let cost = -u * dy;
    if (hand) cost += 0.5 * hand.stiffness * ((c.y + dy - hand.at) ** 2 - (c.y - hand.at) ** 2);
    if (cost > 0 && rng.uniform() >= Math.exp(-cost)) continue;
    c.x += Math.sin(next) - Math.sin(angle[i]);
    c.y += dy;
    angle[i] = next;
  }
}

/** ln of the number of chains of n links on a square lattice whose ends are y apart along the pull: C(2n, n + y). */
export function lnLatticeChains(n: number, y: number): number {
  return Math.abs(y) > n ? -Infinity : logBinomial(2 * n, n + y);
}

/** Force (in kT per link) that the count alone makes between extensions y and y + 1. */
export const countForce = (n: number, y: number): number => lnLatticeChains(n, y) - lnLatticeChains(n, y + 1);

/** A chain on the lattice as its directions: 0 along the pull, 1 against it, 2 and 3 to either side. */
export type LatticeChain = Uint8Array;

/** Every lattice chain of n links (n ≤ 7) with extension y. */
export function listLatticeChains(n: number, y: number): LatticeChain[] {
  const out: LatticeChain[] = [];
  const all = 4 ** n;
  for (let code = 0; code < all; code++) {
    const chain = new Uint8Array(n);
    let c = code;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      chain[i] = c & 3;
      c >>= 2;
      if (chain[i] === 0) sum++;
      else if (chain[i] === 1) sum--;
    }
    if (sum === y) out.push(chain);
  }
  return out;
}

/** One of the lattice chains with extension y, each as likely as the next. */
export function randomLatticeChain(n: number, y: number, rng: Rng): LatticeChain {
  // A link is a pair of coins: two heads along, two tails against, else sideways. Deal n + y heads among 2n coins.
  const coins = new Uint8Array(2 * n).fill(0);
  coins.fill(1, 0, n + y);
  for (let i = 2 * n - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [coins[i], coins[j]] = [coins[j], coins[i]];
  }
  return Uint8Array.from({ length: n }, (_, i) => {
    const a = coins[2 * i];
    const b = coins[2 * i + 1];
    return a && b ? 0 : !a && !b ? 1 : a ? 2 : 3;
  });
}

// ---------------------------------------------------------------------------
// A hairpin that zips. Energies in J/mol, entropies in J/(mol K), kelvin.

export interface Zipper {
  /** Pairs in all. */
  n: number;
  /** Energy released by closing a pair. */
  energy: number;
  /** Entropy given up by closing a pair. */
  entropy: number;
  /** Entropy given up by closing the loop, paid once with the first pair. */
  loop: number;
}

export const zipperEnergy = (z: Zipper, k: number): number => -k * z.energy;
export const zipperEntropy = (z: Zipper, k: number): number => (k > 0 ? -k * z.entropy - z.loop : 0);
/** F = U − TS of a hairpin with k pairs closed, measured from the open one. */
export const zipperFree = (z: Zipper, k: number, T: number): number => zipperEnergy(z, k) - T * zipperEntropy(z, k);
/** Where the open and the fully closed hairpin have the same free energy: total energy over total entropy. */
export const meltingPoint = (z: Zipper): number => (z.n * z.energy) / (z.n * z.entropy + z.loop);

/** Boltzmann's share of time with 0, 1, …, n pairs closed. */
export function zipperShares(z: Zipper, T: number): number[] {
  return shares(Array.from({ length: z.n + 1 }, (_, k) => -zipperFree(z, k, T) / (R_GAS * T)));
}

/** Average fraction of the pairs that are closed. */
export const closedFraction = (z: Zipper, T: number): number => spreadOf(zipperShares(z, T)).mean / z.n;

/** Metropolis steps of one pair at a time; returns the new number closed. */
export function stepZipper(z: Zipper, T: number, k: number, steps: number, rng: Rng, tally?: Float64Array): number {
  for (let i = 0; i < steps; i++) {
    const next = rng.uniform() < 0.5 ? k - 1 : k + 1;
    if (next >= 0 && next <= z.n) {
      const cost = (zipperFree(z, next, T) - zipperFree(z, k, T)) / (R_GAS * T);
      if (cost <= 0 || rng.uniform() < Math.exp(-cost)) k = next;
    }
    if (tally) tally[k]++;
  }
  return k;
}

// ---------------------------------------------------------------------------
// Latches and a bath, every arrangement counted. A latch is shut, or open in
// any of `ways` ways at the cost of one quantum taken from an Einstein solid.

export interface Latches {
  latches: number;
  ways: number;
  /** Oscillators in the bath. */
  bath: number;
  /** Quanta in all. */
  quanta: number;
}

/** Entropies of the latches, of the bath and of both, with k latches open, relative to none. */
export function latchEntropies(l: Latches, k: number): { system: number; bath: number; total: number } {
  const system = logBinomial(l.latches, k) + k * Math.log(l.ways);
  const bath = k > l.quanta ? -Infinity : logOmega(l.bath, l.quanta - k) - logOmega(l.bath, l.quanta);
  return { system, bath, total: system + bath };
}

/** The bath's temperature in quanta, from the slope of its entropy. */
export const latchTemperature = (l: Latches): number => 1 / Math.log1p(l.bath / l.quanta);
/** F = U − TS of the latches with k open, in quanta. */
export const latchFree = (l: Latches, k: number): number => k - latchTemperature(l) * (logBinomial(l.latches, k) + k * Math.log(l.ways));
/** Exact chance of k open latches, all arrangements of latches and bath being equally likely. */
export const latchShares = (l: Latches): number[] => shares(Array.from({ length: l.latches + 1 }, (_, k) => latchEntropies(l, k).total));
/** The same from F: e^{−F/T}. */
export function latchBoltzmann(l: Latches): number[] {
  const T = latchTemperature(l);
  return shares(Array.from({ length: l.latches + 1 }, (_, k) => -latchFree(l, k) / T));
}

export interface LatchRun {
  state: Uint8Array;
  quanta: Int32Array;
  open: number;
  rng: Rng;
}

export function createLatchRun(l: Latches, seed: number): LatchRun {
  const rng = makeRng(seed);
  const quanta = new Int32Array(l.bath);
  for (let q = 0; q < l.quanta; q++) quanta[rng.int(l.bath)]++;
  return { state: new Uint8Array(l.latches), quanta, open: 0, rng };
}

/** Visit the arrangements at random, each as often as the next: quanta hop in the bath, or open and shut latches. */
export function stepLatches(l: Latches, r: LatchRun, tries: number, tally?: Float64Array): void {
  const { rng, quanta, state } = r;
  for (let t = 0; t < tries; t++) {
    const from = rng.int(l.bath);
    const to = rng.int(l.bath);
    if (quanta[from] > 0) {
      quanta[from]--;
      quanta[to]++;
    }
    const i = rng.int(l.latches);
    const next = rng.int(l.ways + 1);
    const o = rng.int(l.bath);
    if (state[i] === 0 && next > 0) {
      if (quanta[o] > 0) {
        quanta[o]--;
        state[i] = next;
        r.open++;
      }
    } else if (state[i] > 0 && next === 0) {
      quanta[o]++;
      state[i] = 0;
      r.open--;
    } else {
      state[i] = next;
    }
    if (tally) tally[r.open]++;
  }
}

// ---------------------------------------------------------------------------
// Big discs in a crowd of small ones, in a unit square whose edges join.

/** Area shared by two discs of radius r whose centres are d apart. */
export function lensArea(d: number, r: number): number {
  if (d >= 2 * r) return 0;
  return 2 * r * r * Math.acos(d / (2 * r)) - (d / 2) * Math.sqrt(4 * r * r - d * d);
}

export interface Crowding {
  big: number;
  small: number;
  /** Number of small discs. */
  n: number;
}

/** Area open to the centre of one small disc when two big ones are d apart. */
export function roomForSmall(c: Crowding, d: number): number {
  const reach = c.big + c.small;
  return 1 - 2 * Math.PI * reach * reach + lensArea(d, reach);
}

/** How many times likelier, area for area, the two big discs are to be d apart than far apart, if the small ones ignore one another. */
export const crowdingFactor = (c: Crowding, d: number): number => (roomForSmall(c, d) / roomForSmall(c, 1)) ** c.n;

/** Chance density of the distance between the two big discs, from contact to half the box. */
export function distanceDensity(c: Crowding): (d: number) => number {
  const lo = 2 * c.big;
  const weight = (d: number) => d * crowdingFactor(c, d);
  const steps = 400;
  let total = 0;
  for (let i = 0; i < steps; i++) total += (weight(lo + ((0.5 - lo) * (i + 0.5)) / steps) * (0.5 - lo)) / steps;
  return (d) => (d < lo || d > 0.5 ? 0 : weight(d) / total);
}

export interface CrowdRun extends Crowding {
  bigs: number;
  /** Small discs also keep off one another. */
  hard: boolean;
  /** Big discs first, then small. */
  x: Float64Array;
  y: Float64Array;
  rng: Rng;
  /** A big disc held by the reader does not move. */
  held: number;
}

const nearest = (d: number) => d - Math.round(d);
const wrap = (v: number) => v - Math.floor(v);

/** May disc i sit at (px, py)? */
function fits(c: CrowdRun, i: number, px: number, py: number, others = c.bigs + c.n): boolean {
  const isBig = i < c.bigs;
  const limit = isBig || c.hard ? others : Math.min(others, c.bigs);
  for (let j = 0; j < limit; j++) {
    if (j === i) continue;
    const reach = (isBig ? c.big : c.small) + (j < c.bigs ? c.big : c.small);
    const dx = nearest(px - c.x[j]);
    const dy = nearest(py - c.y[j]);
    if (dx * dx + dy * dy < reach * reach) return false;
  }
  return true;
}

export function createCrowding(o: Crowding & { bigs: number; hard: boolean; seed: number }): CrowdRun {
  const rng = makeRng(o.seed);
  const size = o.bigs + o.n;
  const c: CrowdRun = { ...o, x: new Float64Array(size), y: new Float64Array(size), rng, held: -1 };
  for (let i = 0; i < size; i++) {
    let placed = false;
    for (let tries = 0; tries < 20_000 && !placed; tries++) {
      const px = i === 0 ? 0.28 : o.bigs === 2 && i === 1 ? 0.72 : rng.uniform();
      const py = i === 0 || (o.bigs === 2 && i === 1) ? 0.5 : rng.uniform();
      if (fits(c, i, px, py, i)) {
        c.x[i] = px;
        c.y[i] = py;
        placed = true;
      }
    }
    if (!placed) throw new Error('The discs do not fit in the box');
  }
  return c;
}

/** Metropolis: every big disc tries a small step, and as many small discs try one as `smallMoves` says. */
export function stepCrowding(c: CrowdRun, cycles: number, smallMoves = Math.ceil(c.n / 3)): void {
  const { rng, x, y } = c;
  const bigStep = 2 * Math.min(0.06, 1.8 / (2 * (c.big + c.small) * (c.n + 8)));
  const smallStep = 2 * (c.hard ? 0.035 : 0.06);
  for (let t = 0; t < cycles; t++) {
    for (let i = 0; i < c.bigs; i++) {
      if (i === c.held) continue;
      const px = wrap(x[i] + bigStep * (rng.uniform() - 0.5));
      const py = wrap(y[i] + bigStep * (rng.uniform() - 0.5));
      if (fits(c, i, px, py)) {
        x[i] = px;
        y[i] = py;
      }
    }
    for (let m = 0; m < smallMoves && c.n > 0; m++) {
      const i = c.bigs + rng.int(c.n);
      const px = wrap(x[i] + smallStep * (rng.uniform() - 0.5));
      const py = wrap(y[i] + smallStep * (rng.uniform() - 0.5));
      if (fits(c, i, px, py)) {
        x[i] = px;
        y[i] = py;
      }
    }
  }
}

/** Put a big disc down, pushing small ones out of its way to random places that are free. False if another big disc is in the way. */
export function dragBig(c: CrowdRun, i: number, px: number, py: number): boolean {
  const X = wrap(px);
  const Y = wrap(py);
  for (let j = 0; j < c.bigs; j++) {
    if (j !== i && Math.hypot(nearest(X - c.x[j]), nearest(Y - c.y[j])) < 2 * c.big) return false;
  }
  c.x[i] = X;
  c.y[i] = Y;
  const reach = c.big + c.small;
  for (let s = c.bigs; s < c.bigs + c.n; s++) {
    if (Math.hypot(nearest(X - c.x[s]), nearest(Y - c.y[s])) >= reach) continue;
    for (let tries = 0; tries < 4000; tries++) {
      const qx = c.rng.uniform();
      const qy = c.rng.uniform();
      if (fits(c, s, qx, qy)) {
        c.x[s] = qx;
        c.y[s] = qy;
        break;
      }
    }
  }
  return true;
}

/** Distance between big discs i and j, the short way round. */
export const bigDistance = (c: CrowdRun, i = 0, j = 1): number => Math.hypot(nearest(c.x[i] - c.x[j]), nearest(c.y[i] - c.y[j]));

// ---------------------------------------------------------------------------
// Reactions among well-mixed molecules, one at a time (Gillespie). k = 1.

export type ReactionKind = 'swap' | 'join';

export interface Conditions {
  kind: ReactionKind;
  /** Energy of the product over that of the reactants. */
  dE: number;
  /** ln of how many times more arrangements the product has inside. */
  dS: number;
  T: number;
  /** Volume, which matters only to the joining reaction. */
  V: number;
  catalyst: boolean;
}

/** Room one joined molecule has for its parts, as a share of the unit volume. */
export const BOND_ROOM = 0.005;
const HILL = 2.5;
const HILL_CATALYSED = 1.2;
const PACE = 6;

/** Equilibrium constant: N_B/N_A, or N_C V/(N_A N_B). */
export function equilibriumConstant(c: Conditions): number {
  return (c.kind === 'join' ? BOND_ROOM : 1) * Math.exp(c.dS - c.dE / c.T);
}

export interface Counts {
  a: number;
  b: number;
  c: number;
}

/** Chances per unit time of the next step forwards and backwards. */
export function propensities(n: Counts, o: Conditions): { forward: number; backward: number } {
  const K = equilibriumConstant(o);
  const pass = PACE * Math.exp(-((o.catalyst ? HILL_CATALYSED : HILL) + Math.max(0, o.dE)) / o.T);
  if (o.kind === 'swap') {
    const kf = pass * Math.exp(o.dS);
    return { forward: kf * n.a, backward: (kf / K) * n.b };
  }
  const kf = pass / 30;
  return { forward: (kf / o.V) * n.a * n.b, backward: (kf / K) * n.c };
}

/** The most steps forward from a mixture with nothing yet reacted. */
export const reactionTotal = (n: Counts, kind: ReactionKind): number => (kind === 'swap' ? n.a + n.b : Math.min(n.a, n.b) + n.c);

/** Advance by dt, calling back at each reaction. At most `limit` reactions; returns how many there were. */
export function react(n: Counts, o: Conditions, dt: number, rng: Rng, onEvent?: (forward: boolean) => void, limit = 4000): number {
  let t = 0;
  let events = 0;
  while (events < limit) {
    const { forward, backward } = propensities(n, o);
    const total = forward + backward;
    if (!(total > 0)) return events;
    t -= Math.log(1 - rng.uniform()) / total;
    if (t > dt) return events;
    const ahead = rng.uniform() * total < forward;
    const s = ahead ? 1 : -1;
    n.a -= s;
    if (o.kind === 'swap') n.b += s;
    else {
      n.b -= s;
      n.c += s;
    }
    onEvent?.(ahead);
    events++;
  }
  return events;
}

/** ln of the weight of each extent of reaction, by the exact sum over arrangements: 0 … all. */
function lnExtentWeights(n: Counts, o: Conditions): number[] {
  const K = equilibriumConstant(o);
  const total = reactionTotal(n, o.kind);
  if (o.kind === 'swap') return Array.from({ length: total + 1 }, (_, x) => logBinomial(total, x) + x * Math.log(K));
  const a = n.a + n.c;
  const b = n.b + n.c;
  return Array.from(
    { length: total + 1 },
    (_, x) => x * Math.log(K / o.V) - logFactorial(a - x) - logFactorial(b - x) - logFactorial(x),
  );
}

/** Exact long-run chance of each extent of reaction. */
export const extentShares = (n: Counts, o: Conditions): number[] => shares(lnExtentWeights(n, o));

/** F of each extent of reaction, from its lowest value. */
export function extentFree(n: Counts, o: Conditions): number[] {
  const w = lnExtentWeights(n, o);
  const top = w.reduce((m, v) => Math.max(m, v), -Infinity);
  return w.map((v) => o.T * (top - v));
}

// ---------------------------------------------------------------------------
// Two joined boxes whose floors are at different heights, and an ideal gas. k = m = 1.

export interface Terrace {
  n: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  /** The boxes run from −left to 0 and from 0 to right; both are 1 high. */
  left: number;
  right: number;
  /** Energy of the second floor over the first. */
  step: number;
  T: number;
  rng: Rng;
}

const flux = (rng: Rng, T: number) => Math.sqrt(-2 * T * Math.log(1 - rng.uniform()));

export function createTerrace(o: { n: number; left: number; right: number; step: number; T: number; seed: number; capacity?: number }): Terrace {
  const size = Math.max(o.n, o.capacity ?? o.n);
  const t: Terrace = {
    ...o,
    n: 0,
    x: new Float64Array(size),
    y: new Float64Array(size),
    vx: new Float64Array(size),
    vy: new Float64Array(size),
    rng: makeRng(o.seed),
  };
  for (let i = 0; i < o.n; i++) addToTerrace(t, 'left');
  return t;
}

/** One more thermal particle in one of the boxes; false if there is no room in the arrays. */
export function addToTerrace(t: Terrace, side: 'left' | 'right'): boolean {
  if (t.n >= t.x.length) return false;
  const i = t.n++;
  t.x[i] = side === 'left' ? -t.left * t.rng.uniform() : t.right * t.rng.uniform();
  t.y[i] = t.rng.uniform();
  t.vx[i] = Math.sqrt(t.T) * t.rng.gaussian();
  t.vy[i] = Math.sqrt(t.T) * t.rng.gaussian();
  return true;
}

/** Straight flight for dt, refraction at the step, and walls that are heat baths. */
export function stepTerrace(t: Terrace, dt: number): void {
  const { x, y, vx, vy, rng, T } = t;
  for (let i = 0; i < t.n; i++) {
    const was = x[i];
    let now = was + vx[i] * dt;
    if (was < 0 !== now < 0) {
      const rise = was < 0 ? t.step : -t.step;
      const rest = now / vx[i];
      const left = vx[i] * vx[i] - 2 * rise;
      if (left > 0) vx[i] = Math.sign(vx[i]) * Math.sqrt(left);
      else vx[i] = -vx[i];
      now = vx[i] * rest;
      // A turned-back particle must stay on its own side even when it sits on the line.
      if (left <= 0 && now < 0 !== was < 0) now = was < 0 ? -1e-12 : 0;
      if (left > 0 && now < 0 === was < 0) now = was < 0 ? 0 : -1e-12;
    }
    if (now < -t.left || now > t.right) {
      const wall = now < -t.left ? -t.left : t.right;
      const rest = vx[i] !== 0 ? (now - wall) / vx[i] : 0;
      vx[i] = (now < wall ? 1 : -1) * flux(rng, T);
      vy[i] = Math.sqrt(T) * rng.gaussian();
      now = wall + vx[i] * Math.min(dt, Math.max(0, rest));
    }
    x[i] = Math.min(t.right, Math.max(-t.left, now));
    let up = y[i] + vy[i] * dt;
    if (up < 0 || up > 1) {
      const wall = up < 0 ? 0 : 1;
      const rest = (up - wall) / vy[i];
      vy[i] = (up < 0 ? 1 : -1) * flux(rng, T);
      vx[i] = Math.sqrt(T) * rng.gaussian();
      up = wall + vy[i] * Math.min(dt, Math.max(0, rest));
    }
    y[i] = Math.min(1, Math.max(0, up));
  }
}

/** Particles in the first box. */
export function terraceCount(t: Terrace): number {
  let left = 0;
  for (let i = 0; i < t.n; i++) if (t.x[i] < 0) left++;
  return left;
}

/** The fraction expected in the second box: areas weighted by e^{−step/T}. */
export function terraceShare(t: Pick<Terrace, 'left' | 'right' | 'step' | 'T'>): number {
  const w = t.right * Math.exp(-t.step / t.T);
  return w / (t.left + w);
}

/** Chemical potential of an ideal gas of given density standing on a floor, leaving out a constant that depends on T alone. */
export const idealPotential = (density: number, floor: number, T: number): number => floor + T * Math.log(density);

// ---------------------------------------------------------------------------
// Catching molecules from a gas: one site, or four that help one another.
// Pressures in kPa; the helping energy in kT.

/** Langmuir's curve: the chance that a site is taken. */
export const langmuir = (p: number, half: number): number => p / (p + half);
/** Hill's empirical curve. */
export const hill = (p: number, half: number, n: number): number => (p <= 0 ? 0 : 1 / (1 + (half / p) ** n));

export const SITES = 4;
/** Chance that 0 … 4 of a group's sites are taken, each taken pair being lower in energy by `help`. */
function groupShares(p: number, half: number, help: number): number[] {
  if (p <= 0) return [1, 0, 0, 0, 0];
  // Taken pairs lower the energy, so the half-filling pressure is set by a full group: shift to keep it at `half`.
  const x = Math.log(p / half) - ((SITES - 1) / 2) * help;
  return shares(Array.from({ length: SITES + 1 }, (_, j) => logBinomial(SITES, j) + j * x + (help * j * (j - 1)) / 2));
}
export const groupFilled = (p: number, half: number, help: number): number => spreadOf(groupShares(p, half, help)).mean / SITES;
/** Slope of ln(θ/(1 − θ)) against ln p at half filling: Hill's coefficient of the four-site group. */
export const groupHill = (help: number): number => spreadOf(groupShares(1, 1, help)).variance / (SITES * 0.25);
/** The helping energy that gives a Hill coefficient n between 1 and 4. */
export function helpForHill(n: number): number {
  let lo = 0;
  let hi = 20;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (groupHill(mid) < n) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Groups of four sites, each 0 (empty) or 1, caught and let go one site at a time. */
export function stepGroups(taken: Uint8Array, p: number, half: number, help: number, tries: number, rng: Rng): void {
  const groups = taken.length / SITES;
  const x = p > 0 ? Math.log(p / half) - ((SITES - 1) / 2) * help : -50;
  for (let t = 0; t < tries; t++) {
    const i = rng.int(taken.length);
    const g = Math.floor(i / SITES);
    if (g >= groups) continue;
    let others = 0;
    for (let k = g * SITES; k < (g + 1) * SITES; k++) if (k !== i) others += taken[k];
    const gain = x + help * others;
    const change = taken[i] ? -gain : gain;
    if (change >= 0 || rng.uniform() < Math.exp(change)) taken[i] ^= 1;
  }
}

// ---------------------------------------------------------------------------
// A membrane that stops the dissolved discs and lets the water discs by. k = 1.

export const OSMOSIS = { membrane: 1, height: 1, radius: 0.009, water: 160, width: 2 };

export interface Osmosis {
  gas: Gas;
  solutes: number;
  /** Momentum the dissolved discs have given the membrane since the count began, and for how long. */
  push: number;
  since: number;
}

/** Water everywhere, dissolved discs only in the second box, all at temperature T, with the floor and ceiling as heat baths. */
export function createOsmosis(solutes: number, T: number, seed: number): Osmosis {
  const { membrane, height, radius, water, width } = OSMOSIS;
  const gas = createGas({ n: water + solutes, width, height, radius, temperature: T, seed });
  gas.bath = { top: T, bottom: T };
  // Dissolve some of the discs on that side, chosen at random.
  const there: number[] = [];
  for (let i = 0; i < gas.n; i++) if (gas.x[i] > membrane + 1.5 * radius) there.push(i);
  for (let k = 0; k < Math.min(solutes, there.length); k++) {
    const j = k + gas.rng.int(there.length - k);
    [there[k], there[j]] = [there[j], there[k]];
    gas.kind[there[k]] = 1;
  }
  const o: Osmosis = { gas, solutes: Math.min(solutes, there.length), push: 0, since: 0 };
  gas.partition = {
    x: membrane,
    gapFrom: -1,
    gapTo: height + 1,
    guard: (i) => {
      if (gas.kind[i] === 0) return true;
      o.push += 2 * gas.m[i] * Math.abs(gas.vx[i]);
      return false;
    },
  };
  return o;
}

/** Advance, turning back any dissolved disc that a knock has pushed into the membrane. */
export function stepOsmosis(o: Osmosis, dt: number): void {
  const { gas } = o;
  const slice = 0.0015 / Math.sqrt(Math.max(0.2, gas.bath.top ?? 1));
  let rest = dt;
  while (rest > 1e-12) {
    const h = Math.min(slice, rest);
    stepGas(gas, h);
    rest -= h;
    o.since += h;
    for (let i = 0; i < gas.n; i++) {
      if (gas.kind[i] === 1 && gas.x[i] < OSMOSIS.membrane + gas.r[i] && gas.vx[i] < 0) {
        o.push += -2 * gas.m[i] * gas.vx[i];
        gas.vx[i] = -gas.vx[i];
      }
    }
  }
}

export function restartOsmosis(o: Osmosis): void {
  o.push = 0;
  o.since = 0;
  resetCounters(o.gas);
}

/** Discs of each kind on each side. */
export function osmosisCounts(o: Osmosis): { waterLeft: number; waterRight: number; leaked: number } {
  let waterLeft = 0;
  let waterRight = 0;
  let leaked = 0;
  for (let i = 0; i < o.gas.n; i++) {
    const left = o.gas.x[i] < OSMOSIS.membrane;
    if (o.gas.kind[i] === 1) leaked += left ? 1 : 0;
    else if (left) waterLeft++;
    else waterRight++;
  }
  return { waterLeft, waterRight, leaked };
}

/** Dissolved discs per unit of the area their centres can reach. */
export function soluteDensity(solutes: number, width: number): number {
  const { membrane, height, radius } = OSMOSIS;
  return solutes / ((width - membrane - 2 * radius) * (height - 2 * radius));
}

/** Van ’t Hoff's osmotic pressure, n kT, and with the first correction for the size of the discs, n kT(1 + 2πr²n). */
export function vantHoff(density: number, T: number): { ideal: number; corrected: number } {
  const ideal = density * T;
  return { ideal, corrected: ideal * (1 + 2 * Math.PI * OSMOSIS.radius ** 2 * density) };
}

// ---------------------------------------------------------------------------
// Coupling, and work from reactions. kJ/mol, kelvin, mol/l.

/** RT in kJ/mol. */
export const molarThermal = (kelvin: number): number => (R_GAS * kelvin) / 1000;
/** Free energy of splitting ATP at the concentrations given, from its standard value of −30.5 kJ/mol. */
export function atpFree(atp: number, adp: number, phosphate: number, kelvin: number): number {
  return -30.5 + molarThermal(kelvin) * Math.log((adp * phosphate) / atp);
}

export interface Uphill {
  /** Molecules in all, and how many have been raised. */
  n: number;
  raised: number;
  /** ATP split, net of ATP made when a raised molecule comes back down. */
  spent: number;
  rng: Rng;
}

/** Raise and lower molecules one at a time; each step up needs `rise` (kJ/mol) and, if coupled, splits an ATP worth `fuel` (negative). */
export function stepUphill(u: Uphill, rise: number, fuel: number, coupled: boolean, kelvin: number, dt: number, rate = 1.2): void {
  const g = (rise + (coupled ? fuel : 0)) / molarThermal(kelvin);
  const up = rate * Math.min(1, Math.exp(-g));
  const down = rate * Math.min(1, Math.exp(g));
  // Each molecule is an independent two-state switch: relax exactly over dt.
  const total = up + down;
  const decay = Math.exp(-total * dt);
  const rises = (up / total) * (1 - decay);
  const falls = (down / total) * (1 - decay);
  let gone = 0;
  let come = 0;
  for (let i = 0; i < u.raised; i++) if (u.rng.uniform() < falls) gone++;
  for (let i = u.raised; i < u.n; i++) if (u.rng.uniform() < rises) come++;
  u.raised += come - gone;
  if (coupled) u.spent += come - gone;
  // Apart from the reaction, the ATP is split at the same pace and its free energy is lost as heat.
  else for (let i = 0; i < u.n; i++) if (u.rng.uniform() < 0.15 * rate * dt) u.spent++;
}

/** Expected fraction raised. */
export function raisedShare(rise: number, fuel: number, coupled: boolean, kelvin: number): number {
  return 1 / (1 + Math.exp((rise + (coupled ? fuel : 0)) / molarThermal(kelvin)));
}

/** Free energy of n molecules with r raised, over the lowest there is without fuel, kJ/mol of molecules. */
export function storedFree(n: number, r: number, rise: number, kelvin: number): number {
  const RT = molarThermal(kelvin);
  const f = r / n;
  const xlnx = (v: number) => (v > 0 ? v * Math.log(v) : 0);
  const now = f * rise + RT * (xlnx(f) + xlnx(1 - f));
  return now + RT * Math.log1p(Math.exp(-rise / RT));
}

/** Faraday's constant, C/mol. */
export const FARADAY = R_GAS * (1.602176634e-19 / K_B);
/** Hydrogen and oxygen to liquid water, standard values at 25 °C: ΔH in kJ/mol, ΔS in kJ/(mol K). */
export const WATER = { H: -285.83, S: -0.16334, electrons: 2 };
/** ΔG in kJ/mol at a temperature near 25 °C, ΔH and ΔS taken as constant. */
export const waterFree = (kelvin: number): number => WATER.H - kelvin * WATER.S;
/** The voltage at which no free energy is wasted: −ΔG/nF. */
export const cellVoltage = (dG: number, electrons: number): number => (-dG * 1000) / (electrons * FARADAY);

// ---------------------------------------------------------------------------
// Pulling. Piconewtons, nanometres; time in the molecule's own unit.

/** kT at 25 °C in pN nm. */
export const KT = K_B * 298.15 * 1e21;

export type PullKind = 'spring' | 'hairpin';

interface PullSpec {
  from: number;
  to: number;
  /** Stiffness of the trap that pulls. */
  trap: number;
}
/** A bead on a springy molecule: stiffness of the molecule. */
const SPRING = 0.02;
/** A hairpin that is either shut or open: how much longer it is open, and what opening costs. */
const OPEN_LENGTH = 12;
const OPEN_COST = 20 * KT;
export const PULLS: Record<PullKind, PullSpec> = {
  spring: { from: 0, to: 60, trap: 0.05 },
  hairpin: { from: 16, to: 42, trap: 0.3 },
};

/** Energy of a molecule whose state is x (the bead's place, or 0 for shut and 1 for open) with the trap at λ. */
function pullEnergy(kind: PullKind, x: number, at: number): number {
  const { trap } = PULLS[kind];
  if (kind === 'spring') return 0.5 * SPRING * x * x + 0.5 * trap * (x - at) ** 2;
  return x * OPEN_COST + 0.5 * trap * (at - x * OPEN_LENGTH) ** 2;
}

/** Where the bead is along the pull, nm. */
export const beadPlace = (kind: PullKind, x: number): number => (kind === 'spring' ? x : x * OPEN_LENGTH);
/** Force the trap exerts, pN. */
export const pullForce = (kind: PullKind, x: number, at: number): number => PULLS[kind].trap * (at - beadPlace(kind, x));

/** Cost of opening the hairpin with the trap at λ, in kT. */
const openingCost = (at: number): number => (pullEnergy('hairpin', 1, at) - pullEnergy('hairpin', 0, at)) / KT;
/** Equilibrium chance that the hairpin is open. */
const openShare = (at: number): number => 1 / (1 + Math.exp(openingCost(at)));

/** Free energy at λ, pN nm, up to a constant. */
function pullFree(kind: PullKind, at: number): number {
  const { trap } = PULLS[kind];
  if (kind === 'spring') return (0.5 * SPRING * trap * at * at) / (SPRING + trap);
  return -KT * logSum([-pullEnergy(kind, 0, at) / KT, -pullEnergy(kind, 1, at) / KT]);
}

/** ΔF between two places of the trap, in kT. */
export const pullDeltaF = (kind: PullKind, from = PULLS[kind].from, to = PULLS[kind].to): number => (pullFree(kind, to) - pullFree(kind, from)) / KT;

/** Average force at equilibrium, pN: the slope of F. */
export function equilibriumForce(kind: PullKind, at: number): number {
  const { trap } = PULLS[kind];
  if (kind === 'spring') return (SPRING * trap * at) / (SPRING + trap);
  const p = openShare(at);
  return trap * (at - p * OPEN_LENGTH);
}

/** A state drawn from equilibrium at λ. */
function pullStart(kind: PullKind, at: number, rng: Rng): number {
  const { trap } = PULLS[kind];
  if (kind === 'spring') return (trap * at) / (SPRING + trap) + Math.sqrt(KT / (SPRING + trap)) * rng.gaussian();
  return rng.uniform() < openShare(at) ? 1 : 0;
}

/** Let the molecule move for dt with the trap still, exactly. */
function pullRelax(kind: PullKind, x: number, at: number, dt: number, rng: Rng): number {
  if (kind === 'spring') {
    const { trap } = PULLS[kind];
    const centre = (trap * at) / (SPRING + trap);
    const keep = Math.exp(-dt);
    return centre + (x - centre) * keep + Math.sqrt((KT / (SPRING + trap)) * (1 - keep * keep)) * rng.gaussian();
  }
  const d = openingCost(at);
  const keep = Math.exp(-dt * (Math.exp(-d / 2) + Math.exp(d / 2)));
  const p = openShare(at) * (1 - keep) + (x > 0 ? keep : 0);
  return rng.uniform() < p ? 1 : 0;
}

export interface PullRun {
  kind: PullKind;
  x: number;
  at: number;
  /** Work done so far, kT. */
  work: number;
}

export function startPull(kind: PullKind, at: number, rng: Rng): PullRun {
  return { kind, x: pullStart(kind, at, rng), at, work: 0 };
}

/** Move the trap, which does work on the molecule as it stands, and then let the molecule move for dt. */
export function movePull(r: PullRun, at: number, dt: number, rng: Rng): void {
  r.work += (pullEnergy(r.kind, r.x, at) - pullEnergy(r.kind, r.x, r.at)) / KT;
  r.at = at;
  r.x = pullRelax(r.kind, r.x, at, dt, rng);
}

/** Steps a pull is cut into. */
export const pullSteps = (kind: PullKind, duration: number): number => Math.max(kind === 'spring' ? 80 : 160, Math.ceil(4 * duration));

/**
 * How far along the trap is after each of a pull's steps, as fractions. The
 * steps are even, but begin part of a step in: a half for the springy
 * molecule, and by chance for the hairpin, so that its works do not fall on a
 * lattice. Run backwards, the stops are those of a pull with the phase
 * 1 − phase, which is as likely, so Crooks' relation holds exactly.
 */
export function pullStops(kind: PullKind, duration: number, rng: Rng): Float64Array {
  return stopsAt(pullSteps(kind, duration), kind === 'spring' ? 0.5 : rng.uniform());
}
function stopsAt(steps: number, phase: number): Float64Array {
  const stops = new Float64Array(steps + 1);
  for (let k = 0; k < steps; k++) stops[k] = (k + phase) / steps;
  stops[steps] = 1;
  return stops;
}

/** Work, in kT, of one pull at a steady speed; backwards if asked. */
export function pullOnce(kind: PullKind, duration: number, rng: Rng, back = false): number {
  const { from, to } = PULLS[kind];
  const a = back ? to : from;
  const b = back ? from : to;
  const stops = pullStops(kind, duration, rng);
  const dt = duration / (stops.length - 1);
  const r = startPull(kind, a, rng);
  for (let k = 0; k < stops.length; k++) movePull(r, a + (b - a) * stops[k], dt, rng);
  return r.work;
}

/** Average work of such a pull, in kT, for the same steps and without sampling. */
export function meanPullWork(kind: PullKind, duration: number, back = false): number {
  if (kind === 'spring') return meanWorkAt(kind, duration, back, 0.5);
  const phases = [0.125, 0.375, 0.625, 0.875];
  return phases.reduce((sum, p) => sum + meanWorkAt(kind, duration, back, p), 0) / phases.length;
}
function meanWorkAt(kind: PullKind, duration: number, back: boolean, phase: number): number {
  const { from, to, trap } = PULLS[kind];
  const a = back ? to : from;
  const b = back ? from : to;
  const stops = stopsAt(pullSteps(kind, duration), phase);
  const dt = duration / (stops.length - 1);
  // The state's average: the bead's mean place, or the chance that the hairpin is open.
  let m = kind === 'spring' ? (trap * a) / (SPRING + trap) : openShare(a);
  let at = a;
  let work = 0;
  for (let k = 0; k < stops.length; k++) {
    const next = a + (b - a) * stops[k];
    const place = kind === 'spring' ? m : m * OPEN_LENGTH;
    work += 0.5 * trap * (next * next - at * at) - trap * place * (next - at);
    at = next;
    if (kind === 'spring') {
      const centre = (trap * at) / (SPRING + trap);
      m = centre + (m - centre) * Math.exp(-dt);
    } else {
      const d = openingCost(at);
      m = openShare(at) + (m - openShare(at)) * Math.exp(-dt * (Math.exp(-d / 2) + Math.exp(d / 2)));
    }
  }
  return work / KT;
}

/** Work of a steady pull on the springy molecule is exactly Gaussian; its variance is twice the average waste (both in kT). */
export function springWorkDensity(duration: number, back = false): (w: number) => number {
  const mean = meanPullWork('spring', duration, back);
  const dF = back ? -pullDeltaF('spring') : pullDeltaF('spring');
  const variance = Math.max(1e-12, 2 * (mean - dF));
  return (w) => Math.exp((-(w - mean) * (w - mean)) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
}

/** Jarzynski's estimate of ΔF, −ln⟨e^{−W}⟩, from works in kT. */
export function jarzynski(work: ArrayLike<number>, from = 0, to = work.length): number {
  if (to <= from) return NaN;
  const a = new Float64Array(to - from);
  for (let i = from; i < to; i++) a[i - from] = -work[i];
  return -(logSum(a) - Math.log(to - from));
}

/** Split the works into groups of n and give the average and the spread of their Jarzynski estimates. */
export function groupedJarzynski(work: ArrayLike<number>, n: number): { mean: number; spread: number; groups: number } {
  const groups = Math.floor(work.length / n);
  if (groups < 1) return { mean: NaN, spread: NaN, groups: 0 };
  let sum = 0;
  let square = 0;
  for (let g = 0; g < groups; g++) {
    const e = jarzynski(work, g * n, (g + 1) * n);
    sum += e;
    square += e * e;
  }
  const mean = sum / groups;
  return { mean, spread: groups > 1 ? Math.sqrt(Math.max(0, (square / groups - mean * mean) * (groups / (groups - 1)))) : NaN, groups };
}

/** ln[P(W forwards)/P(−W backwards)] in bins where both have at least `least` runs, with standard errors. */
export function crooksPoints(
  forward: ArrayLike<number>,
  backward: ArrayLike<number>,
  width: number,
  least = 8,
): { x: number; y: number; error: number }[] {
  const tally = (values: ArrayLike<number>, sign: 1 | -1) => {
    const bins = new Map<number, number>();
    for (let i = 0; i < values.length; i++) {
      const b = Math.floor((sign * values[i]) / width);
      bins.set(b, (bins.get(b) ?? 0) + 1);
    }
    return bins;
  };
  const f = tally(forward, 1);
  const r = tally(backward, -1);
  const out: { x: number; y: number; error: number }[] = [];
  for (const [b, nf] of f) {
    const nr = r.get(b) ?? 0;
    if (nf < least || nr < least) continue;
    out.push({ x: (b + 0.5) * width, y: Math.log(nf / forward.length / (nr / backward.length)), error: Math.sqrt(1 / nf + 1 / nr) });
  }
  return out.sort((p, q) => p.x - q.x);
}
