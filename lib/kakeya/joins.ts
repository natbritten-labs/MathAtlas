/**
 * Pál joins: moving a needle between two parallel lines while sweeping as little area as you like,
 * and the needle turned around inside a pair of Perron trees with their help.
 *
 * The needle is a unit segment from its tail to its head, head = tail + (cos φ, sin φ). To move it
 * from a line ℓ₁ to a parallel line ℓ₂ a distance d away: turn it about its tail by a small angle θ
 * onto a line m that crosses ℓ₂ a distance L further on, slide it along m until its head reaches
 * ℓ₂, turn it back by θ about its head, and slide it along ℓ₂ to where it is wanted. Sliding along
 * a line sweeps no area. Each turn sweeps a sector of radius 1 and angle θ, area θ/2, and the two
 * sectors lie on opposite sides of m, so the area swept is exactly θ, with sin θ = d/L. Going
 * further out (larger L) makes θ, and the area, as small as you like.
 */
import type { Point, Polygon } from './geometry';
import { type TreeCover, rotateAbout } from './besicovitch';

export interface Sector {
  centre: Point;
  radius: number;
  /** Start and end angles, radians; the sector is swept from `from` to `to`. */
  from: number;
  to: number;
}

export type Phase =
  | { kind: 'slide'; angle: number; from: Point; to: Point }
  | { kind: 'turn'; pivot: Point; about: 'tail' | 'head'; from: number; to: number };

export interface PalJoinPlan {
  /** The needle's direction on both lines. */
  phi: number;
  /** Signed distance from the first line to the second (positive: to the left of the needle). */
  d: number;
  /** The excursion actually used, at least max(1, |d|). */
  L: number;
  /** The turning angle. */
  theta: number;
  /** The two pivots: the tail's on ℓ₁ and the head's on ℓ₂. */
  P: Point;
  Q: Point;
  sectors: Sector[];
  /** Area swept: exactly θ (two sectors of θ/2), 0 when the lines coincide. */
  area: number;
  /** Distance travelled by the tail along the two slides and the excursion. */
  travel: number;
  phases: Phase[];
}

const unit = (a: number): Point => [Math.cos(a), Math.sin(a)];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const add = (a: Point, b: Point, s = 1): Point => [a[0] + s * b[0], a[1] + s * b[1]];
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Plan a Pál join for a needle pointing in direction φ, from tail position `start` to tail position
 * `target` on a parallel line, with excursion length L.
 */
export function palJoin(phi: number, start: Point, target: Point, L: number): PalJoinPlan {
  const u = unit(phi);
  const [rx, ry] = sub(target, start);
  const d = u[0] * ry - u[1] * rx;
  if (Math.abs(d) < 1e-12) {
    return {
      phi,
      d: 0,
      L: 0,
      theta: 0,
      P: start,
      Q: add(start, u),
      sectors: [],
      area: 0,
      travel: dist(start, target),
      phases: [{ kind: 'slide', angle: phi, from: start, to: target }],
    };
  }
  const len = Math.max(1, Math.abs(d), Number.isFinite(L) ? L : 1);
  const theta = Math.asin(Math.min(1, Math.abs(d) / len));
  const psi = phi + Math.sign(d) * theta;
  const P = start;
  const Q = add(P, unit(psi), len);
  const afterSlide = sub(Q, unit(psi));
  const landed = sub(Q, u);
  return {
    phi,
    d,
    L: len,
    theta,
    P,
    Q,
    sectors: [
      { centre: P, radius: 1, from: phi, to: psi },
      { centre: Q, radius: 1, from: psi + Math.PI, to: phi + Math.PI },
    ],
    area: theta,
    travel: len - 1 + dist(landed, target),
    phases: [
      { kind: 'turn', pivot: P, about: 'tail', from: phi, to: psi },
      { kind: 'slide', angle: psi, from: P, to: afterSlide },
      { kind: 'turn', pivot: Q, about: 'head', from: psi, to: phi },
      { kind: 'slide', angle: phi, from: landed, to: target },
    ],
  };
}

/** A sector as a convex polygon: its centre and `steps` + 1 points on the arc. */
export function sectorPolygon(s: Sector, steps = 24): Point[] {
  const n = Math.max(1, Math.min(2000, Math.floor(steps)));
  const pts: Point[] = [s.centre];
  const lo = Math.min(s.from, s.to);
  const hi = Math.max(s.from, s.to);
  for (let i = 0; i <= n; i++) {
    const t = lo + ((hi - lo) * i) / n;
    pts.push([s.centre[0] + s.radius * Math.cos(t), s.centre[1] + s.radius * Math.sin(t)]);
  }
  return pts;
}

const sectorArea = (s: Sector) => (s.radius * s.radius * Math.abs(s.to - s.from)) / 2;

/** The needle (tail, head) at fraction f ∈ [0, 1] through a phase. */
export function poseInPhase(p: Phase, f: number): [Point, Point] {
  const t = Math.max(0, Math.min(1, Number.isFinite(f) ? f : 0));
  if (p.kind === 'slide') {
    const tail: Point = [p.from[0] + t * (p.to[0] - p.from[0]), p.from[1] + t * (p.to[1] - p.from[1])];
    return [tail, add(tail, unit(p.angle))];
  }
  const a = p.from + t * (p.to - p.from);
  if (p.about === 'tail') return [p.pivot, add(p.pivot, unit(a))];
  return [sub(p.pivot, unit(a)), p.pivot];
}

/**
 * Timing for an animation: turns get a fixed share of the time each (so a tiny turn is still
 * visible) and slides share the rest in proportion to their length. Returns the cumulative end
 * time of each phase, scaled to [0, 1].
 */
