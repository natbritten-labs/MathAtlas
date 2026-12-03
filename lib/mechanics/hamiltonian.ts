/**
 * Phase space for the "Phase Space and Hamilton's Equations" lesson:
 * Hamilton's equations for any H(q, p), phase portraits (level curves, fixed
 * points and their types), blobs of initial conditions and Liouville's
 * theorem, the cat map and its exact recurrence, and four integrators
 * compared on the same Hamiltonian systems.
 *
 * Conventions: q is a position (m) or an angle (rad), p the momentum that
 * goes with it (kg·m/s, or kg·m²/s for an angle). Friction is ṗ = −∂H/∂q − γp
 * with γ in s⁻¹, so phase-space area shrinks as e^(−γt).
 */
import { type Derivative, G_EARTH } from './integrators';
import { findRoot } from './numerics';
import { agm } from './oscillators';
import { orbitElements } from './orbits';

const TWO_PI = 2 * Math.PI;

// ---------------------------------------------------------------------------
// Hamilton's equations
// ---------------------------------------------------------------------------

export type Hamiltonian = (q: number, p: number) => number;

/** Fourth-order central difference of f at x with spacing d. */
function difference(f: (x: number) => number, x: number, d: number): number {
  return (8 * (f(x + d) - f(x - d)) - (f(x + 2 * d) - f(x - 2 * d))) / (12 * d);
}

/** (∂H/∂q, ∂H/∂p) by central differences. */
export function gradient(H: Hamiltonian, q: number, p: number, d = 1e-3): [number, number] {
  return [difference((x) => H(x, p), q, d), difference((x) => H(q, x), p, d)];
}

/** Hamilton's equations q̇ = ∂H/∂p, ṗ = −∂H/∂q (− γp with friction) for the state [q, p]. */
export function hamiltonEquations(H: Hamiltonian, gamma = 0): Derivative {
  return (_t, y, out) => {
    const [hq, hp] = gradient(H, y[0], y[1]);
    out[0] = hp;
    out[1] = -hq - gamma * y[1];
  };
}

/** The 2 × 2 matrix of derivatives of a map of the plane, [∂Q/∂q, ∂Q/∂p, ∂P/∂q, ∂P/∂p], by differencing. */
export function planeJacobian(
  map: (q: number, p: number) => [number, number],
  q: number,
  p: number,
  d = 2e-3,
): [number, number, number, number] {
  const column = (dq: number, dp: number): [number, number] => {
    const at = (s: number) => map(q + s * dq, p + s * dp);
    const a = at(1);
    const b = at(-1);
    const c = at(2);
    const e = at(-2);
    return [(8 * (a[0] - b[0]) - (c[0] - e[0])) / (12 * d), (8 * (a[1] - b[1]) - (c[1] - e[1])) / (12 * d)];
  };
  const [qq, pq] = column(d, 0);
  const [qp, pp] = column(0, d);
  return [qq, qp, pq, pp];
}

export type FixedPointType = 'centre' | 'saddle' | 'spiral' | 'node';

/**
 * Type of a fixed point of the flow, from the eigenvalues of its Jacobian:
 * purely imaginary → centre, real of opposite signs → saddle, complex with
 * negative real part → spiral (an attractor), real and negative → node.
 */
export function fixedPointType(
  H: Hamiltonian,
  q: number,
  p = 0,
  gamma = 0,
): { type: FixedPointType; trace: number; determinant: number; eigenvalues: { re: number; im: number }[] } {
  const f = hamiltonEquations(H, gamma);
  const out = [0, 0];
  const [a, b, c, d] = planeJacobian(
    (x, y) => {
      f(0, [x, y], out);
      return [out[0], out[1]];
    },
    q,
    p,
  );
  const trace = a + d;
  const determinant = a * d - b * c;
  const disc = (trace * trace) / 4 - determinant;
  const root = Math.sqrt(Math.abs(disc));
  const eigenvalues =
    disc >= 0
      ? [
          { re: trace / 2 + root, im: 0 },
          { re: trace / 2 - root, im: 0 },
        ]
      : [
          { re: trace / 2, im: root },
          { re: trace / 2, im: -root },
        ];
  const type: FixedPointType =
    determinant < 0 ? 'saddle' : disc >= 0 ? 'node' : Math.abs(trace) < 1e-6 ? 'centre' : 'spiral';
  return { type, trace, determinant, eigenvalues };
}

// ---------------------------------------------------------------------------
// One-dimensional systems: H = p²/2M + V(q)
// ---------------------------------------------------------------------------

