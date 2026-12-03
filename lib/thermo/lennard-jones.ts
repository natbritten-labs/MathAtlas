/**
 * Molecular dynamics of sticky discs in a plane: particles that repel at close
 * range and attract a little further out, with the Lennard-Jones potential.
 *
 * Units: the depth of the well ε, the diameter σ and the mass are 1, and k = 1,
 * so temperature is an energy. The potential is cut off at CUTOFF and tilted
 * slightly so that both it and the force go to zero there. Without attraction
 * only the repulsive part is kept (the Weeks–Chandler–Andersen potential).
 *
 * The integrator is velocity Verlet; with a thermostat it is the BAOAB
 * splitting of Langevin's equation, which is velocity Verlet when the friction
 * is zero. Constant pressure uses Monte Carlo changes of the box area.
 */

import { makeRng, type Rng } from '@/lib/mechanics/numerics';

export const CUTOFF = 3.5;
/** Distance of the minimum of the pair potential. */
export const R_MIN = 2 ** (1 / 6);
export const LJ_STEP = 0.005;
/** Two particles closer than this count as neighbours: between the first two shells. */
export const BOND = 1.5;
const SKIN = 0.5;
/** Closer than this the force is held constant, so that no accident can blow the simulation up. */
const CORE = 0.8;

const bare = (r: number) => 4 * (r ** -12 - r ** -6);
const bareForce = (r: number) => 24 * (2 * r ** -13 - r ** -7);
const U_CUT = bare(CUTOFF);
const F_CUT = bareForce(CUTOFF);
const U_CORE = bare(CORE);
const F_CORE = bareForce(CORE);

/** Pair energy at distance r. */
export function pairEnergy(r: number, attraction = true): number {
  if (r >= (attraction ? CUTOFF : R_MIN)) return 0;
  const u = r < CORE ? U_CORE + F_CORE * (CORE - r) : bare(r);
  return attraction ? u - U_CUT + (r - CUTOFF) * F_CUT : u + 1;
}

/** Pair force at distance r, positive when it pushes apart: minus the slope of `pairEnergy`. */
export function pairForce(r: number, attraction = true): number {
  if (r >= (attraction ? CUTOFF : R_MIN)) return 0;
  const f = r < CORE ? F_CORE : bareForce(r);
  return attraction ? f - F_CUT : f;
}

export interface LJ {
  n: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  fx: Float64Array;
  fy: Float64Array;
  width: number;
  height: number;
  /** Edges joined to each other (no walls), or a box with springy walls. */
  periodic: boolean;
  attraction: boolean;
  gravity: number;
  /** Bath temperature, and how strongly the particles feel the bath; 0 isolates them. */
  temperature: number;
  friction: number;
  /** A finger pushing particles away from a point. */
  finger: { x: number; y: number } | null;
  t: number;
  /** Energies of the last force evaluation. */
  pairSum: number;
  wallSum: number;
  fingerSum: number;
  /** Sum over pairs of r × force. */
  virial: number;
  /** Total force on the four walls at this moment. */
  wallForce: number;
  rng: Rng;
  /** Neighbour list. */
  pairs: Int32Array;
  pairCount: number;
  listX: Float64Array;
  listY: Float64Array;
  stale: boolean;
  /** Size of the proposed changes in ln(area), and how they have fared. */
  areaStep: number;
}

export interface LJOptions {
  positions: readonly [number, number][];
  width: number;
  height: number;
  periodic?: boolean;
  attraction?: boolean;
  gravity?: number;
  temperature: number;
  friction?: number;
  seed?: number;
}

const FINGER_RADIUS = 2.5;
const FINGER_PUSH = 6;

