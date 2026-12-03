/**
 * Set-ups for the DNA topology lab: a covalently closed minicircle, a knotted
 * circle and a pair of linked circles, plus the strand passage performed by a
 * type II topoisomerase and the invariants used to watch it work.
 */

import { analyzeCurve, DiagramError } from './planarDiagram';
import { alexanderPolynomial } from './seifert';
import { linkingNumber, resampleClosed, writhe } from './ribbon';
import { createRod, loopPoints, type Rod } from './rodSim';

/** Bead spacing of the coarse model. */
const BOND = 2;
/** Helical turns of relaxed DNA per unit length (≈ 10.5 bp per turn). */
export const TURNS_PER_LENGTH = 30 / 96;

function ring(count: number, center: number[], axisA: number[], axisB: number[], wobble = 0): number[][] {
  const R = (count * BOND) / (2 * Math.PI);
  return Array.from({ length: count }, (_, i) => {
    const t = (2 * Math.PI * i) / count;
    const r = R * (1 + wobble * Math.cos(2 * t + 0.6));
    const c = Math.cos(t) * r;
    const s = Math.sin(t) * r;
    const lift = wobble * R * Math.sin(2 * t);
    const n = [
      axisA[1] * axisB[2] - axisA[2] * axisB[1],
      axisA[2] * axisB[0] - axisA[0] * axisB[2],
      axisA[0] * axisB[1] - axisA[1] * axisB[0],
    ];
    return [0, 1, 2].map((k) => center[k] + c * axisA[k] + s * axisB[k] + lift * n[k]);
  });
}

/**
 * A 96-unit minicircle (about 30 helical turns, so roughly 315 bp) with the
 * given excess linking number. A slight chiral wobble lets it buckle.
 */
export function makePlasmid(dLk: number): Rod {
  return createRod([{ points: ring(48, [0, 0, 0], [1, 0, 0], [0, 1, 0], 0.12), dLk }], BOND);
}

/** A nicked circle tied in a trefoil. */
export function makeTrefoil(): Rod {
  const n = 72;
  const raw = Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const r = 1 + 0.55 * Math.cos(3 * t);
    return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.55 * Math.sin(3 * t)];
  });
  let length = 0;
  for (let i = 0; i < n; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % n];
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const k = (n * BOND) / length;
  return createRod([{ points: raw.map((p) => p.map((x) => x * k)), dLk: null }], BOND);
}

/** Two nicked circles linked once, like sister chromosomes after replication. */
export function makeCatenane(): Rod {
  const count = 40;
  const R = (count * BOND) / (2 * Math.PI);
  return createRod(
    [
      // Hooked like two links of a chain, overlapping by a little more than the DNA's width.
      { points: ring(count, [-(R - 1.6), 0, 0], [1, 0, 0], [0, 1, 0]), dLk: null },
      { points: ring(count, [R - 1.6, 0, 0], [1, 0, 0], [0, 0, 1]), dLk: null },
    ],
    BOND,
  );
}

// ---------------------------------------------------------------------------
// Invariants
// ---------------------------------------------------------------------------

/** Smooth version of a loop (Catmull–Rom through the beads). */
export function smoothLoop(rod: Rod, loop: number, factor: number): Float64Array {
  return resampleClosed(loopPoints(rod, loop), rod.loops[loop].count, factor);
}

const VIEW_DIRECTIONS: number[][] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 1, 0],
  [0.577, 0.577, 0.577],
  [0.577, -0.577, 0.577],
  [-0.577, 0.577, 0.577],
  [0.31, 0.12, 0.94],
  [0.8, 0.5, 0.33],
];

/**
 * Knot type of a closed curve, through its Alexander polynomial in the
 * projection (among a few directions) with the fewest crossings.
 */
export function knotInvariant(points: Float64Array): { alexander: number[]; crossings: number } | null {
  const count = points.length / 3;
  let best: { alexander: number[]; crossings: number } | null = null;
  for (const dir of VIEW_DIRECTIONS) {
    const l = Math.hypot(dir[0], dir[1], dir[2]);
    const w = dir.map((x) => x / l);
    const helper = Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const dot = helper[0] * w[0] + helper[1] * w[1] + helper[2] * w[2];
    const u0 = helper.map((x, i) => x - dot * w[i]);
    const ul = Math.hypot(u0[0], u0[1], u0[2]);
    const u = u0.map((x) => x / ul);
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const pts = [];
    const heights = [];
    for (let i = 0; i < count; i++) {
      const x = points[3 * i];
      const y = points[3 * i + 1];
      const z = points[3 * i + 2];
      pts.push({ x: x * u[0] + y * u[1] + z * u[2], y: x * v[0] + y * v[1] + z * v[2] });
      heights.push(x * w[0] + y * w[1] + z * w[2]);
    }
    try {
      const d = analyzeCurve({ points: pts, heights });
      if (!best || d.crossings.length < best.crossings) {
        best = { alexander: alexanderPolynomial(d.oriented), crossings: d.crossings.length };
      }
    } catch (e) {
      if (!(e instanceof DiagramError)) throw e;
    }
  }
  return best;
}