export interface System {
  /** M in the kinetic energy p²/2M: a mass (kg), or a moment of inertia (kg·m²) for an angle. */
  inertia: number;
  potential: (q: number) => number;
  /** −V′(q). */
  force: (q: number) => number;
  /** V″(q). */
  curvature: (q: number) => number;
  /** q is an angle: q and q + 2π are the same place. */
  periodic?: boolean;
  /** There is a hard floor at q = 0, where p reverses (an elastic bounce); the force is constant above it. */
  floor?: boolean;
}

export function springSystem(k: number, m: number): System {
  return { inertia: m, potential: (q) => 0.5 * k * q * q, force: (q) => -k * q, curvature: () => k };
}

/** A point mass on a rigid massless rod; V is measured from the lowest point. */
export function pendulumSystem(m: number, l: number, g = G_EARTH): System {
  const a = m * g * l;
  return {
    inertia: m * l * l,
    potential: (q) => a * (1 - Math.cos(q)),
    force: (q) => -a * Math.sin(q),
    curvature: (q) => a * Math.cos(q),
    periodic: true,
  };
}

/** V = barrier·((q/a)² − 1)²: valleys at ±a, a hump of height `barrier` between them. */
export function doubleWellSystem(barrier: number, a: number, m: number): System {
  return {
    inertia: m,
    potential: (q) => barrier * ((q / a) ** 2 - 1) ** 2,
    force: (q) => ((-4 * barrier * q) / (a * a)) * ((q / a) ** 2 - 1),
    curvature: (q) => ((4 * barrier) / (a * a)) * (3 * (q / a) ** 2 - 1),
  };
}

/** A ball above a floor at q = 0, bouncing without loss. */
export function ballSystem(m: number, g = G_EARTH): System {
  return { inertia: m, potential: (q) => m * g * q, force: () => -m * g, curvature: () => 0, floor: true };
}

/** A smooth hill V = height·exp(−(q/width)²). */
export function hillSystem(height: number, width: number, m: number): System {
  const bump = (q: number) => height * Math.exp(-((q / width) ** 2));
  return {
    inertia: m,
    potential: bump,
    force: (q) => ((2 * q) / (width * width)) * bump(q),
    curvature: (q) => bump(q) * ((4 * q * q) / width ** 4 - 2 / (width * width)),
  };
}

export function hamiltonianOf(system: System): Hamiltonian {
  return (q, p) => (p * p) / (2 * system.inertia) + system.potential(q);
}

export interface State {
  q: number;
  p: number;
}

/** Free fall with drag from (q, p) for a time t, in closed form. */
function fall(system: System, q: number, p: number, t: number, gamma: number): [number, number] {
  const m = system.inertia;
  const f = system.force(q);
  if (gamma < 1e-9) return [q + (p * t + (f * t * t) / 2) / m, p + f * t];
  const decay = -Math.expm1(-gamma * t);
  return [q + ((p - f / gamma) * (decay / gamma) + (f / gamma) * t) / m, p + (f / gamma - p) * decay];
}

/** Advance a ball over a floor, finding each bounce; exact up to rounding. */
function stepBall(system: System, s: State, h: number, gamma: number): void {
  let left = h;
  for (let bounce = 0; bounce < 60; bounce++) {
    const { q, p } = s;
    const f = system.force(q);
    if (q <= 0 && p <= 0) {
      if ((p * p) / (2 * system.inertia) < -f * 1e-5) break; // lower than a hundredth of a millimetre: at rest
      s.p = -p;
      continue;
    }
    const [q1, p1] = fall(system, q, p, left, gamma);
    if (q1 >= 0) {
      s.q = q1;
      s.p = p1;
      return;
    }
    // The floor is met between the top of this flight and the end of the step.
    const top = p <= 0 ? 0 : gamma < 1e-9 ? -p / f : Math.log1p((-gamma * p) / f) / gamma;
    const hit = findRoot((t) => fall(system, q, p, t, gamma)[0], Math.min(top, left), left, 1e-14);
    s.p = Math.abs(fall(system, q, p, hit, gamma)[1]);
    s.q = 0;
    left -= hit;
  }
  s.q = 0;
  s.p = 0;
}

/**
 * One time step (h may be negative). Without friction: leapfrog, which is
 * exactly area-preserving and exactly reversible. With friction: classical
 * Runge–Kutta. A ball over a floor is advanced in closed form.
 */
export function stepState(system: System, s: State, h: number, gamma = 0): void {
  if (system.floor) return stepBall(system, s, h, gamma);
  const { inertia: M, force } = system;
  if (gamma === 0) {
    const half = s.p + (h / 2) * force(s.q);
    s.q += (h * half) / M;
    s.p = half + (h / 2) * force(s.q);
    return;
  }
  const { q, p } = s;
  const q1 = p / M;
  const p1 = force(q) - gamma * p;
  const q2 = (p + (h / 2) * p1) / M;
  const p2 = force(q + (h / 2) * q1) - gamma * (p + (h / 2) * p1);
  const q3 = (p + (h / 2) * p2) / M;
  const p3 = force(q + (h / 2) * q2) - gamma * (p + (h / 2) * p2);
  const q4 = (p + h * p3) / M;
  const p4 = force(q + h * q3) - gamma * (p + h * p3);
  s.q = q + (h / 6) * (q1 + 2 * q2 + 2 * q3 + q4);
  s.p = p + (h / 6) * (p1 + 2 * p2 + 2 * p3 + p4);
}