export function createLJ({ positions, width, height, periodic = true, attraction = true, gravity = 0, temperature, friction = 1, seed = 1 }: LJOptions): LJ {
  const n = positions.length;
  const rng = makeRng(seed);
  const sim: LJ = {
    n,
    x: Float64Array.from(positions, (p) => p[0]),
    y: Float64Array.from(positions, (p) => p[1]),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    fx: new Float64Array(n),
    fy: new Float64Array(n),
    width,
    height,
    periodic,
    attraction,
    gravity,
    temperature,
    friction,
    finger: null,
    t: 0,
    pairSum: 0,
    wallSum: 0,
    fingerSum: 0,
    virial: 0,
    wallForce: 0,
    rng,
    pairs: new Int32Array(64 * Math.max(1, n)),
    pairCount: 0,
    listX: new Float64Array(n),
    listY: new Float64Array(n),
    stale: true,
    areaStep: 0.02,
  };
  let px = 0;
  let py = 0;
  for (let i = 0; i < n; i++) {
    sim.vx[i] = Math.sqrt(temperature) * rng.gaussian();
    sim.vy[i] = Math.sqrt(temperature) * rng.gaussian();
    px += sim.vx[i];
    py += sim.vy[i];
  }
  for (let i = 0; i < n; i++) {
    sim.vx[i] -= px / n;
    sim.vy[i] -= py / n;
  }
  forces(sim);
  return sim;
}

/* ------------------------------------------------------- Starting arrangements */

/** The n points of a triangular lattice nearest the point (cx, cy): a round crystal. */
export function crystal(n: number, cx: number, cy: number, spacing = 1.115): [number, number][] {
  const reach = Math.ceil(Math.sqrt(n)) + 3;
  const points: [number, number][] = [];
  for (let j = -reach; j <= reach; j++) {
    for (let i = -reach; i <= reach; i++) points.push([(i + j / 2) * spacing, j * spacing * Math.sqrt(0.75)]);
  }
  points.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
  return points.slice(0, n).map(([x, y]): [number, number] => [cx + x, cy + y]);
}

/** A perfect crystal that fills a periodic box: 2 × cols × rows particles. */
export function filledCrystal(cols: number, rows: number, spacing = 1.115): { positions: [number, number][]; width: number; height: number } {
  const h = spacing * Math.sqrt(3);
  const positions: [number, number][] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      positions.push([(i + 0.25) * spacing, (j + 0.25) * h], [(i + 0.75) * spacing, (j + 0.75) * h]);
    }
  }
  return { positions, width: cols * spacing, height: rows * h };
}

/**
 * Particles scattered at random at least one diameter apart, or fewer of them if
 * they will not fit. A margin of 0 is for a periodic box, whose edges meet.
 */
export function scattered(n: number, width: number, height: number, seed = 1, margin = 1): [number, number][] {
  const rng = makeRng(seed);
  const points: [number, number][] = [];
  for (let tries = 0; points.length < n && tries < 200 * n; tries++) {
    const x = margin + rng.uniform() * (width - 2 * margin);
    const y = margin + rng.uniform() * (height - 2 * margin);
    const clear = points.every(([a, b]) => {
      let dx = Math.abs(a - x);
      let dy = Math.abs(b - y);
      if (margin === 0) {
        dx = Math.min(dx, width - dx);
        dy = Math.min(dy, height - dy);
      }
      return dx * dx + dy * dy > 1;
    });
    if (clear) points.push([x, y]);
  }
  return points;
}

/* ---------------------------------------------------------------------- Forces */

