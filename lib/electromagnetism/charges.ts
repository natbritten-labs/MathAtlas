/**
 * Point charges held in a plane, with the full three-dimensional Coulomb field between them.
 * Positions in metres, charges in coulombs, fields in V/m, potentials in V.
 */
import { K_E } from './constants';

export interface Charge {
  x: number;
  y: number;
  q: number;
}
export type Vec = [number, number];

/** Inside this distance of a charge the field is held at its value there, so nothing blows up. */
export const CORE = 1e-3;

export function field(charges: readonly Charge[], x: number, y: number, core = CORE): Vec {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r = Math.max(core, Math.hypot(dx, dy));
    const s = (K_E * c.q) / (r * r * r);
    ex += s * dx;
    ey += s * dy;
  }
  return [ex, ey];
}

export function potential(charges: readonly Charge[], x: number, y: number, core = CORE): number {
  let v = 0;
  for (const c of charges) v += (K_E * c.q) / Math.max(core, Math.hypot(x - c.x, y - c.y));
  return v;
}

/** Net force on charge i from all the others, in newtons. */
export function forceOn(charges: readonly Charge[], i: number): Vec {
  const me = charges[i];
  const [ex, ey] = field(charges.filter((_, k) => k !== i), me.x, me.y);
  return [me.q * ex, me.q * ey];
}

/** Energy needed to bring the charges in from far away, in joules. */
export function assemblyEnergy(charges: readonly Charge[]): number {
  let u = 0;
  for (let i = 0; i < charges.length; i++)
    for (let j = 0; j < i; j++) u += (K_E * charges[i].q * charges[j].q) / Math.max(CORE, Math.hypot(charges[i].x - charges[j].x, charges[i].y - charges[j].y));
  return u;
}

export interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface FieldLine {
  points: Vec[];
  /** Index of the charge it leaves or reaches at each end, or −1 for far away. */
  from: number;
  to: number;
}

/**
 * Follow a planar vector field from a point, in steps of arc length chosen so that a
 * Runge–Kutta 4(5) pair (Cash–Karp) agrees with itself to `tol`. `stop` ends the line early.
 */
export function traceLine(
  f: (x: number, y: number) => Vec,
  start: Vec,
  { sign = 1, tol, first, max, length, stop }: { sign?: 1 | -1; tol: number; first: number; max: number; length: number; stop?: (x: number, y: number) => boolean },
): Vec[] {
  const dir = (x: number, y: number): Vec | null => {
    const [a, b] = f(x, y);
    const m = Math.hypot(a, b);
    return m > 0 && Number.isFinite(m) ? [(sign * a) / m, (sign * b) / m] : null;
  };
  const pts: Vec[] = [start];
  let [x, y] = start;
  let h = first;
  let s = 0;
  for (let n = 0; n < 4000 && s < length; n++) {
    const k1 = dir(x, y);
    if (!k1) break;
    const k2 = dir(x + 0.2 * h * k1[0], y + 0.2 * h * k1[1]);
    if (!k2) break;
    const k3 = dir(x + h * (0.075 * k1[0] + 0.225 * k2[0]), y + h * (0.075 * k1[1] + 0.225 * k2[1]));
    if (!k3) break;
    const k4 = dir(x + h * (0.3 * k1[0] - 0.9 * k2[0] + 1.2 * k3[0]), y + h * (0.3 * k1[1] - 0.9 * k2[1] + 1.2 * k3[1]));
    if (!k4) break;
    const at5 = (i: 0 | 1) => (-11 / 54) * k1[i] + 2.5 * k2[i] - (70 / 27) * k3[i] + (35 / 27) * k4[i];
    const k5 = dir(x + h * at5(0), y + h * at5(1));
    if (!k5) break;
    const at6 = (i: 0 | 1) => (1631 / 55296) * k1[i] + (175 / 512) * k2[i] + (575 / 13824) * k3[i] + (44275 / 110592) * k4[i] + (253 / 4096) * k5[i];
    const k6 = dir(x + h * at6(0), y + h * at6(1));
    if (!k6) break;
    const y5 = (i: 0 | 1) => (37 / 378) * k1[i] + (250 / 621) * k3[i] + (125 / 594) * k4[i] + (512 / 1771) * k6[i];
    const y4 = (i: 0 | 1) => (2825 / 27648) * k1[i] + (18575 / 48384) * k3[i] + (13525 / 55296) * k4[i] + (277 / 14336) * k5[i] + 0.25 * k6[i];
    const err = h * Math.hypot(y5(0) - y4(0), y5(1) - y4(1));
    if (err > tol && h > first * 1e-3) {
      h *= Math.max(0.2, 0.9 * (tol / err) ** 0.25);
      continue;
    }
    x += h * y5(0);
    y += h * y5(1);
    s += h;
    pts.push([x, y]);
    if (stop?.(x, y)) break;
    h = Math.min(max, h * Math.min(3, 0.9 * (tol / Math.max(err, 1e-30)) ** 0.2));
  }
  return pts;
}

/**
 * Field lines in the plane of the charges. Each charge gets a number of lines proportional to its
 * size, `perUnit` for a charge of `unit`. Lines leave positive charges at equal angles; a negative
 * charge takes the ones that arrive and is given more, from far away, in its widest gaps.
 */
