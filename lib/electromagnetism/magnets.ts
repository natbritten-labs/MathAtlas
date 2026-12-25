/** Long bar magnets seen end on, and a table of compass needles that feel one another. */
import { MU0 } from './constants';
import type { Vec } from './charges';

export interface Block {
  /** Centre and half-sides, m. */
  x: number;
  y: number;
  a: number;
  b: number;
  /** Direction of the magnetisation, radians, and its size as a remanence, T. */
  angle: number;
  Br: number;
}

/** Field in T of a uniformly magnetised rectangular bar, infinitely long across the page: exact, from the poles on its four faces. */
export function blockField(m: Block, x: number, y: number): Vec {
  const px = x - m.x;
  const py = y - m.y;
  const Mx = m.Br * Math.cos(m.angle);
  const My = m.Br * Math.sin(m.angle);
  // A face of pole strength s from p to q: s/2π (ln(r₁/r₂) along it, the angle it fills across it).
  const upright = (fx: number, s: number): Vec => {
    const dx = px - fx;
    const lo = py + m.b;
    const hi = py - m.b;
    return [(s / (2 * Math.PI)) * (Math.atan2(lo, dx) - Math.atan2(hi, dx) + wrap(lo, hi, dx)), (s / (4 * Math.PI)) * Math.log((dx * dx + lo * lo + 1e-12) / (dx * dx + hi * hi + 1e-12))];
  };
  const level = (fy: number, s: number): Vec => {
    const dy = py - fy;
    const lo = px + m.a;
    const hi = px - m.a;
    return [(s / (4 * Math.PI)) * Math.log((dy * dy + lo * lo + 1e-12) / (dy * dy + hi * hi + 1e-12)), (s / (2 * Math.PI)) * (Math.atan2(lo, dy) - Math.atan2(hi, dy) + wrap(lo, hi, dy))];
  };
  const h = [upright(m.a, Mx), upright(-m.a, -Mx), level(m.b, My), level(-m.b, -My)].reduce<Vec>((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
  const inside = Math.abs(px) < m.a && Math.abs(py) < m.b;
  return inside ? [h[0] + Mx, h[1] + My] : h;
}
/** atan2 jumps by a full turn behind the face; put it back. */
function wrap(lo: number, hi: number, d: number): number {
  const t = Math.atan2(lo, d) - Math.atan2(hi, d);
  return t > Math.PI ? -2 * Math.PI : t < -Math.PI ? 2 * Math.PI : 0;
}

export function blocksField(ms: readonly Block[], x: number, y: number): Vec {
  let bx = 0;
  let by = 0;
  for (const m of ms) {
    const f = blockField(m, x, y);
    bx += f[0];
    by += f[1];
  }
  return [bx, by];
}
/** Root-mean-square field along a level line, T. */
export function strengthAlong(ms: readonly Block[], x0: number, x1: number, y: number, n = 120): number {
  let s = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = blocksField(ms, x0 + ((i + 0.5) / n) * (x1 - x0), y);
    s += a * a + b * b;
  }
  return Math.sqrt(s / n);
}

/* ---- Compass needles ---- */

/** Field of a flat-lying dipole of moment m (A·m²) at angle, in its own plane. */
export function dipoleField(mx: number, my: number, dx: number, dy: number, core = 1e-9): Vec {
  const r = Math.max(core, Math.hypot(dx, dy));
  const ux = dx / r;
  const uy = dy / r;
  const k = MU0 / (4 * Math.PI * r ** 3);
  const d = 3 * (mx * ux + my * uy);
  return [k * (d * ux - mx), k * (d * uy - my)];
}

export interface Needles {
  x: Float64Array;
  y: Float64Array;
  angle: Float64Array;
  spin: Float64Array;
  /** Moment of each, A·m², and moment of inertia, kg·m². */
  m: number;
  inertia: number;
  /** Damping rate, 1/s. */
  damping: number;
}

/** Advance the needles under each other's field and an outside one (T). Forces between all pairs are counted. */
export function stepNeedles(n: Needles, outside: (x: number, y: number) => Vec, dt: number): void {
  const N = n.x.length;
  const c = Float64Array.from(n.angle, Math.cos);
  const s = Float64Array.from(n.angle, Math.sin);
  const k = (MU0 * n.m) / (4 * Math.PI);
  const torque = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    let [bx, by] = outside(n.x[i], n.y[i]);
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const dx = n.x[i] - n.x[j];
      const dy = n.y[i] - n.y[j];
      const r2 = dx * dx + dy * dy;
      const f = k / (r2 * Math.sqrt(r2));
      const d = (3 * (c[j] * dx + s[j] * dy)) / r2;
      bx += f * (d * dx - c[j]);
      by += f * (d * dy - s[j]);
    }
    torque[i] = n.m * (c[i] * by - s[i] * bx);
  }
  const fade = Math.exp(-n.damping * dt);
  for (let i = 0; i < N; i++) {
    n.spin[i] = (n.spin[i] + (torque[i] / n.inertia) * dt) * fade;
    n.angle[i] += n.spin[i] * dt;
  }
}
/** Magnetic energy of the needles among themselves, J. */
export function needlesEnergy(n: Needles): number {
  let u = 0;
  for (let i = 0; i < n.x.length; i++)
    for (let j = 0; j < i; j++) {
      const [bx, by] = dipoleField(n.m * Math.cos(n.angle[j]), n.m * Math.sin(n.angle[j]), n.x[i] - n.x[j], n.y[i] - n.y[j]);
      u -= n.m * (Math.cos(n.angle[i]) * bx + Math.sin(n.angle[i]) * by);
    }
  return u;
}