/** The flow map: where (q, p) is after n steps of h. */
export function flow(system: System, q: number, p: number, h: number, n: number, gamma = 0): [number, number] {
  const s = { q, p };
  for (let i = 0; i < n; i++) stepState(system, s, h, gamma);
  return [s.q, s.p];
}

/** An angle brought into (−π, π]; other coordinates are returned as they are. */
export function place(system: System, q: number): number {
  return system.periodic ? q - TWO_PI * Math.ceil((q - Math.PI) / TWO_PI) : q;
}

/** Fixed points (q, 0) with lo ≤ q ≤ hi: where the force vanishes. */
export function fixedPoints(system: System, lo: number, hi: number, samples = 1000): number[] {
  if (system.floor) return [];
  const out: number[] = [];
  const dq = (hi - lo) / samples;
  // Offset by an irrational fraction so that no sample lands on a root.
  for (let i = -1; i <= samples; i++) {
    const a = lo + (i + 0.3819660113) * dq;
    const b = a + dq;
    if (system.force(a) * system.force(b) < 0) {
      const root = findRoot(system.force, a, b, 1e-14);
      // A force that fades to nothing far from a hill is not a fixed point.
      if (root >= lo - 1e-9 && root <= hi + 1e-9) out.push(Math.abs(root) < 1e-12 ? 0 : root);
    }
  }
  return out;
}

/** The energy of the separatrix: that of the highest unstable fixed point in [lo, hi], or NaN. */
export function separatrixEnergy(system: System, lo: number, hi: number): number {
  const tops = fixedPoints(system, lo, hi).filter((q) => system.curvature(q) < 0);
  return tops.length ? Math.max(...tops.map(system.potential)) : NaN;
}

/** Where a particle at q with energy E next turns round in the given direction; null if it never does within `reach`. */
function turningPoint(system: System, q: number, E: number, direction: 1 | -1, reach: number): number | null {
  const f = (x: number) => system.potential(x) - E;
  const n = 800;
  let a = q;
  for (let i = 1; i <= n; i++) {
    const b = q + (direction * reach * i) / n;
    if (system.floor && b <= 0) return 0;
    if (f(b) > 0) return f(a) >= 0 ? a : findRoot(f, a, b, 1e-13);
    a = b;
  }
  return null;
}

/**
 * Period of the orbit through (q, p) by quadrature of dt = M dq/p, with the
 * turning points' inverse square roots substituted away. Infinity if the
 * motion is unbounded, NaN if the state is at rest at a fixed point.
 */
export function orbitPeriod(system: System, q: number, p: number, reach = TWO_PI, n = 2000): number {
  const M = system.inertia;
  const E = hamiltonianOf(system)(q, p);
  const speed = (x: number) => Math.sqrt(Math.max(0, (2 / M) * (E - system.potential(x))));
  if (p === 0 && Math.abs(system.force(q)) < 1e-12) return NaN;
  const left = turningPoint(system, q, E, -1, reach);
  const right = turningPoint(system, q, E, 1, reach);
  if (left === null || right === null) {
    if (!system.periodic) return Infinity;
    let t = 0;
    for (let i = 0; i < n; i++) t += TWO_PI / n / speed(((i + 0.5) / n) * TWO_PI);
    return t;
  }
  const mid = (left + right) / 2;
  const half = (right - left) / 2;
  if (half < 1e-9) return NaN;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const phi = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI;
    t += ((Math.PI / n) * half * Math.cos(phi)) / speed(mid + half * Math.sin(phi));
  }
  return 2 * t;
}

/**
 * Exact period of a pendulum at energy E (from the lowest point): a full
 * swing below the separatrix energy 2mgl, one revolution above it. The
 * elliptic integral is evaluated with the arithmetic–geometric mean.
 */
export function pendulumPeriodAtEnergy(m: number, l: number, g: number, E: number): number {
  const k2 = E / (2 * m * g * l);
  if (Math.abs(k2 - 1) < 1e-14) return Infinity;
  const base = Math.sqrt(l / g);
  // K(k) = π / (2 AGM(1, √(1 − k²))).
  if (k2 < 1) return (TWO_PI * base) / agm(1, Math.sqrt(1 - k2));
  return (Math.PI * base) / (Math.sqrt(k2) * agm(1, Math.sqrt(1 - 1 / k2)));
}