export function fieldLines(charges: readonly Charge[], b: Bounds, { unit, perUnit }: { unit: number; perUnit: number }): FieldLine[] {
  const w = b.x1 - b.x0;
  const hgt = b.y1 - b.y0;
  const far = 0.6 * Math.max(w, hgt);
  const r0 = 0.006 * w;
  const f = (x: number, y: number) => field(charges, x, y, 1e-9);
  const out: FieldLine[] = [];
  const count = (q: number) => Math.round((Math.abs(q) / unit) * perUnit);
  const arrivals: number[][] = charges.map(() => []);
  const run = (i: number, angle: number, sign: 1 | -1) => {
    const c = charges[i];
    let hit = -1;
    const points = traceLine(f, [c.x + r0 * Math.cos(angle), c.y + r0 * Math.sin(angle)], {
      sign,
      tol: w * 2e-5,
      first: r0 * 0.5,
      max: w * 0.04,
      length: 8 * w,
      stop: (x, y) => {
        hit = charges.findIndex((o, k) => k !== i && o.q * c.q < 0 && Math.hypot(x - o.x, y - o.y) < r0 * 1.6);
        return hit >= 0 || x < b.x0 - far || x > b.x1 + far || y < b.y0 - far || y > b.y1 + far;
      },
    });
    if (sign < 0) points.reverse();
    out.push(sign > 0 ? { points, from: i, to: hit } : { points, from: hit, to: i });
    if (hit >= 0) {
      const [px, py] = sign > 0 ? points[points.length - 1] : points[0];
      arrivals[hit].push(Math.atan2(py - charges[hit].y, px - charges[hit].x));
    }
  };
  charges.forEach((c, i) => {
    if (c.q <= 0) return;
    const n = count(c.q);
    // Start opposite the resultant of the other charges, so that symmetric arrangements look symmetric.
    const [ex, ey] = field(charges.filter((_, k) => k !== i), c.x, c.y);
    const a0 = Math.atan2(ey, ex) + Math.PI / Math.max(1, n);
    for (let k = 0; k < n; k++) run(i, a0 + (2 * Math.PI * k) / n, 1);
  });
  charges.forEach((c, i) => {
    if (c.q >= 0) return;
    const angles = [...arrivals[i]];
    const n = count(c.q);
    for (let missing = n - angles.length; missing > 0; missing--) {
      let at = 0;
      if (angles.length) {
        angles.sort((p, q) => p - q);
        let best = -1;
        angles.forEach((a, k) => {
          const gap = (k + 1 < angles.length ? angles[k + 1] : angles[0] + 2 * Math.PI) - a;
          if (gap > best + 1e-9) {
            best = gap;
            at = a + gap / 2;
          }
        });
      }
      angles.push(Math.atan2(Math.sin(at), Math.cos(at)));
      run(i, at, -1);
    }
  });
  return out;
}

/** Segments of the level curve f = level on a grid of samples (row-major, nx × ny), in grid coordinates. */
export function contour(f: ArrayLike<number>, nx: number, ny: number, level: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let j = 0; j + 1 < ny; j++)
    for (let i = 0; i + 1 < nx; i++) {
      const k = j * nx + i;
      const a = f[k] - level;
      const b = f[k + 1] - level;
      const c = f[k + nx + 1] - level;
      const d = f[k + nx] - level;
      const code = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const top: Vec = [i + a / (a - b), j];
      const right: Vec = [i + 1, j + b / (b - c)];
      const bottom: Vec = [i + d / (d - c), j + 1];
      const left: Vec = [i, j + a / (a - d)];
      const add = (p: Vec, q: Vec) => out.push([p[0], p[1], q[0], q[1]]);
      switch (code) {
        case 1: case 14: add(left, top); break;
        case 2: case 13: add(top, right); break;
        case 3: case 12: add(left, right); break;
        case 4: case 11: add(right, bottom); break;
        case 6: case 9: add(top, bottom); break;
        case 7: case 8: add(left, bottom); break;
        default: {
          // A saddle: the value in the middle says which corners are joined.
          const middle = a + b + c + d > 0;
          if ((code === 5) === middle) {
            add(left, bottom);
            add(top, right);
          } else {
            add(left, top);
            add(right, bottom);
          }
        }
      }
    }
  return out;
}

/** Slope of log|E| against log r between two radii along a direction: −2 for one charge, −3 for a dipole. */
export function falloff(charges: readonly Charge[], angle: number, r: number): number {
  const at = (s: number) => {
    const [a, b] = field(charges, s * Math.cos(angle), s * Math.sin(angle), 1e-12);
    return Math.log(Math.hypot(a, b));
  };
  const h = 0.01;
  return (at(r * (1 + h)) - at(r / (1 + h))) / (2 * Math.log(1 + h));
}

/** Field of a uniformly charged straight stroke from a to b with charge q, exact, at a point of its plane. */
export function strokeField(a: Vec, b: Vec, q: number, x: number, y: number, core = 1e-4): Vec {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1e-9) return field([{ x: a[0], y: a[1], q }], x, y, core);
  const ux = (b[0] - a[0]) / L;
  const uy = (b[1] - a[1]) / L;
  const s = (x - a[0]) * ux + (y - a[1]) * uy;
  const d0 = -(x - a[0]) * uy + (y - a[1]) * ux;
  const d = Math.abs(d0) < core ? (d0 < 0 ? -core : core) : d0;
  const r1 = Math.hypot(s, d);
  const r2 = Math.hypot(s - L, d);
  const k = (K_E * q) / L;
  const along = k * (1 / r2 - 1 / r1);
  const across = (k / d) * (s / r1 - (s - L) / r2);
  return [along * ux - across * uy, along * uy + across * ux];
}
