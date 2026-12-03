/**
 * Maxwell's demon and its accounts, in units with k = 1 unless a name says
 * otherwise. Information is in nats (one bit is ln 2).
 *
 * - The door: a demon at the gap between two rooms of the simulated gas.
 * - The trapdoor: Smoluchowski's sprung door, simulated with its own momentum.
 * - Szilard's engine: one particle, one piston, one bit.
 * - The ratchet and pawl: a Markov chain between two temperatures.
 * - Erasure: beads in a double well, driven round the standard protocol.
 * - Gates: how much information a logical operation throws away.
 */

import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { K_B } from './constants';
import { createGas, stepGas, type Gas, type Partition } from './gas';

/** The entropy of a yes-or-no answer that is yes with probability p, in nats. */
export function binaryEntropy(p: number): number {
  if (!(p > 0 && p < 1)) return 0;
  return -p * Math.log(p) - (1 - p) * Math.log(1 - p);
}

// ---------------------------------------------------------------------------
// Two rooms and a door

/** Entropy of N flat-gas particles of temperature T in an area, dropping what depends on N alone in both rooms together. */
export function flatGasEntropy(n: number, T: number, area: number): number {
  return n > 0 && T > 0 ? n * Math.log((area * T) / n) : 0;
}

interface Rooms {
  nLeft: number;
  nRight: number;
  TLeft: number;
  TRight: number;
  entropy: number;
}

/** What each room holds, and the entropy of an ideal flat gas in that state. */
export function readRooms(gas: Gas): Rooms {
  const wall = gas.partition ? gas.partition.x : gas.width / 2;
  let nLeft = 0;
  let eLeft = 0;
  let eRight = 0;
  for (let i = 0; i < gas.n; i++) {
    const e = 0.5 * gas.m[i] * (gas.vx[i] * gas.vx[i] + gas.vy[i] * gas.vy[i]);
    if (gas.x[i] < wall) {
      nLeft++;
      eLeft += e;
    } else {
      eRight += e;
    }
  }
  const nRight = gas.n - nLeft;
  const TLeft = nLeft > 0 ? eLeft / nLeft : 0;
  const TRight = nRight > 0 ? eRight / nRight : 0;
  const entropy =
    flatGasEntropy(nLeft, TLeft, wall * gas.height) + flatGasEntropy(nRight, TRight, (gas.width - wall) * gas.height);
  return { nLeft, nRight, TLeft, TRight, entropy };
}

/** Two unit-square rooms, the same number of discs in each, each at exactly temperature 1. */
function twoRooms(n: number, radius: number, seed: number, gapFrom: number, gapTo: number): { gas: Gas; partition: Partition } {
  // An even number of full columns, so that no disc starts in the partition.
  const gas = createGas({ n, width: 2, height: 1, radius, temperature: 1, seed });
  const partition: Partition = { x: 1, gapFrom, gapTo };
  gas.partition = partition;
  const start = readRooms(gas);
  for (let i = 0; i < n; i++) {
    const s = 1 / Math.sqrt(gas.x[i] < 1 ? start.TLeft : start.TRight);
    gas.vx[i] *= s;
    gas.vy[i] *= s;
  }
  return { gas, partition };
}

export type DemonKind = 'hand' | 'temperature' | 'pressure';

/** How often the demon's view of the gas is stored, for demons that see it late. */
const SNAP = 0.02;
const SNAPS = 64;
export const DOOR_FROM = 0.3;
export const DOOR_TO = 0.7;
export const DEMON_RADIUS = 0.011;
/** Discs in the door demo: each count fills whole columns on both sides of the partition. */
export const DEMON_COUNTS = [32, 128, 200] as const;

export interface DemonRig {
  gas: Gas;
  kind: DemonKind;
  /** Chance that a reading is wrong. */
  error: number;
  /** The demon sees each disc as it was this long ago. */
  delay: number;
  /** Share of arrivals the demon attends to; otherwise the door stays shut and nothing is written down. */
  attention: number;
  /** Energy above which the temperature demon calls a disc fast. */
  threshold: number;
  /** Whether a hand is holding the door open. */
  held: boolean;
  /** Decisions recorded: one bit for each disc attended to. */
  bits: number;
  /** Length of the record after compressing it, in nats. */
  compressed: number;
  /** The record itself, most recent last, as far back as it is kept. */
  notebook: Uint8Array;
  passedRight: number;
  passedLeft: number;
  startEntropy: number;
  /** Adaptive counts of 0s and 1s for the compressor. */
  seen: [number, number];
  rng: Rng;
  snaps: { vx: Float64Array; vy: Float64Array }[];
  snapAt: number;
}