/** A stopwatch for a running state: feed it every step and it times successive laps. */
export interface LapTimer {
  q: number;
  p: number;
  t: number;
  mark: number;
  /** Time spent in the watched region since the last mark, and in the last whole lap. */
  inside: number;
  lap: number;
  lapInside: number;
}

export function newLapTimer(): LapTimer {
  return { q: NaN, p: NaN, t: 0, mark: NaN, inside: 0, lap: NaN, lapInside: NaN };
}

/**
 * A lap ends when the motion turns back from its furthest q (p falls through
 * 0), or when a rotating pendulum passes its lowest point.
 */
export function tickLapTimer(timer: LapTimer, system: System, t: number, s: State, inside = false): boolean {
  let done = false;
  let crossing = t;
  const { q, p } = timer;
  if (p > 0 && s.p <= 0) {
    done = true;
    crossing = timer.t + ((t - timer.t) * p) / (p - s.p);
  } else if (system.periodic && p * s.p > 0) {
    const a = Math.floor(q / TWO_PI);
    const b = Math.floor(s.q / TWO_PI);
    if (a !== b && Number.isFinite(q)) {
      done = true;
      const edge = Math.max(a, b) * TWO_PI;
      // A swing through the bottom also crosses it, so only count it when the pendulum is going right over.
      if (hamiltonianOf(system)(s.q, s.p) <= system.potential(Math.PI)) done = false;
      else crossing = timer.t + ((t - timer.t) * (edge - q)) / (s.q - q);
    }
  }
  if (inside && Number.isFinite(timer.q)) timer.inside += t - timer.t;
  if (done) {
    const complete = Number.isFinite(timer.mark);
    if (complete) {
      timer.lap = crossing - timer.mark;
      timer.lapInside = timer.inside;
    }
    timer.mark = crossing;
    timer.inside = 0;
    done = complete;
  }
  timer.q = s.q;
  timer.p = s.p;
  timer.t = t;
  return done;
}

/** Join segments (x₀, y₀, x₁, y₁, …) that share ends, to within (ex, ey), into polylines x₀, y₀, x₁, y₁, x₂, …. */
function joinSegments(segments: readonly number[], ex: number, ey: number): number[][] {
  const key = (i: number) => `${Math.round(segments[i] / ex)},${Math.round(segments[i + 1] / ey)}`;
  const at = new Map<string, number[]>();
  for (let i = 0; i < segments.length; i += 2) {
    const k = key(i);
    const list = at.get(k);
    if (list) list.push(i);
    else at.set(k, [i]);
  }
  const used = new Uint8Array(segments.length / 4);
  const otherEnd = (i: number) => (i % 4 === 0 ? i + 2 : i - 2);
  /** Follow unused segments from the point at index i, adding each new point. */
  const follow = (i: number, add: (x: number, y: number) => void) => {
    let here = i;
    for (;;) {
      const next = at.get(key(here))?.find((j) => !used[j >> 2]);
      if (next === undefined) return;
      used[next >> 2] = 1;
      here = otherEnd(next);
      add(segments[here], segments[here + 1]);
    }
  };
  const out: number[][] = [];
  for (let s = 0; s < used.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const forward: number[] = [segments[4 * s], segments[4 * s + 1], segments[4 * s + 2], segments[4 * s + 3]];
    follow(4 * s + 2, (x, y) => forward.push(x, y));
    const backward: number[] = [];
    follow(4 * s, (x, y) => backward.push(y, x));
    out.push([...backward.reverse(), ...forward]);
  }
  return out;
}

/**
 * Level curves f(x, y) = level by marching squares on an nx × ny grid: for
 * each level a list of polylines x₀, y₀, x₁, y₁, ….
 */
export function levelCurves(
  f: (x: number, y: number) => number,
  x: [number, number],
  y: [number, number],
  nx: number,
  ny: number,
  levels: readonly number[],
): number[][][] {
  const dx = (x[1] - x[0]) / nx;
  const dy = (y[1] - y[0]) / ny;
  const grid = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) grid[j * (nx + 1) + i] = f(x[0] + i * dx, y[0] + j * dy);
  return levels.map((level) => {
    const out: number[] = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = grid[j * (nx + 1) + i] - level;
        const b = grid[j * (nx + 1) + i + 1] - level;
        const c = grid[(j + 1) * (nx + 1) + i + 1] - level;
        const d = grid[(j + 1) * (nx + 1) + i] - level;
        if (a > 0 === b > 0 && b > 0 === c > 0 && c > 0 === d > 0) continue;
        const x0 = x[0] + i * dx;
        const y0 = y[0] + j * dy;
        const pts: number[] = [];
        if (a > 0 !== b > 0) pts.push(x0 + (dx * a) / (a - b), y0);
        if (b > 0 !== c > 0) pts.push(x0 + dx, y0 + (dy * b) / (b - c));
        if (c > 0 !== d > 0) pts.push(x0 + (dx * d) / (d - c), y0 + dy);
        if (d > 0 !== a > 0) pts.push(x0, y0 + (dy * a) / (a - d));
        out.push(pts[0], pts[1], pts[2], pts[3]);
        if (pts.length === 8) out.push(pts[4], pts[5], pts[6], pts[7]);
      }
    }
    return joinSegments(out, dx * 1e-6, dy * 1e-6);
  });
}