function buildList(sim: LJ): void {
  const { n, x, y, width, height, periodic } = sim;
  if (periodic) {
    for (let i = 0; i < n; i++) {
      x[i] -= width * Math.floor(x[i] / width);
      y[i] -= height * Math.floor(y[i] / height);
    }
  }
  const reach = (sim.attraction ? CUTOFF : R_MIN) + SKIN;
  const reach2 = reach * reach;
  const cols = Math.max(1, Math.min(200, Math.floor(width / reach)));
  const rows = Math.max(1, Math.min(200, Math.floor(height / reach)));
  sim.pairCount = 0;
  const add = (i: number, j: number) => {
    let dx = x[i] - x[j];
    let dy = y[i] - y[j];
    if (periodic) {
      dx -= width * Math.round(dx / width);
      dy -= height * Math.round(dy / height);
    }
    if (dx * dx + dy * dy > reach2) return;
    if (2 * sim.pairCount + 2 > sim.pairs.length) {
      const bigger = new Int32Array(2 * sim.pairs.length);
      bigger.set(sim.pairs);
      sim.pairs = bigger;
    }
    sim.pairs[2 * sim.pairCount] = i;
    sim.pairs[2 * sim.pairCount + 1] = j;
    sim.pairCount++;
  };
  if (cols < 3 || rows < 3) {
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) add(i, j);
  } else {
    const head = new Int32Array(cols * rows).fill(-1);
    const next = new Int32Array(n);
    const col = (v: number) => Math.max(0, Math.min(cols - 1, Math.floor((v / width) * cols)));
    const row = (v: number) => Math.max(0, Math.min(rows - 1, Math.floor((v / height) * rows)));
    for (let i = 0; i < n; i++) {
      const c = row(y[i]) * cols + col(x[i]);
      next[i] = head[c];
      head[c] = i;
    }
    for (let b = 0; b < rows; b++) {
      for (let a = 0; a < cols; a++) {
        const here = b * cols + a;
        for (let i = head[here]; i >= 0; i = next[i]) {
          for (let j = next[i]; j >= 0; j = next[j]) add(i, j);
          for (let k = 0; k < 4; k++) {
            let aa = a + (k < 3 ? k - 1 : 1);
            let bb = b + (k < 3 ? 1 : 0);
            if (periodic) {
              aa = (aa + cols) % cols;
              bb %= rows;
            } else if (aa < 0 || aa >= cols || bb >= rows) continue;
            for (let j = head[bb * cols + aa]; j >= 0; j = next[j]) add(i, j);
          }
        }
      }
    }
  }
  sim.listX.set(x);
  sim.listY.set(y);
  sim.stale = false;
}

function listIsOld(sim: LJ): boolean {
  if (sim.stale) return true;
  const limit = (SKIN / 2) ** 2;
  for (let i = 0; i < sim.n; i++) {
    const dx = sim.x[i] - sim.listX[i];
    const dy = sim.y[i] - sim.listY[i];
    if (dx * dx + dy * dy > limit) return true;
  }
  return false;
}