export const NOTEBOOK = 256;

export function createDemonRig({
  n,
  seed = 1,
  kind,
  error = 0,
  delay = 0,
  attention = 1,
  threshold = 1,
}: {
  n: number;
  seed?: number;
  kind: DemonKind;
  error?: number;
  delay?: number;
  attention?: number;
  threshold?: number;
}): DemonRig {
  const { gas, partition } = twoRooms(n, DEMON_RADIUS, seed, DOOR_FROM, DOOR_TO);
  const rig: DemonRig = {
    gas,
    kind,
    error,
    delay,
    attention,
    threshold,
    held: false,
    bits: 0,
    compressed: 0,
    notebook: new Uint8Array(NOTEBOOK),
    passedRight: 0,
    passedLeft: 0,
    startEntropy: readRooms(gas).entropy,
    seen: [0.5, 0.5],
    rng: makeRng(seed * 7919 + 13),
    snaps: [],
    snapAt: 0,
  };
  partition.guard = (i, direction) => decide(rig, i, direction);
  return rig;
}

/** The demon's decision about disc i, which has just reached the door. */
function decide(rig: DemonRig, i: number, direction: 1 | -1): boolean {
  const { gas, rng } = rig;
  let open: boolean;
  if (rig.kind === 'hand') {
    open = rig.held;
  } else {
    if (rig.attention < 1 && rng.uniform() >= rig.attention) return false;
    let { vx, vy } = gas as { vx: Float64Array; vy: Float64Array };
    const back = Math.min(rig.snaps.length, Math.round(rig.delay / SNAP));
    if (back > 0) ({ vx, vy } = rig.snaps[rig.snaps.length - back]);
    if (rig.kind === 'pressure') {
      open = back > 0 ? vx[i] > 0 : direction > 0;
    } else {
      const fast = 0.5 * gas.m[i] * (vx[i] * vx[i] + vy[i] * vy[i]) > rig.threshold;
      open = fast === direction > 0;
    }
    if (rig.error > 0 && rng.uniform() < rig.error) open = !open;
  }
  record(rig, open ? 1 : 0);
  if (open && direction > 0) rig.passedRight++;
  if (open && direction < 0) rig.passedLeft++;
  return open;
}

/** Write one bit down, and add to the compressed length what an adaptive code would spend on it. */
function record(rig: DemonRig, bit: 0 | 1): void {
  rig.notebook[rig.bits % NOTEBOOK] = bit;
  rig.bits++;
  const { seen } = rig;
  rig.compressed -= Math.log(seen[bit] / (seen[0] + seen[1]));
  seen[bit]++;
  // Forget slowly, so the code follows the gas as it changes.
  seen[0] *= 0.985;
  seen[1] *= 0.985;
}

export function stepDemon(rig: DemonRig, dt: number): void {
  let left = dt;
  while (left > 1e-12) {
    if (rig.gas.t >= rig.snapAt) {
      const recycled = rig.snaps.length >= SNAPS ? rig.snaps.shift() : undefined;
      const snap = recycled ?? { vx: new Float64Array(rig.gas.n), vy: new Float64Array(rig.gas.n) };
      snap.vx.set(rig.gas.vx);
      snap.vy.set(rig.gas.vy);
      rig.snaps.push(snap);
      rig.snapAt = rig.gas.t + SNAP * (1 - 1e-9);
    }
    const h = Math.min(left, SNAP);
    stepGas(rig.gas, h);
    left -= h;
  }
}

/** Change in the gas's entropy since the start, in k. */
export const gasEntropyChange = (rig: DemonRig): number => readRooms(rig.gas).entropy - rig.startEntropy;

/** The most entropy a demon can remove per bit it writes, when a share `error` of its readings are wrong. */
export const bestPerBit = (error: number): number => Math.LN2 - binaryEntropy(error);

/** Where a one-way door with wrong readings settles: discs on the right for each one on the left. */
export const valveRatio = (error: number): number => (1 - error) / error;