/** Linking number of two loops (Gauss integral on the smoothed curves). */
export function loopLinking(rod: Rod, a: number, b: number): number {
  return linkingNumber(smoothLoop(rod, a, 2), smoothLoop(rod, b, 2));
}

/** Writhe of a loop, measured on its smoothed curve. */
export function loopWrithe(rod: Rod, loop: number): number {
  return writhe(smoothLoop(rod, loop, 3));
}

// ---------------------------------------------------------------------------
// Strand passage
// ---------------------------------------------------------------------------

export interface Passage {
  /** Bead indices (global) at the middle of the gate segment G, which is cut. */
  gate: number;
  /** Bead index at the middle of the transported segment T. */
  transported: number;
  /** Beads moved, with weights. */
  moved: { bead: number; weight: number }[];
  /** Displacement taking T through G to the far side. */
  shift: [number, number, number];
}

/** Candidate juxtapositions: pairs of beads close in space but far apart along the DNA. */
function juxtapositions(rod: Rod, between: 'same' | 'different', limit: number) {
  const P = rod.pos;
  const out: { i: number; j: number; d: number }[] = [];
  rod.loops.forEach((la, ia) => {
    rod.loops.forEach((lb, ib) => {
      if (ib < ia || (between === 'same') !== (ia === ib)) return;
      for (let a = 0; a < la.count; a++) {
        for (let b = ia === ib ? a + 1 : 0; b < lb.count; b++) {
          if (ia === ib) {
            const sep = Math.min(b - a, la.count - (b - a));
            if (sep < 6) continue;
          }
          const i = la.start + a;
          const j = lb.start + b;
          const d = Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]);
          if (d < limit) out.push({ i, j, d });
        }
      }
    });
  });
  out.sort((x, y) => x.d - y.d);
  // Keep one candidate per neighbourhood.
  const picked: typeof out = [];
  for (const c of out) {
    if (picked.every((p) => Math.abs(p.i - c.i) > 3 || Math.abs(p.j - c.j) > 3)) picked.push(c);
  }
  return picked;
}

function loopOfBead(rod: Rod, bead: number) {
  return rod.loops.findIndex((l) => bead >= l.start && bead < l.start + l.count);
}

/** Plans passing segment j through segment i (j ends up mirrored through i). */
function planFor(rod: Rod, i: number, j: number): Passage {
  const P = rod.pos;
  const shift: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) shift[c] = 2 * (P[3 * i + c] - P[3 * j + c]);
  const loop = rod.loops[loopOfBead(rod, j)];
  const local = j - loop.start;
  // A longer stretch of T moves when it has further to go, so it bends gently.
  const sigma = Math.max(1.6, Math.hypot(...shift) / 5);
  const reachBeads = Math.min(Math.floor(loop.count / 4), Math.ceil(2.5 * sigma));
  const moved: Passage['moved'] = [];
  for (let k = -reachBeads; k <= reachBeads; k++) {
    const bead = loop.start + ((local + k + loop.count) % loop.count);
    moved.push({ bead, weight: Math.exp(-(k * k) / (2 * sigma * sigma)) });
  }
  return { gate: i, transported: j, moved, shift };
}

/** Moves the transported segment a fraction f of the way through the gate, from saved positions. */
export function applyPassage(rod: Rod, base: Float64Array, plan: Passage, f: number) {
  rod.pos.set(base);
  for (const { bead, weight } of plan.moved) {
    for (let c = 0; c < 3; c++) rod.pos[3 * bead + c] += f * weight * plan.shift[c];
  }
}

/**
 * Chooses where a type II topoisomerase acts. For a single circle it tries
 * the closest juxtapositions and, if asked, prefers one whose passage unties
 * the knot; for two circles it passes one circle through the other.
 */
export function planStrandPassage(
  rod: Rod,
  goal: 'any' | 'unknot' | 'unlink',
  reach = 4.5,
): Passage | null {
  const between = goal === 'unlink' ? 'different' : 'same';
  const candidates = juxtapositions(rod, between, reach).slice(0, 6);
  if (candidates.length === 0) return null;
  if (goal !== 'unknot') return planFor(rod, candidates[0].i, candidates[0].j);
  const base = rod.pos.slice();
  for (const c of candidates) {
    const plan = planFor(rod, c.i, c.j);
    applyPassage(rod, base, plan, 1);
    const inv = knotInvariant(smoothLoop(rod, 0, 2));
    rod.pos.set(base);
    if (inv && inv.alexander.length === 1) return plan;
  }
  return planFor(rod, candidates[0].i, candidates[0].j);
}