// ---------------------------------------------------------------------------
// Blobs of initial conditions and Liouville's theorem
// ---------------------------------------------------------------------------

/**
 * A closed polygon of states carried by the flow. Each vertex remembers where
 * it started, so a new vertex can be put on the original edge and run forward
 * exactly, and the refined polygon is always the image of the original one.
 */
export interface Blob {
  q0: number[];
  p0: number[];
  q: number[];
  p: number[];
  /** Net number of time steps taken (negative steps undo positive ones). */
  steps: number;
  /** Area of the original polygon. */
  area0: number;
}

/** Area of a closed polygon by the shoelace formula, unsigned. */
export function polygonArea(x: ArrayLike<number>, y: ArrayLike<number>): number {
  const n = x.length;
  let s = 0;
  // Measure from the first vertex to keep the products small.
  for (let i = 0, j = n - 1; i < n; j = i++) s += (x[j] - x[0]) * (y[i] - y[0]) - (x[i] - x[0]) * (y[j] - y[0]);
  return Math.abs(s) / 2;
}

/** Length of a closed polygon's boundary, with q and p measured in the given units. */
export function polygonLength(x: ArrayLike<number>, y: ArrayLike<number>, unitX: number, unitY: number): number {
  const n = x.length;
  let s = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) s += Math.hypot((x[i] - x[j]) / unitX, (y[i] - y[j]) / unitY);
  return s;
}

export function makeBlob(points: readonly (readonly [number, number])[]): Blob {
  const q = points.map((pt) => pt[0]);
  const p = points.map((pt) => pt[1]);
  return { q0: q.slice(), p0: p.slice(), q, p, steps: 0, area0: polygonArea(q, p) };
}

export type BlobShape = 'disc' | 'square' | 'strip';

/** Outline of a standard shape centred on (q, p), with half-widths rq and rp. */
export function blobOutline(shape: BlobShape, q: number, p: number, rq: number, rp: number, n = 240): [number, number][] {
  if (shape === 'disc') {
    return Array.from({ length: n }, (_, i) => {
      const a = (TWO_PI * i) / n;
      return [q + rq * Math.cos(a), p + rp * Math.sin(a)] as [number, number];
    });
  }
  const [a, b] = shape === 'square' ? [0.85, 0.85] : [0.12, 1.6];
  const corners = [
    [-a, -b],
    [a, -b],
    [a, b],
    [-a, b],
  ];
  const side = Math.ceil(n / 4);
  const out: [number, number][] = [];
  for (let c = 0; c < 4; c++) {
    const [x0, y0] = corners[c];
    const [x1, y1] = corners[(c + 1) % 4];
    for (let i = 0; i < side; i++) {
      const f = i / side;
      out.push([q + rq * (x0 + f * (x1 - x0)), p + rp * (y0 + f * (y1 - y0))]);
    }
  }
  return out;
}

/** Carry every vertex n steps forward (or back, for negative n). */
export function advanceBlob(blob: Blob, system: System, h: number, n: number, gamma = 0): void {
  const s = { q: 0, p: 0 };
  const signed = n < 0 ? -h : h;
  const count = Math.abs(n);
  for (let i = 0; i < blob.q.length; i++) {
    s.q = blob.q[i];
    s.p = blob.p[i];
    for (let k = 0; k < count; k++) stepState(system, s, signed, gamma);
    blob.q[i] = s.q;
    blob.p[i] = s.p;
  }
  blob.steps += n;
}

export interface Refinement {
  /** Vertices added. */
  added: number;
  /** Some edge is still too long because the vertex limit, or the budget for this call, ran out. */
  more: boolean;
  /** Some edge cannot be divided: its ends started closer together than the arithmetic can tell apart. */
  exhausted: boolean;
}

/**
 * Add vertices where the polygon has stretched: any edge longer than
 * `maxEdge` (with q in units of unitQ and p of unitP) gets a new vertex at
 * the middle of its original edge, run forward from the start. At most
 * `budget` vertices are added per call, and `limit` in all.
 */