// ---------------------------------------------------------------------------
// Smoluchowski's trapdoor

/**
 * A light flat door on the right of the gap, sliding along x between the
 * partition (q = 0, shut) and a stop (q = travel), pushed towards shut by a
 * constant force. Discs strike its faces and its ends elastically. Pushed from
 * the left it opens; pushed from the right it only shuts tighter.
 */
export interface Trapdoor {
  gas: Gas;
  q: number;
  v: number;
  mass: number;
  force: number;
  travel: number;
  from: number;
  to: number;
  /** The door's own heat bath, or null to leave it to the gas. */
  bath: number | null;
  friction: number;
  /** Energy the door has given to its bath. */
  heatOut: number;
  /** Time integrals, for averages. */
  time: number;
  motion: number;
  onRight: number;
  /** Time spent with the door open wider than a disc. */
  ajar: number;
  rng: Rng;
}

export const TRAP_RADIUS = 0.02;
const TRAP_GAP: [number, number] = [0.42, 0.58];

export function createTrapdoor({
  n = 50,
  seed = 1,
  bath,
  mass = 0.3,
  force = 6,
  travel = 0.22,
  friction = 12,
}: {
  n?: number;
  seed?: number;
  bath: number | null;
  mass?: number;
  force?: number;
  travel?: number;
  friction?: number;
}): Trapdoor {
  const { gas } = twoRooms(n, TRAP_RADIUS, seed, TRAP_GAP[0], TRAP_GAP[1]);
  gas.bath = { left: 1, right: 1, top: 1, bottom: 1 };
  return {
    gas,
    q: 0.002,
    v: 0,
    mass,
    force,
    travel,
    from: TRAP_GAP[0] - 0.015,
    to: TRAP_GAP[1] + 0.015,
    bath,
    friction,
    heatOut: 0,
    time: 0,
    motion: 0,
    onRight: 0,
    ajar: 0,
    rng: makeRng(seed * 104729 + 3),
  };
}

export function stepTrapdoor(trap: Trapdoor, dt: number): void {
  const { gas } = trap;
  let left = dt;
  while (left > 1e-12) {
    let fastest = Math.abs(trap.v) + 1e-3;
    for (let i = 0; i < gas.n; i++) {
      const s = Math.hypot(gas.vx[i], gas.vy[i]);
      if (s > fastest) fastest = s;
    }
    const h = Math.min(left, (0.12 * TRAP_RADIUS) / fastest);
    // Motion under a constant push, exactly.
    trap.q += (trap.v - (0.5 * h * trap.force) / trap.mass) * h;
    trap.v -= (h * trap.force) / trap.mass;
    stepGas(gas, h);
    // At either end the door turns round where it should have, with the speed it had there.
    if (trap.q < 0 && trap.v < 0) {
      trap.v = Math.sqrt(Math.max(0, trap.v * trap.v + (2 * trap.force * trap.q) / trap.mass));
      trap.q = 0;
    } else if (trap.q > trap.travel && trap.v > 0) {
      trap.v = -Math.sqrt(trap.v * trap.v + (2 * trap.force * (trap.q - trap.travel)) / trap.mass);
      trap.q = trap.travel;
    }
    for (let i = 0; i < gas.n; i++) strikeDoor(trap, i);
    if (trap.bath !== null) {
      const keep = Math.exp(-trap.friction * h);
      const before = 0.5 * trap.mass * trap.v * trap.v;
      trap.v = trap.v * keep + Math.sqrt((trap.bath / trap.mass) * (1 - keep * keep)) * trap.rng.gaussian();
      trap.heatOut += before - 0.5 * trap.mass * trap.v * trap.v;
    }
    let right = 0;
    for (let i = 0; i < gas.n; i++) if (gas.x[i] > 1) right++;
    trap.time += h;
    trap.motion += trap.mass * trap.v * trap.v * h;
    trap.onRight += right * h;
    if (trap.q > 2 * TRAP_RADIUS) trap.ajar += h;
    left -= h;
  }
}