/** Recompute every force, and the energies and virial that go with them. */
export function forces(sim: LJ): void {
  if (listIsOld(sim)) buildList(sim);
  const { n, x, y, fx, fy, width, height, periodic, attraction } = sim;
  fx.fill(0);
  fy.fill(-sim.gravity);
  const rc2 = (attraction ? CUTOFF : R_MIN) ** 2;
  const fShift = attraction ? F_CUT : 0;
  const uShift = attraction ? -U_CUT - CUTOFF * F_CUT : 1;
  let pairSum = 0;
  let virial = 0;
  const count = 2 * sim.pairCount;
  const pairs = sim.pairs;
  for (let k = 0; k < count; k += 2) {
    const i = pairs[k];
    const j = pairs[k + 1];
    let dx = x[i] - x[j];
    let dy = y[i] - y[j];
    if (periodic) {
      if (dx > width / 2) dx -= width;
      else if (dx < -width / 2) dx += width;
      if (dy > height / 2) dy -= height;
      else if (dy < -height / 2) dy += height;
    }
    const r2 = dx * dx + dy * dy;
    if (r2 >= rc2) continue;
    const r = Math.sqrt(r2);
    let f: number;
    if (r < CORE) {
      f = F_CORE - fShift;
      pairSum += U_CORE + F_CORE * (CORE - r) + uShift + r * fShift;
      if (r < 1e-9) continue;
    } else {
      const s6 = 1 / (r2 * r2 * r2);
      f = (24 * s6 * (2 * s6 - 1)) / r - fShift;
      pairSum += 4 * s6 * (s6 - 1) + uShift + r * fShift;
    }
    virial += r * f;
    const gx = (f / r) * dx;
    const gy = (f / r) * dy;
    fx[i] += gx;
    fy[i] += gy;
    fx[j] -= gx;
    fy[j] -= gy;
  }
  sim.pairSum = pairSum;
  sim.virial = virial;

  let wallSum = 0;
  let wallForce = 0;
  if (!periodic) {
    for (let i = 0; i < n; i++) {
      // Close to a wall only: each wall repels like a fixed particle at its own depth.
      if (x[i] < R_MIN) {
        const f = pairForce(Math.max(0, x[i]), false);
        fx[i] += f;
        wallForce += f;
        wallSum += pairEnergy(x[i], false);
      } else if (width - x[i] < R_MIN) {
        const f = pairForce(Math.max(0, width - x[i]), false);
        fx[i] -= f;
        wallForce += f;
        wallSum += pairEnergy(width - x[i], false);
      }
      if (y[i] < R_MIN) {
        const f = pairForce(Math.max(0, y[i]), false);
        fy[i] += f;
        wallForce += f;
        wallSum += pairEnergy(y[i], false);
      } else if (height - y[i] < R_MIN) {
        const f = pairForce(Math.max(0, height - y[i]), false);
        fy[i] -= f;
        wallForce += f;
        wallSum += pairEnergy(height - y[i], false);
      }
    }
  }
  sim.wallSum = wallSum;
  sim.wallForce = wallForce;

  let fingerSum = 0;
  if (sim.finger) {
    for (let i = 0; i < n; i++) {
      const dx = x[i] - sim.finger.x;
      const dy = y[i] - sim.finger.y;
      const r = Math.hypot(dx, dy);
      if (r >= FINGER_RADIUS || r < 1e-9) continue;
      fx[i] += (FINGER_PUSH * dx) / r;
      fy[i] += (FINGER_PUSH * dy) / r;
      fingerSum += FINGER_PUSH * (FINGER_RADIUS - r);
    }
  }
  sim.fingerSum = fingerSum;
}

/** Advance by `steps` time steps. */
export function stepLJ(sim: LJ, steps = 1, dt = LJ_STEP): void {
  const { n, x, y, vx, vy, fx, fy, rng } = sim;
  const keep = Math.exp(-sim.friction * dt);
  const kick = Math.sqrt(Math.max(0, sim.temperature) * (1 - keep * keep));
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n; i++) {
      vx[i] += 0.5 * dt * fx[i];
      vy[i] += 0.5 * dt * fy[i];
      x[i] += 0.5 * dt * vx[i];
      y[i] += 0.5 * dt * vy[i];
      if (sim.friction > 0) {
        vx[i] = keep * vx[i] + kick * rng.gaussian();
        vy[i] = keep * vy[i] + kick * rng.gaussian();
      }
      x[i] += 0.5 * dt * vx[i];
      y[i] += 0.5 * dt * vy[i];
    }
    forces(sim);
    for (let i = 0; i < n; i++) {
      vx[i] += 0.5 * dt * fx[i];
      vy[i] += 0.5 * dt * fy[i];
    }
    sim.t += dt;
  }
}

/** Move the right-hand wall of a walled box. Move it slowly: the particles have to get out of its way. */
export function setWidth(sim: LJ, width: number): void {
  sim.width = width;
  sim.stale = true;
}

/** Turn the attraction on or off. */
export function setAttraction(sim: LJ, on: boolean): void {
  if (sim.attraction === on) return;
  sim.attraction = on;
  sim.stale = true;
  forces(sim);
}

/**
 * One attempt to change the area of a periodic box at the given pressure,
 * accepted with the probability that makes the box sample constant pressure.
 * Returns whether it was accepted.
 */