export function refineBlob(
  blob: Blob,
  system: System,
  h: number,
  unitQ: number,
  unitP: number,
  maxEdge: number,
  { gamma = 0, budget = Infinity, limit = 8000 }: { gamma?: number; budget?: number; limit?: number } = {},
): Refinement {
  const n = blob.q.length;
  const out: Pick<Blob, 'q0' | 'p0' | 'q' | 'p'> = { q0: [], p0: [], q: [], p: [] };
  const result: Refinement = { added: 0, more: false, exhausted: false };
  const signed = blob.steps < 0 ? -h : h;
  const steps = Math.abs(blob.steps);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    out.q0.push(blob.q0[i]);
    out.p0.push(blob.p0[i]);
    out.q.push(blob.q[i]);
    out.p.push(blob.p[i]);
    const length = Math.hypot((blob.q[j] - blob.q[i]) / unitQ, (blob.p[j] - blob.p[i]) / unitP);
    if (length <= maxEdge) continue;
    if (result.added >= budget || n + result.added >= limit) {
      result.more = true;
      continue;
    }
    const started = Math.hypot((blob.q0[j] - blob.q0[i]) / unitQ, (blob.p0[j] - blob.p0[i]) / unitP);
    if (started < 1e-13) {
      result.exhausted = true;
      continue;
    }
    const q0 = (blob.q0[i] + blob.q0[j]) / 2;
    const p0 = (blob.p0[i] + blob.p0[j]) / 2;
    const [q, p] = flow(system, q0, p0, signed, steps, gamma);
    out.q0.push(q0);
    out.p0.push(p0);
    out.q.push(q);
    out.p.push(p);
    result.added++;
    if (length > 2 * maxEdge) result.more = true;
  }
  if (result.added) Object.assign(blob, out);
  return result;
}

/** The furthest any vertex is from where it started. */
export function blobReturnError(blob: Blob, unitQ = 1, unitP = 1): number {
  let worst = 0;
  for (let i = 0; i < blob.q.length; i++) {
    worst = Math.max(worst, Math.hypot((blob.q[i] - blob.q0[i]) / unitQ, (blob.p[i] - blob.p0[i]) / unitP));
  }
  return worst;
}

export interface Grid {
  qLo: number;
  qHi: number;
  nq: number;
  pLo: number;
  pHi: number;
  np: number;
}

/**
 * Coarse-graining: which cells of a grid the filled polygon touches (1) or
 * misses (0). A cell counts if the boundary passes through it or its centre is
 * inside. With `period`, q is wrapped into the grid, which must span it.
 */
export function cellsTouched(q: readonly number[], p: readonly number[], grid: Grid, period = 0): { cells: Uint8Array; count: number } {
  const { qLo, qHi, nq, pLo, pHi, np } = grid;
  const dq = (qHi - qLo) / nq;
  const dp = (pHi - pLo) / np;
  const cells = new Uint8Array(nq * np);
  const n = q.length;
  const crossings: number[][] = Array.from({ length: np }, () => []);
  const mark = (x: number, y: number) => {
    let i = Math.floor((x - qLo) / dq);
    const j = Math.floor((y - pLo) / dp);
    if (period) i = ((i % nq) + nq) % nq;
    if (i >= 0 && i < nq && j >= 0 && j < np) cells[j * nq + i] = 1;
  };
  for (let a = n - 1, b = 0; b < n; a = b++) {
    const ex = q[b] - q[a];
    const ey = p[b] - p[a];
    const pieces = Math.max(1, Math.ceil(3 * Math.max(Math.abs(ex) / dq, Math.abs(ey) / dp)));
    for (let k = 0; k < pieces; k++) mark(q[a] + (ex * k) / pieces, p[a] + (ey * k) / pieces);
    const from = Math.max(0, Math.ceil((Math.min(p[a], p[b]) - pLo) / dp - 0.5));
    const to = Math.min(np - 1, Math.floor((Math.max(p[a], p[b]) - pLo) / dp - 0.5));
    for (let j = from; j <= to; j++) {
      const y = pLo + (j + 0.5) * dp;
      if (p[a] <= y !== p[b] <= y) crossings[j].push(q[a] + (ex * (y - p[a])) / ey);
    }
  }
  for (let j = 0; j < np; j++) {
    const xs = crossings[j].sort((u, v) => u - v);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const first = Math.ceil((xs[k] - qLo) / dq - 0.5);
      const last = Math.floor((xs[k + 1] - qLo) / dq - 0.5);
      for (let i = first; i <= last; i++) {
        const c = period ? ((i % nq) + nq) % nq : i;
        if (c >= 0 && c < nq) cells[j * nq + c] = 1;
      }
    }
  }
  let count = 0;
  for (const c of cells) count += c;
  return { cells, count };
}