/** An elastic blow between disc i and the door, which can recoil only along x. */
function strikeDoor(trap: Trapdoor, i: number): void {
  const { gas } = trap;
  const r = gas.r[i];
  const door = 1 + trap.q;
  const dx = gas.x[i] - door;
  if (dx > r || dx < -r) return;
  const y = gas.y[i];
  const nearest = y < trap.from ? trap.from : y > trap.to ? trap.to : y;
  const dy = y - nearest;
  const distance = Math.hypot(dx, dy);
  if (distance >= r || distance === 0) return;
  const nx = dx / distance;
  const ny = dy / distance;
  const closing = (gas.vx[i] - trap.v) * nx + gas.vy[i] * ny;
  if (closing >= 0) return;
  const push = (-2 * closing) / (1 / gas.m[i] + (nx * nx) / trap.mass);
  gas.vx[i] += (push * nx) / gas.m[i];
  gas.vy[i] += (push * ny) / gas.m[i];
  trap.v -= (push * nx) / trap.mass;
}

/** Kinetic energy of the gas and door, with the energy stored in the door's push. */
export function trapdoorEnergy(trap: Trapdoor): number {
  let e = 0.5 * trap.mass * trap.v * trap.v + trap.force * trap.q;
  const { gas } = trap;
  for (let i = 0; i < gas.n; i++) e += 0.5 * gas.m[i] * (gas.vx[i] * gas.vx[i] + gas.vy[i] * gas.vy[i]);
  return e;
}

/** Entropy the gas loses by being shared nRight to nLeft, at one temperature, instead of equally. */
export function sharingEntropyLost(nLeft: number, nRight: number): number {
  const n = nLeft + nRight;
  return n * Math.LN2 - n * binaryEntropy(nRight / n);
}

// ---------------------------------------------------------------------------
// Szilard's engine

/** One particle between a wall at temperature T (at 0) and a piston at `length`, moving at `speed`. */
export interface PistonParticle {
  x: number;
  v: number;
  length: number;
  speed: number;
  T: number;
  /** Work the particle has done on the piston. */
  work: number;
  /** Heat it has had from the wall. */
  heat: number;
  /** Times it has hit the wall, for pictures that follow other coordinates. */
  wallHits: number;
  rng: Rng;
}

export function createPistonParticle(length: number, speed: number, rng: Rng, T = 1): PistonParticle {
  return { x: rng.uniform() * length, v: Math.sqrt(T) * rng.gaussian(), length, speed, T, work: 0, heat: 0, wallHits: 0, rng };
}

/** Advance from collision to collision, exactly. Each wall hit gives the particle a fresh thermal speed. */
export function advancePistonParticle(p: PistonParticle, dt: number): void {
  let left = dt;
  for (let guard = 0; left > 0 && guard < 1_000_000; guard++) {
    const toPiston = p.v > p.speed ? Math.max(0, (p.length - p.x) / (p.v - p.speed)) : Infinity;
    const toWall = p.v < 0 ? Math.max(0, p.x / -p.v) : Infinity;
    const t = Math.min(left, toPiston, toWall);
    p.x += p.v * t;
    p.length += p.speed * t;
    left -= t;
    if (t === toWall && toWall <= toPiston) {
      const before = 0.5 * p.v * p.v;
      p.x = 0;
      p.v = Math.sqrt(-2 * p.T * Math.log(1 - p.rng.uniform()));
      if (p.v === 0) p.v = 1e-9;
      p.heat += 0.5 * p.v * p.v - before;
      p.wallHits++;
    } else if (t === toPiston) {
      const before = 0.5 * p.v * p.v;
      p.x = p.length;
      p.v = 2 * p.speed - p.v;
      p.work += before - 0.5 * p.v * p.v;
    }
  }
}

/** Work done on the piston by one particle at T = 1 as the piston goes from one place to another. */
export function pistonWork(from: number, to: number, speed: number, rng: Rng): number {
  if (from === to) return 0;
  const p = createPistonParticle(from, to > from ? speed : -speed, rng);
  advancePistonParticle(p, Math.abs(to - from) / speed);
  return p.work;
}

/** The work done in each of `bins` equal parts of the way as the piston goes from the middle to the end. */
export function pistonWorkProfile(speed: number, bins: number, rng: Rng): Float64Array {
  const p = createPistonParticle(0.5, speed, rng);
  const profile = new Float64Array(bins);
  for (let i = 0; i < bins; i++) {
    const before = p.work;
    advancePistonParticle(p, 0.5 / bins / speed);
    profile[i] = p.work - before;
  }
  return profile;
}