export function areaMove(sim: LJ, pressure: number, maxArea = Infinity): boolean {
  const { n, x, y, fx, fy } = sim;
  const grow = sim.areaStep * (2 * sim.rng.uniform() - 1);
  const s = Math.exp(grow / 2);
  const area = sim.width * sim.height;
  if (area * s * s > maxArea || Math.min(sim.width, sim.height) * s < 2 * CUTOFF) return false;
  const before = { U: sim.pairSum, virial: sim.virial, x: x.slice(), y: y.slice(), fx: fx.slice(), fy: fy.slice() };
  const scale = (by: number) => {
    for (let i = 0; i < n; i++) {
      x[i] *= by;
      y[i] *= by;
    }
    sim.width *= by;
    sim.height *= by;
    sim.stale = true;
  };
  scale(s);
  forces(sim);
  const cost = sim.pairSum - before.U + pressure * area * (s * s - 1) - (n + 1) * sim.temperature * grow;
  const accepted = cost <= 0 || sim.rng.uniform() < Math.exp(-cost / Math.max(1e-6, sim.temperature));
  if (!accepted) {
    scale(1 / s);
    x.set(before.x);
    y.set(before.y);
    fx.set(before.fx);
    fy.set(before.fy);
    sim.pairSum = before.U;
    sim.virial = before.virial;
  }
  sim.areaStep = Math.min(0.2, Math.max(0.002, sim.areaStep * (accepted ? 1.03 : 0.98)));
  return accepted;
}

/* ---------------------------------------------------------------- Measurements */

export function kinetic(sim: LJ): number {
  let k = 0;
  for (let i = 0; i < sim.n; i++) k += sim.vx[i] ** 2 + sim.vy[i] ** 2;
  return k / 2;
}

/** Average kinetic energy per particle, which in the plane is kT. */
export function ljTemperature(sim: LJ): number {
  return sim.n ? kinetic(sim) / sim.n : 0;
}

/** Everything: motion, pairs, walls, finger and height. */
export function totalEnergy(sim: LJ): number {
  let e = kinetic(sim) + sim.pairSum + sim.wallSum + sim.fingerSum;
  if (sim.gravity) for (let i = 0; i < sim.n; i++) e += sim.gravity * sim.y[i];
  return e;
}

/** Pressure from the virial in a periodic box: (N kT + ½ Σ r·f)/A, with the temperature measured from the motion. */
export function virialPressure(sim: LJ): number {
  return (kinetic(sim) + sim.virial / 2) / (sim.width * sim.height);
}

/** How far from the line where a wall is drawn the particles are turned back: about a diameter. */
const WALL_GAP = 1;

/** Push on the walls at this moment, per unit length of the wall that particles can reach. */
export function wallPressure(sim: LJ): number {
  return sim.wallForce / (2 * (sim.width + sim.height - 4 * WALL_GAP));
}

export interface LocalOrder {
  /** Neighbours within BOND. */
  neighbours: Int32Array;
  /** Size of the sixfold bond order |ψ₆| of each particle: 1 for a perfect hexagon of neighbours. */
  order: Float64Array;
  /** |average of ψ₆| over every particle: how far they all agree about the direction of the hexagons. */
  global: number;
  /** Fraction with exactly six neighbours in a good hexagon. */
  hexagons: number;
  /** Size of the largest cluster, and how many clusters of two or more there are. */
  largest: number;
  clusters: number;
  /** Cluster label of each particle. */
  cluster: Int32Array;
}

const HEXAGON = 0.75;

/** Whether a particle sits in a crystal-like surrounding. */
export function isHexagon(o: LocalOrder, i: number): boolean {
  return o.neighbours[i] === 6 && o.order[i] > HEXAGON;
}