// ---------------------------------------------------------------------------
// Recurrence: the cat map on an N × N grid
// ---------------------------------------------------------------------------

/** The cat map (x, y) → (2x + y, x + y) mod N, applied to a picture stored row by row. */
export function catMap<T extends Uint8Array | Uint32Array>(image: T, n: number): T {
  const out = image.slice() as T;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) out[((x + y) % n) * n + ((2 * x + y) % n)] = image[y * n + x];
  }
  return out;
}

/** Number of steps after which the cat map on an N × N grid is the identity, by iterating its matrix mod N. */
export function catMapPeriod(n: number): number {
  if (n === 1) return 1;
  let [a, b, c, d] = [2 % n, 1 % n, 1 % n, 1 % n];
  for (let k = 1; k <= 6 * n; k++) {
    if (a === 1 % n && b === 0 && c === 0 && d === 1 % n) return k;
    [a, b, c, d] = [(2 * a + c) % n, (2 * b + d) % n, (a + c) % n, (b + d) % n];
  }
  return NaN;
}

/** Fraction of the cells of two pictures that differ. */
export function mismatch(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let wrong = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) wrong++;
  return wrong / a.length;
}

// ---------------------------------------------------------------------------
// Four integrators on the same Hamiltonian
// ---------------------------------------------------------------------------

export type Method = 'euler' | 'rk4' | 'symplectic' | 'leapfrog';

export const METHODS: readonly Method[] = ['euler', 'rk4', 'symplectic', 'leapfrog'];

/** How many times each method evaluates the force per step (leapfrog reuses the last one). */
export const FORCE_EVALUATIONS: Record<Method, number> = { euler: 1, rk4: 4, symplectic: 1, leapfrog: 1 };

/** H = |p|²/2M + V(q) with any number of coordinates; a state is [q…, p…]. */
export interface Problem {
  dof: number;
  inertia: number;
  potential: (q: ArrayLike<number>) => number;
  /** −∇V, written into out. */
  force: (q: ArrayLike<number>, out: Float64Array) => void;
}

export function problemOf(system: System): Problem {
  return {
    dof: 1,
    inertia: system.inertia,
    potential: (q) => system.potential(q[0]),
    force: (q, out) => {
      out[0] = system.force(q[0]);
    },
  };
}

/** A planet of unit mass round a fixed sun, in two dimensions. */
export function planetProblem(gm: number): Problem {
  return {
    dof: 2,
    inertia: 1,
    potential: (q) => -gm / Math.sqrt(q[0] * q[0] + q[1] * q[1]),
    force: (q, out) => {
      const r2 = q[0] * q[0] + q[1] * q[1];
      const f = -gm / (r2 * Math.sqrt(r2));
      out[0] = f * q[0];
      out[1] = f * q[1];
    },
  };
}

export function problemEnergy(problem: Problem, y: ArrayLike<number>): number {
  let k = 0;
  for (let i = 0; i < problem.dof; i++) k += y[problem.dof + i] ** 2;
  return k / (2 * problem.inertia) + problem.potential(y);
}

/**
 * Take n steps of size h in place. The four methods are the ones in
 * `integrators.ts`, written without allocating so that millions of periods
 * are affordable.
 */
export function advance(problem: Problem, method: Method, y: Float64Array, h: number, n: number): void {
  const d = problem.dof;
  const M = problem.inertia;
  const { force } = problem;
  const f = new Float64Array(d);
  if (method === 'euler') {
    for (let s = 0; s < n; s++) {
      force(y, f);
      for (let i = 0; i < d; i++) {
        y[i] += (h / M) * y[d + i];
        y[d + i] += h * f[i];
      }
    }
  } else if (method === 'symplectic') {
    for (let s = 0; s < n; s++) {
      force(y, f);
      for (let i = 0; i < d; i++) {
        y[d + i] += h * f[i];
        y[i] += (h / M) * y[d + i];
      }
    }
  } else if (method === 'leapfrog') {
    force(y, f);
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < d; i++) {
        y[d + i] += (h / 2) * f[i];
        y[i] += (h / M) * y[d + i];
      }
      force(y, f);
      for (let i = 0; i < d; i++) y[d + i] += (h / 2) * f[i];
    }
  } else {
    const sumQ = new Float64Array(d);
    const sumP = new Float64Array(d);
    const q = new Float64Array(d);
    const p = new Float64Array(d);
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < d; i++) {
        q[i] = y[i];
        p[i] = y[d + i];
        sumQ[i] = 0;
        sumP[i] = 0;
      }
      for (let stage = 0; stage < 4; stage++) {
        force(q, f);
        const weight = stage === 0 || stage === 3 ? 1 : 2;
        const ahead = stage < 2 ? h / 2 : h;
        for (let i = 0; i < d; i++) {
          const kq = p[i] / M;
          sumQ[i] += weight * kq;
          sumP[i] += weight * f[i];
          q[i] = y[i] + ahead * kq;
          p[i] = y[d + i] + ahead * f[i];
        }
      }
      for (let i = 0; i < d; i++) {
        y[i] += (h / 6) * sumQ[i];
        y[d + i] += (h / 6) * sumP[i];
      }
    }
  }
}