/**
 * Average work per cycle in the slow limit, in kT: the partition starts in the
 * middle and is moved until the side believed to hold the particle has a share
 * `stop` of the box; the belief is wrong with probability `error`.
 */
export function szilardMean(error: number, stop: number): number {
  const right = error < 1 ? (1 - error) * Math.log(2 * stop) : 0;
  const wrong = error > 0 ? error * Math.log(2 * (1 - stop)) : 0;
  return right + wrong;
}

/** The best place to stop, and what it earns. */
export function szilardBest(error: number): { stop: number; work: number } {
  return { stop: 1 - error, work: Math.LN2 - binaryEntropy(error) };
}

interface SzilardCycle {
  /** Which half the particle was in: 0 left, 1 right. */
  side: 0 | 1;
  /** What the demon wrote down. */
  bit: 0 | 1;
  work: number;
}

/** One cycle of the engine with its piston moving at a set speed. */
export function szilardCycle(error: number, stop: number, speed: number, rng: Rng): SzilardCycle {
  const side = rng.uniform() < 0.5 ? 0 : 1;
  const wrong = rng.uniform() < error;
  const bit = (wrong ? 1 - side : side) as 0 | 1;
  return { side, bit, work: pistonWork(0.5, wrong ? 1 - stop : stop, speed, rng) };
}

/** Work that bits whose values are known are worth at temperature T, in joules. */
export const bitsAsFuel = (bits: number, T: number): number => bits * K_B * T * Math.LN2;

// ---------------------------------------------------------------------------
// Feynman's ratchet and pawl

/**
 * A wheel with sawteeth, turned by a vane in a gas at T1 and kept from turning
 * back by a sprung pawl in a gas at T2. Climbing one tooth takes `tooth` of
 * energy to raise the pawl and `load` to lift the weight, in `SITES − 1` equal
 * hops; then the pawl drops over the edge and gives `tooth` up to its own gas.
 * Going back the pawl must be thrown up by that gas. A share `leak` of the hops
 * up and down the slope exchange their energy with the pawl's gas instead of
 * the vane's, which conducts heat whether or not the wheel turns.
 */
export interface RatchetSetup {
  T1: number;
  T2: number;
  tooth: number;
  load: number;
  leak: number;
}

export const SITES = 5;

interface Hop {
  from: number;
  to: number;
  rate: number;
  /** Energy taken from each gas. */
  heat1: number;
  heat2: number;
  /** +1 forwards over the edge, −1 backwards. */
  turn: number;
}

const metropolis = (energy: number, T: number) => Math.min(1, Math.exp(-energy / T));

function ratchetHops({ T1, T2, tooth, load, leak }: RatchetSetup): Hop[] {
  const hops: Hop[] = [];
  const rise = (tooth + load) / (SITES - 1);
  for (let k = 0; k < SITES - 1; k++) {
    for (const [weight, T, first] of [
      [1 - leak, T1, true],
      [leak, T2, false],
    ] as const) {
      if (!(weight > 0)) continue;
      hops.push({ from: k, to: k + 1, rate: weight * metropolis(rise, T), heat1: first ? rise : 0, heat2: first ? 0 : rise, turn: 0 });
      hops.push({ from: k + 1, to: k, rate: weight * metropolis(-rise, T), heat1: first ? -rise : 0, heat2: first ? 0 : -rise, turn: 0 });
    }
  }
  hops.push({ from: SITES - 1, to: 0, rate: 1, heat1: 0, heat2: -tooth, turn: 1 });
  hops.push({ from: 0, to: SITES - 1, rate: metropolis(tooth, T2), heat1: 0, heat2: tooth, turn: -1 });
  return hops;
}

interface RatchetSteady {
  /** Share of the time at each place on a tooth. */
  share: number[];
  /** Teeth per unit time, forwards. */
  turning: number;
  /** Heat per unit time out of the vane's gas and into the pawl's. */
  heat1: number;
  heat2: number;
  /** Work per unit time done on the load. */
  power: number;
  /** Power over heat from the hotter gas; null unless it is doing work from it. */
  efficiency: number | null;
  carnot: number;
}