/** Neighbours, sixfold order and clusters. */
export function localOrder(sim: LJ): LocalOrder {
  const { n, x, y, width, height, periodic } = sim;
  // The neighbour list reaches as far as BOND only with the attraction on; without it, look at every pair.
  const neighbours = new Int32Array(n);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i: number) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const visit = (i: number, j: number) => {
    let dx = x[i] - x[j];
    let dy = y[i] - y[j];
    if (periodic) {
      dx -= width * Math.round(dx / width);
      dy -= height * Math.round(dy / height);
    }
    const r2 = dx * dx + dy * dy;
    if (r2 > BOND * BOND || r2 === 0) return;
    // e^{6iθ} is unchanged by a half turn, so both ends of the bond add the same.
    const c = dx / Math.sqrt(r2);
    const s = dy / Math.sqrt(r2);
    const c2 = c * c - s * s;
    const s2 = 2 * c * s;
    const c6 = c2 ** 3 - 3 * c2 * s2 * s2;
    const s6 = 3 * c2 * c2 * s2 - s2 ** 3;
    neighbours[i]++;
    neighbours[j]++;
    re[i] += c6;
    re[j] += c6;
    im[i] += s6;
    im[j] += s6;
    const a = find(i);
    const b = find(j);
    if (a !== b) parent[a] = b;
  };
  if (sim.attraction) for (let k = 0; k < sim.pairCount; k++) visit(sim.pairs[2 * k], sim.pairs[2 * k + 1]);
  else for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) visit(i, j);

  const order = new Float64Array(n);
  let sumRe = 0;
  let sumIm = 0;
  let hexagons = 0;
  const size = new Int32Array(n);
  const cluster = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const m = Math.max(1, neighbours[i]);
    order[i] = Math.hypot(re[i], im[i]) / m;
    sumRe += re[i] / m;
    sumIm += im[i] / m;
    if (neighbours[i] === 6 && order[i] > HEXAGON) hexagons++;
    cluster[i] = find(i);
    size[cluster[i]]++;
  }
  let largest = 0;
  let clusters = 0;
  for (let i = 0; i < n; i++) {
    if (size[i] > largest) largest = size[i];
    if (size[i] > 1) clusters++;
  }
  const all = Math.max(1, n);
  return { neighbours, order, global: Math.hypot(sumRe, sumIm) / all, hexagons: hexagons / all, largest, clusters, cluster };
}

/** Counts of pair distances, gathered over many snapshots. */
export interface Distances {
  reach: number;
  counts: Float64Array;
  /** The same for particles scattered evenly over the box. */
  even: Float64Array;
  snapshots: number;
}

export function createDistances(reach = 5, bins = 100): Distances {
  return { reach, counts: new Float64Array(bins), even: new Float64Array(bins), snapshots: 0 };
}

/** Let old snapshots fade, so that the picture follows a changing system. */
export function fadeDistances(d: Distances, keep: number): void {
  for (let b = 0; b < d.counts.length; b++) {
    d.counts[b] *= keep;
    d.even[b] *= keep;
  }
  d.snapshots *= keep;
}

/**
 * Average overlap of a w × h rectangle with a copy of itself moved a distance
 * r in a random direction: wh − 2r(w + h)/π + r²/π, for r up to the shorter side.
 */
export function rectangleOverlap(w: number, h: number, r: number): number {
  return w * h - (2 * r * (w + h)) / Math.PI + (r * r) / Math.PI;
}

export function addDistances(d: Distances, sim: LJ): void {
  const { n, x, y, width, height, periodic } = sim;
  const bins = d.counts.length;
  const reach2 = d.reach * d.reach;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      let dx = x[i] - x[j];
      let dy = y[i] - y[j];
      if (periodic) {
        dx -= width * Math.round(dx / width);
        dy -= height * Math.round(dy / height);
      }
      const r2 = dx * dx + dy * dy;
      if (r2 < reach2) d.counts[Math.floor((Math.sqrt(r2) / d.reach) * bins)]++;
    }
  }
  const area = width * height;
  for (let b = 0; b < bins; b++) {
    const r0 = (b * d.reach) / bins;
    const r1 = ((b + 1) * d.reach) / bins;
    const mid = (r0 + r1) / 2;
    const room = periodic ? area : Math.max(0, rectangleOverlap(width, height, mid));
    d.even[b] += ((n * (n - 1)) / 2) * ((Math.PI * (r1 * r1 - r0 * r0) * room) / (area * area));
  }
  d.snapshots++;
}