/**
 * Take n steps and return the largest |E − E₀|/|E₀| met on the way, so that a
 * method whose error wobbles is judged by the size of the wobble.
 */
export function advanceMeasuring(problem: Problem, method: Method, y: Float64Array, h: number, n: number, e0: number): number {
  let worst = 0;
  for (let s = 0; s < n; s++) {
    advance(problem, method, y, h, 1);
    const error = Math.abs((problemEnergy(problem, y) - e0) / e0);
    if (!(error <= worst)) worst = error;
  }
  return worst;
}

/** Determinant by Gaussian elimination with partial pivoting; destroys its argument. */
function determinant(a: number[][]): number {
  const n = a.length;
  let det = 1;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[pivot][c])) pivot = r;
    if (pivot !== c) {
      [a[c], a[pivot]] = [a[pivot], a[c]];
      det = -det;
    }
    det *= a[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = a[r][c] / a[c][c];
      for (let k = c; k < n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return det;
}

/**
 * The factor by which one step of a method multiplies phase-space volume (area,
 * for one coordinate) near a state: the determinant of the step map's
 * Jacobian, by fourth-order differencing. `scale` is the size of a typical
 * change in each entry.
 */
export function stepVolumeRatio(problem: Problem, method: Method, y: ArrayLike<number>, h: number, scale: ArrayLike<number>): number {
  const n = 2 * problem.dof;
  const at = (c: number, shift: number) => {
    const z = Float64Array.from(y);
    z[c] += shift;
    advance(problem, method, z, h, 1);
    return z;
  };
  const rows: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let c = 0; c < n; c++) {
    const d = 0.004 * scale[c];
    const a = at(c, d);
    const b = at(c, -d);
    const a2 = at(c, 2 * d);
    const b2 = at(c, -2 * d);
    for (let r = 0; r < n; r++) rows[r][c] = (8 * (a[r] - b[r]) - (a2[r] - b2[r])) / (12 * d);
  }
  return determinant(rows);
}

/**
 * The "shadow" energy that a symplectic method conserves in place of H,
 * through order h². For a spring these expressions are exact (a fixed multiple
 * of the true shadow Hamiltonian): symplectic Euler keeps H − (h/2)(p/M)V′ and
 * leapfrog keeps H − h²V′²/8M, to rounding, for ever. `exact` selects them.
 */
export function shadowEnergy(system: System, method: 'symplectic' | 'leapfrog', h: number, q: number, p: number, exact = false): number {
  const M = system.inertia;
  const H = (p * p) / (2 * M) + system.potential(q);
  const slope = -system.force(q);
  if (exact) {
    return method === 'symplectic' ? H - (h / 2) * (p / M) * slope : H - (h * h * slope * slope) / (8 * M);
  }
  const bend = (p * p * system.curvature(q)) / (M * M);
  const push = (slope * slope) / M;
  return method === 'symplectic'
    ? H - (h / 2) * (p / M) * slope + ((h * h) / 12) * (bend + push)
    : H + h * h * (bend / 12 - push / 24);
}

/** Orbit size and the direction of its closest point, from a planet's state. */
export function planetOrbit(gm: number, y: ArrayLike<number>): { a: number; eccentricity: number; argument: number; bound: boolean } {
  const el = orbitElements(gm, [y[0], y[1]], [y[2], y[3]]);
  return { a: el.a, eccentricity: el.eccentricity, argument: el.argument, bound: el.energy < 0 };
}

/**
 * How far the closest point of a planet's orbit turns per orbit (radians)
 * under a method, averaged over `orbits` from the given state.
 */
export function perihelionTurn(gm: number, method: Method, y0: ArrayLike<number>, h: number, period: number, orbits = 20): number {
  const problem = planetProblem(gm);
  const y = Float64Array.from(y0);
  const perOrbit = Math.max(1, Math.round(period / h));
  let previous = planetOrbit(gm, y).argument;
  let total = 0;
  for (let i = 0; i < orbits * perOrbit; i++) {
    advance(problem, method, y, h, 1);
    const { argument, bound } = planetOrbit(gm, y);
    if (!bound) return NaN;
    let turn = argument - previous;
    turn -= TWO_PI * Math.round(turn / TWO_PI);
    total += turn;
    previous = argument;
  }
  return total / orbits;
}