/** The exact steady state of the ratchet. */
export function ratchetSteady(setup: RatchetSetup): RatchetSteady {
  const hops = ratchetHops(setup);
  const a = Array.from({ length: SITES }, () => new Array<number>(SITES + 1).fill(0));
  for (const hop of hops) {
    a[hop.to][hop.from] += hop.rate;
    a[hop.from][hop.from] -= hop.rate;
  }
  a[SITES - 1].fill(1);
  const share = solve(a);
  let turning = 0;
  let heat1 = 0;
  let heat2 = 0;
  for (const hop of hops) {
    const flow = hop.rate * share[hop.from];
    turning += flow * hop.turn;
    heat1 += flow * hop.heat1;
    heat2 -= flow * hop.heat2;
  }
  const power = turning * setup.load;
  const { T1, T2 } = setup;
  const supplied = T1 >= T2 ? heat1 : -heat2;
  return {
    share,
    turning,
    heat1,
    heat2,
    power,
    efficiency: power > 1e-12 && supplied > 1e-12 ? power / supplied : null,
    carnot: 1 - Math.min(T1, T2) / Math.max(T1, T2),
  };
}

/** Gaussian elimination on an augmented matrix, which it destroys. */
function solve(a: number[][]): number[] {
  const n = a.length;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[pivot][c])) pivot = r;
    [a[c], a[pivot]] = [a[pivot], a[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

/** The load at which the wheel neither advances nor slips: (tooth + load)/T1 = tooth/T2, if nothing leaks. */
export const stallLoad = ({ T1, T2, tooth }: Pick<RatchetSetup, 'T1' | 'T2' | 'tooth'>): number => tooth * (T1 / T2 - 1);

export interface Ratchet {
  site: number;
  /** Net teeth turned. */
  teeth: number;
  time: number;
  heat1: number;
  heat2: number;
  rng: Rng;
}

export const createRatchet = (seed: number): Ratchet => ({ site: 0, teeth: 0, time: 0, heat1: 0, heat2: 0, rng: makeRng(seed) });

/** Run the same chain one random hop at a time for a length of time. Returns a function to advance any ratchet by dt. */
export function ratchetRunner(setup: RatchetSetup): (ratchet: Ratchet, dt: number) => void {
  const hops = ratchetHops(setup);
  const from = Array.from({ length: SITES }, (_, k) => hops.filter((hop) => hop.from === k));
  const total = from.map((list) => list.reduce((s, hop) => s + hop.rate, 0));
  return (ratchet, dt) => {
    const { rng } = ratchet;
    let left = dt;
    for (;;) {
      const rate = total[ratchet.site];
      const wait = -Math.log(1 - rng.uniform()) / rate;
      if (!(wait < left)) break;
      left -= wait;
      let pick = rng.uniform() * rate;
      const list = from[ratchet.site];
      let hop = list[list.length - 1];
      for (const candidate of list) {
        pick -= candidate.rate;
        if (pick < 0) {
          hop = candidate;
          break;
        }
      }
      ratchet.site = hop.to;
      ratchet.teeth += hop.turn;
      ratchet.heat1 += hop.heat1;
      ratchet.heat2 -= hop.heat2;
    }
    ratchet.time += dt;
  };
}

// ---------------------------------------------------------------------------
// Erasing a bit

/** Height of the barrier between the two wells, in kT, when it is fully raised. */
export const BARRIER = 12;
/** The widest the bead can go in the pictures and on the grid. */
const REACH = 2;

/**
 * Energy of the bead in kT: B(x⁴ − 2·barrier·x²) − tilt·x. The barrier setting
 * runs from 0 (a single well) to 1 (two wells at ±1, B apart in height).
 */
export function wellEnergy(x: number, barrier: number, tilt: number): number {
  const x2 = x * x;
  return BARRIER * (x2 * x2 - 2 * barrier * x2) - tilt * x;
}

const wellForce = (x: number, barrier: number, tilt: number) => -4 * BARRIER * x * (x * x - barrier) + tilt;

const ease = (s: number) => {
  const c = Math.min(1, Math.max(0, s));
  return c * c * (3 - 2 * c);
};

/** The standard protocol at a fraction s of the way through: lower the barrier, tilt, raise the barrier, untilt. */
export function eraseProtocol(s: number, tilt: number): { barrier: number; tilt: number; stage: 0 | 1 | 2 | 3 } {
  const down = ease(s / 0.25);
  const lean = ease((s - 0.25) / 0.25);
  const up = ease((s - 0.5) / 0.25);
  const back = ease((s - 0.75) / 0.25);
  return {
    barrier: 1 - down + up,
    tilt: tilt * (lean - back),
    stage: Math.min(3, Math.max(0, Math.floor(s * 4))) as 0 | 1 | 2 | 3,
  };
}

/** Beads in the well, jiggling at kT = 1 with mobility 1, and the work done on each. */
export interface Swarm {
  x: Float64Array;
  work: Float64Array;
  barrier: number;
  tilt: number;
  time: number;
  rng: Rng;
}

const SWARM_STEP = 0.001;

/** Beads in thermal equilibrium in the two wells: the bit is equally likely to be 0 or 1. */
export function createSwarm(n: number, seed: number): Swarm {
  const rng = makeRng(seed);
  const x = new Float64Array(n);
  const top = -wellEnergy(1, 1, 0);
  for (let i = 0; i < n; i++) {
    let at: number;
    do at = (2 * rng.uniform() - 1) * REACH;
    while (rng.uniform() > Math.exp(-wellEnergy(at, 1, 0) - top));
    x[i] = at;
  }
  return { x, work: new Float64Array(n), barrier: 1, tilt: 0, time: 0, rng };
}

/**
 * Change the well, which does work on each bead where it stands, then let the
 * beads move (the Euler–Maruyama rule).
 */
export function stepSwarm(swarm: Swarm, barrier: number, tilt: number, dt = SWARM_STEP): void {
  const { x, work, rng } = swarm;
  const kick = Math.sqrt(2 * dt);
  const changed = barrier !== swarm.barrier || tilt !== swarm.tilt;
  for (let i = 0; i < x.length; i++) {
    if (changed) work[i] += wellEnergy(x[i], barrier, tilt) - wellEnergy(x[i], swarm.barrier, swarm.tilt);
    x[i] += wellForce(x[i], barrier, tilt) * dt + kick * rng.gaussian();
  }
  swarm.barrier = barrier;
  swarm.tilt = tilt;
  swarm.time += dt;
}

/** Mean, standard error, and share of beads in the right-hand well. */
export function swarmSummary(swarm: Swarm): { mean: number; error: number; right: number } {
  const n = swarm.x.length;
  let sum = 0;
  let squares = 0;
  let right = 0;
  for (let i = 0; i < n; i++) {
    sum += swarm.work[i];
    squares += swarm.work[i] * swarm.work[i];
    if (swarm.x[i] > 0) right++;
  }
  const mean = sum / n;
  return { mean, error: n > 1 ? Math.sqrt(Math.max(0, squares / n - mean * mean) / (n - 1)) : 0, right: right / n };
}

/** The least work that leaves a fair bit equal to 1 with probability p, in kT. */
export const partialErasureBound = (p: number): number => Math.LN2 - binaryEntropy(p);

const CELLS = 100;

/**
 * The same erasure for the whole probability distribution at once, as a Markov
 * chain on a grid of positions: mean work and success rate without any scatter.
 * The distribution is relaxed by implicit steps, and the work in each step is
 * the change of the well averaged over the distributions before and after it.
 */
export function eraseExactly(duration: number, tilt: number, steps = 1600): { work: number; right: number } {
  const dx = (2 * REACH) / CELLS;
  const at = Array.from({ length: CELLS }, (_, i) => -REACH + (i + 0.5) * dx);
  const p = new Float64Array(CELLS);
  const u = new Float64Array(CELLS);
  let total = 0;
  for (let i = 0; i < CELLS; i++) {
    u[i] = wellEnergy(at[i], 1, 0);
    p[i] = Math.exp(-u[i] - BARRIER);
    total += p[i];
  }
  for (let i = 0; i < CELLS; i++) p[i] /= total;
  const change = new Float64Array(CELLS);
  const c = new Float64Array(CELLS);
  const d = new Float64Array(CELLS);
  const right = new Float64Array(CELLS);
  const left = new Float64Array(CELLS);
  const dt = duration / steps;
  let work = 0;
  for (let k = 1; k <= steps; k++) {
    const now = eraseProtocol(k / steps, tilt);
    for (let i = 0; i < CELLS; i++) {
      const next = wellEnergy(at[i], now.barrier, now.tilt);
      change[i] = next - u[i];
      work += 0.5 * p[i] * change[i];
      u[i] = next;
    }
    for (let i = 0; i + 1 < CELLS; i++) {
      const half = (u[i + 1] - u[i]) / 2;
      right[i] = Math.exp(-half) / (dx * dx);
      left[i + 1] = Math.exp(half) / (dx * dx);
    }
    // (1 − dt·R) p_new = p: a tridiagonal system.
    for (let i = 0; i < CELLS; i++) {
      const diagonal = 1 + dt * ((i + 1 < CELLS ? right[i] : 0) + (i > 0 ? left[i] : 0));
      const below = i > 0 ? -dt * right[i - 1] : 0;
      const above = i + 1 < CELLS ? -dt * left[i + 1] : 0;
      const m = diagonal - below * (i > 0 ? c[i - 1] : 0);
      c[i] = above / m;
      d[i] = (p[i] - below * (i > 0 ? d[i - 1] : 0)) / m;
    }
    p[CELLS - 1] = d[CELLS - 1];
    for (let i = CELLS - 2; i >= 0; i--) p[i] = d[i] - c[i] * p[i + 1];
    for (let i = 0; i < CELLS; i++) work += 0.5 * p[i] * change[i];
  }
  let share = 0;
  for (let i = CELLS / 2; i < CELLS; i++) share += p[i];
  return { work, right: share };
}

// ---------------------------------------------------------------------------
// Logic gates

export interface Gate {
  id: string;
  name: string;
  inputs: string[];
  outputs: string[];
  run: (bits: readonly number[]) => number[];
}

export const GATES: readonly Gate[] = [
  { id: 'not', name: 'NOT', inputs: ['a'], outputs: ['not a'], run: ([a]) => [1 - a] },
  { id: 'cnot', name: 'CNOT', inputs: ['a', 'b'], outputs: ['a', 'a xor b'], run: ([a, b]) => [a, a ^ b] },
  { id: 'copy', name: 'COPY onto a blank', inputs: ['a', 'blank'], outputs: ['a', 'copy of a'], run: ([a, b]) => [a, a ^ b] },
  { id: 'toffoli', name: 'Toffoli', inputs: ['a', 'b', 'c'], outputs: ['a', 'b', 'c xor ab'], run: ([a, b, c]) => [a, b, c ^ (a & b)] },
  { id: 'and', name: 'AND', inputs: ['a', 'b'], outputs: ['a and b'], run: ([a, b]) => [a & b] },
  { id: 'xor', name: 'XOR', inputs: ['a', 'b'], outputs: ['a xor b'], run: ([a, b]) => [a ^ b] },
  { id: 'erase', name: 'ERASE', inputs: ['a'], outputs: ['0'], run: () => [0] },
];

interface GateAccount {
  states: { input: number[]; output: number[]; probability: number }[];
  /** Entropy of the inputs and of the outputs, in nats. */
  before: number;
  after: number;
  /** Whether no two inputs that occur share an output. */
  reversible: boolean;
}

/** The accounts of a gate whose inputs are independent bits, each 1 with probability p (a blank is always 0). */
export function gateAccount(gate: Gate, p: number): GateAccount {
  const n = gate.inputs.length;
  const states: GateAccount['states'] = [];
  const outputs = new Map<string, { probability: number; count: number }>();
  let before = 0;
  for (let s = 0; s < 1 << n; s++) {
    const input = Array.from({ length: n }, (_, i) => (s >> (n - 1 - i)) & 1);
    let probability = 1;
    input.forEach((bit, i) => {
      const one = gate.inputs[i] === 'blank' ? 0 : p;
      probability *= bit ? one : 1 - one;
    });
    const possible = input.every((bit, i) => bit === 0 || gate.inputs[i] !== 'blank');
    if (!possible) continue;
    const output = gate.run(input);
    states.push({ input, output, probability });
    if (probability > 0) before -= probability * Math.log(probability);
    const key = output.join('');
    const entry = outputs.get(key) ?? { probability: 0, count: 0 };
    entry.probability += probability;
    entry.count++;
    outputs.set(key, entry);
  }
  let after = 0;
  let reversible = true;
  for (const { probability, count } of outputs.values()) {
    if (probability > 0) after -= probability * Math.log(probability);
    if (count > 1) reversible = false;
  }
  return { states, before, after, reversible };
}