/** The radial distribution function: density at distance r from a particle over the average density of the box. */
export function radial(d: Distances): [number, number][] {
  const bins = d.counts.length;
  return Array.from({ length: bins }, (_, b): [number, number] => [((b + 0.5) * d.reach) / bins, d.even[b] > 0 ? d.counts[b] / d.even[b] : 0]);
}

/** The same compared with the average density within `reach` of a particle, so that a drop in a big box can be read too. */
export function localRadial(d: Distances): [number, number][] {
  let counts = 0;
  let even = 0;
  for (let b = 0; b < d.counts.length; b++) {
    counts += d.counts[b];
    even += d.even[b];
  }
  const scale = counts > 0 ? even / counts : 0;
  return radial(d).map(([r, g]): [number, number] => [r, g * scale]);
}

/**
 * How far a set of particles is from round: the ratio of the longer to the
 * shorter principal axis, from its spread about its centre. 1 is round.
 */
export function elongation(xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  const n = xs.length;
  if (n < 3) return 1;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i] / n;
    my += ys[i] / n;
  }
  let a = 0;
  let b = 0;
  let c = 0;
  for (let i = 0; i < n; i++) {
    a += (xs[i] - mx) ** 2 / n;
    b += (ys[i] - my) ** 2 / n;
    c += ((xs[i] - mx) * (ys[i] - my)) / n;
  }
  const mean = (a + b) / 2;
  const half = Math.hypot((a - b) / 2, c);
  return Math.sqrt((mean + half) / Math.max(1e-9, mean - half));
}

/** Width of the blur that turns particles into a smooth density, and the density at the outline: half the liquid's. */
const BLUR = 1.2;
const HALF_DENSITY = 0.4;
const CELL = 0.4;

/**
 * Length of the outline of a set of particles, inner edges included, over that
 * of a circle of the same area: 1 is round. The outline is where a blurred
 * density falls to half that of the liquid, and its length is found by counting
 * how often it crosses the lines of a fine grid in four directions (Cauchy and
 * Crofton's formula, good to 5% whichever way the edge runs).
 */
export function outlineExcess(xs: ArrayLike<number>, ys: ArrayLike<number>): number {
  const n = xs.length;
  if (n < 3) return NaN;
  const pad = 3 * BLUR;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, xs[i]);
    x1 = Math.max(x1, xs[i]);
    y0 = Math.min(y0, ys[i]);
    y1 = Math.max(y1, ys[i]);
  }
  const cols = Math.ceil((x1 - x0 + 2 * pad) / CELL) + 2;
  const rows = Math.ceil((y1 - y0 + 2 * pad) / CELL) + 2;
  if (cols * rows > 400_000) return NaN;
  const density = new Float64Array(cols * rows);
  const reach = Math.floor(pad / CELL);
  const height = 1 / (2 * Math.PI * BLUR * BLUR);
  for (let i = 0; i < n; i++) {
    const px = (xs[i] - x0 + pad) / CELL + 1;
    const py = (ys[i] - y0 + pad) / CELL + 1;
    const a = Math.round(px);
    const b = Math.round(py);
    for (let v = Math.max(0, b - reach); v <= Math.min(rows - 1, b + reach); v++) {
      for (let u = Math.max(0, a - reach); u <= Math.min(cols - 1, a + reach); u++) {
        const r2 = ((u - px) ** 2 + (v - py) ** 2) * CELL * CELL;
        density[v * cols + u] += height * Math.exp(-r2 / (2 * BLUR * BLUR));
      }
    }
  }
  let area = 0;
  let crossings = 0;
  const inside = (u: number, v: number) => density[v * cols + u] > HALF_DENSITY;
  for (let v = 0; v < rows - 1; v++) {
    for (let u = 1; u < cols - 1; u++) {
      const here = inside(u, v);
      if (here) area++;
      if (inside(u + 1, v) !== here) crossings++;
      if (inside(u, v + 1) !== here) crossings++;
      if (inside(u + 1, v + 1) !== here) crossings += Math.SQRT1_2;
      if (inside(u - 1, v + 1) !== here) crossings += Math.SQRT1_2;
    }
  }
  return area ? ((Math.PI / 8) * crossings) / Math.sqrt(4 * Math.PI * area) : NaN;
}