export function phaseTimes(phases: readonly Phase[], turnWeight = 1, slideWeight = 1): number[] {
  let total = 0;
  const longest = Math.max(1e-9, ...phases.map((p) => (p.kind === 'slide' ? dist(p.from, p.to) : 0)));
  const w = phases.map((p) => {
    if (p.kind === 'turn') return Math.abs(p.to - p.from) > 1e-12 ? turnWeight : 0;
    const l = dist(p.from, p.to);
    // Long slides are compressed (square root) so short and long excursions both animate sensibly.
    return l > 1e-12 ? slideWeight * Math.sqrt(l / longest) : 0;
  });
  for (const x of w) total += x;
  let acc = 0;
  return w.map((x) => {
    acc += x;
    return total > 0 ? acc / total : 1;
  });
}

/** The needle at time s ∈ [0, 1] of a sequence of phases with the given end times. */
export function poseAt(phases: readonly Phase[], times: readonly number[], s: number): { pose: [Point, Point]; phase: number } {
  if (!phases.length) return { pose: [[0, 0], [1, 0]], phase: 0 };
  const t = Math.max(0, Math.min(1, Number.isFinite(s) ? s : 0));
  let i = 0;
  while (i < times.length - 1 && t > times[i]) i++;
  const t0 = i ? times[i - 1] : 0;
  const span = times[i] - t0;
  return { pose: poseInPhase(phases[i], span > 0 ? (t - t0) / span : 1), phase: i };
}

interface TreeMotion {
  phases: Phase[];
  /** Sectors swept by turning about each apex, inside the triangles. */
  turnSectors: Sector[];
  joins: PalJoinPlan[];
  /** Sum of the join areas (exact). */
  joinArea: number;
  /** Sum of the turning sectors' areas, counted with overlaps. */
  turnSectorTotal: number;
  /** Total angle turned. */
  turned: number;
  /** Bounding box of everywhere the needle goes, and its diagonal. */
  box: [number, number, number, number];
  diameter: number;
  /** Distance travelled by the tail. */
  travel: number;
}

interface Station {
  apex: Point;
  from: number;
  to: number;
}

/** The triangles of a two-tree cover in order of direction, with the range each one turns through. */
export function stations(cover: TreeCover): Station[] {
  const out: Station[] = [];
  cover.copies[0].forEach((t) => {
    const [[lx, ly], [rx, ry], [ax, ay]] = t;
    out.push({ apex: [ax, ay], from: Math.atan2(ay - ly, ax - lx), to: Math.atan2(ay - ry, ax - rx) });
  });
  const turn = cover.turns[1];
  cover.copies[0].forEach((t) => {
    const [[lx, ly], [rx, ry], [ax, ay]] = t;
    const r = rotateAbout([ax, ay], turn, cover.centre);
    out.push({
      apex: [r[0] + cover.shift[0], r[1] + cover.shift[1]],
      from: Math.atan2(ay - ly, ax - lx) + turn,
      to: Math.atan2(ay - ry, ax - rx) + turn,
    });
  });
  return out;
}

/**
 * Turn the needle through 180° inside a two-tree cover: in each triangle, turn it about the apex
 * (head at the apex) from one edge direction to the other, which keeps it inside the triangle; then
 * Pál-join it to the apex of the next triangle, whose range starts where this one ends. Every join
 * uses excursion length L.
 */
export function treeMotion(cover: TreeCover, L: number): TreeMotion {
  const st = stations(cover);
  const phases: Phase[] = [];
  const turnSectors: Sector[] = [];
  const joins: PalJoinPlan[] = [];
  let travel = 0;
  st.forEach((s, i) => {
    phases.push({ kind: 'turn', pivot: s.apex, about: 'head', from: s.from, to: s.to });
    turnSectors.push({ centre: s.apex, radius: 1, from: s.from + Math.PI, to: s.to + Math.PI });
    const next = st[i + 1];
    if (!next) return;
    const tail = sub(s.apex, unit(s.to));
    const target = sub(next.apex, unit(s.to));
    const j = palJoin(s.to, tail, target, L);
    joins.push(j);
    travel += j.travel;
    phases.push(...j.phases);
  });
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const grow = ([x, y]: Point) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  };
  for (const p of phases) {
    for (const f of [0, 0.5, 1]) {
      const [a, b] = poseInPhase(p, f);
      grow(a);
      grow(b);
    }
  }
  if (!Number.isFinite(x0)) {
    x0 = y0 = 0;
    x1 = y1 = 1;
  }
  return {
    phases,
    turnSectors,
    joins,
    joinArea: joins.reduce((s, j) => s + j.area, 0),
    turnSectorTotal: turnSectors.reduce((s, t) => s + sectorArea(t), 0),
    turned: st.length ? st[st.length - 1].to - st[0].from : 0,
    box: [x0, y0, x1, y1],
    diameter: Math.hypot(x1 - x0, y1 - y0),
    travel,
  };
}

/** Every sector the motion sweeps, as convex polygons, for an exact union area. */
export function motionPolygons(m: TreeMotion, steps = 6): Polygon[] {
  return [...m.turnSectors, ...m.joins.flatMap((j) => j.sectors)].map((s) => sectorPolygon(s, steps));
}

/** Total join area if every join with offset d uses excursion L: Σ arcsin(|d|/L). */
export function joinAreaAt(offsets: readonly number[], L: number): number {
  return offsets.reduce((s, d) => {
    const a = Math.abs(d);
    if (a < 1e-12) return s;
    return s + Math.asin(Math.min(1, a / Math.max(1, a, L)));
  }, 0);
}