/* ------------------------------------------------ Warming and cooling at constant pressure */

export interface RampPoint {
  T: number;
  /** Heat content per particle: energy plus pressure times area. */
  heat: number;
  density: number;
  hexagons: number;
}

export interface Ramp {
  sim: LJ;
  pressure: number;
  low: number;
  high: number;
  /** Time steps in each direction. */
  steps: number;
  done: number;
  up: RampPoint[];
  down: RampPoint[];
  sums: { heat: number; density: number; T: number; n: number };
}

/** Steps between changes of area, and how many points each direction is averaged into. */
const BLOCK = 10;
export const RAMP_POINTS = 80;
const MAX_AREA = 2e4;

export function createRamp(pressure: number, low: number, high: number, steps: number, seed: number): Ramp {
  const sim = createLJ({ ...filledCrystal(12, 7), temperature: low, friction: 1, seed });
  // Let the crystal find its own spacing before the heating starts.
  for (let i = 0; i < 60; i++) {
    stepLJ(sim, BLOCK);
    areaMove(sim, pressure, MAX_AREA);
  }
  return { sim, pressure, low, high, steps, done: 0, up: [], down: [], sums: { heat: 0, density: 0, T: 0, n: 0 } };
}

/** The bath's temperature after so many steps. */
export function rampTemperature(r: Ramp): number {
  const u = r.done / r.steps;
  return u <= 1 ? r.low + (r.high - r.low) * u : r.high - (r.high - r.low) * Math.min(1, u - 1);
}

/** Advance one block; false when the sample has been warmed and cooled again. */
export function rampBlock(r: Ramp): boolean {
  if (r.done >= 2 * r.steps) return false;
  const { sim, sums } = r;
  sim.temperature = rampTemperature(r);
  stepLJ(sim, BLOCK);
  areaMove(sim, r.pressure, MAX_AREA);
  const area = sim.width * sim.height;
  sums.heat += (sim.pairSum + kinetic(sim) + r.pressure * area) / sim.n;
  sums.density += sim.n / area;
  sums.T += sim.temperature;
  sums.n++;
  r.done += BLOCK;
  const leg = r.done <= r.steps ? r.up : r.down;
  const along = r.done <= r.steps ? r.done : r.done - r.steps;
  if (along >= ((leg.length + 1) * r.steps) / RAMP_POINTS || along === r.steps) {
    leg.push({ T: sums.T / sums.n, heat: sums.heat / sums.n, density: sums.density / sums.n, hexagons: localOrder(sim).hexagons });
    r.sums = { heat: 0, density: 0, T: 0, n: 0 };
  }
  return r.done < 2 * r.steps;
}

/** Energy per particle of the perfect crystal at rest, at the spacing it prefers. */
export function crystalEnergy(): number {
  let best = Infinity;
  for (let a = 1.08; a <= 1.16; a += 0.002) {
    let u = 0;
    for (let j = -5; j <= 5; j++) {
      for (let i = -8; i <= 8; i++) {
        if (i || j) u += pairEnergy(a * Math.hypot(i + j / 2, j * Math.sqrt(0.75))) / 2;
      }
    }
    best = Math.min(best, u);
  }
  return best;
}
