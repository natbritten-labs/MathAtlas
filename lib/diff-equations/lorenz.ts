/** Lorenz's three equations: the convection they come from, their points of rest, the first homoclinic loop, and boxes that are sure to hold the answer. */
import { rk4, type Rhs } from './solve';

export type V3 = [number, number, number];
export const SIGMA = 10;
export const BETA = 8 / 3;
export const lorenzRhs = (r: number): Rhs => (_t, s, o) => {
  const [x, y, z] = [s[0], s[1], s[2]];
  o[0] = SIGMA * (y - x);
  o[1] = x * (r - z) - y;
  o[2] = x * y - BETA * z;
};
export function lorenzStep(r: number, [x, y, z]: V3, h: number): V3 {
  const f = (a: number, b: number, c: number): V3 => [SIGMA * (b - a), a * (r - c) - b, a * b - BETA * c];
  const k1 = f(x, y, z);
  const k2 = f(x + (h / 2) * k1[0], y + (h / 2) * k1[1], z + (h / 2) * k1[2]);
  const k3 = f(x + (h / 2) * k2[0], y + (h / 2) * k2[1], z + (h / 2) * k2[2]);
  const k4 = f(x + h * k3[0], y + h * k3[1], z + h * k3[2]);
  const g = (a: number, i: number) => a + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return [g(x, 0), g(y, 1), g(z, 2)];
}
/** The two steady rolls, for r > 1. */
export const rolls = (r: number): V3[] => {
  if (r <= 1) return [];
  const s = Math.sqrt(BETA * (r - 1));
  return [[s, s, r - 1], [-s, -s, r - 1]];
};
/** Above this r the steady rolls give way: σ(σ + b + 3)/(σ − b − 1) = 24.74. */
export const R_HOPF = (SIGMA * (SIGMA + BETA + 3)) / (SIGMA - BETA - 1);
/** Where the path that leaves the resting fluid first comes back to it. */
export const R_LOOP = 13.926;
/** The side on which the path that leaves the origin towards positive x ends its first swing: +1 or −1. */
export function firstSwing(r: number): 1 | -1 {
  // The unstable direction at the origin.
  const l = (-(SIGMA + 1) + Math.sqrt((SIGMA - 1) ** 2 + 4 * SIGMA * r)) / 2;
  let s: V3 = [1e-4, (1e-4 * (l + SIGMA)) / SIGMA, 0];
  let up = false;
  for (let k = 0; k < 40000; k++) {
    const n = lorenzStep(r, s, 0.002);
    if (n[0] < 0) return -1;
    if (n[2] > s[2]) up = true;
    // Past its lowest point after the first descent, still on the right.
    else if (up && n[2] < r - 1 && n[0] > s[0] && n[0] < Math.sqrt(BETA * (r - 1))) return 1;
    s = n;
  }
  return 1;
}

// ---------------------------------------------------------------- the fluid
/** Rolls of width √2 times the depth: Lorenz's choice, a = 1/√2. */
export const WAVE = Math.SQRT1_2;
/** Velocity (up to a scale) and temperature (0 at the top plate, 1 at the bottom) at a place in the layer; x across, z up from 0 to 1. */
export function fluid(r: number, [X, Y, Z]: V3, x: number, z: number): { u: number; w: number; heat: number } {
  const [sx, cx, sz, cz] = [Math.sin(Math.PI * WAVE * x), Math.cos(Math.PI * WAVE * x), Math.sin(Math.PI * z), Math.cos(Math.PI * z)];
  const k = (Math.SQRT2 * (1 + WAVE * WAVE)) / WAVE;
  return {
    u: -k * X * Math.PI * sx * cz,
    w: k * X * Math.PI * WAVE * cx * sz,
    heat: 1 - z + (Math.SQRT2 * Y * cx * sz - Z * Math.sin(2 * Math.PI * z)) / (Math.PI * Math.max(r, 1e-6)),
  };
}

// ---------------------------------------------------------------- numbers with guaranteed bounds
/** An interval [lo, hi]. Every operation is pushed outwards by more than one rounding error, so the true result always lies inside. */
export type I = readonly [number, number];
const DOWN = (v: number) => v - Math.abs(v) * 2.3e-16 - 5e-324;
const UP = (v: number) => v + Math.abs(v) * 2.3e-16 + 5e-324;
export const iadd = (a: I, b: I): I => [DOWN(a[0] + b[0]), UP(a[1] + b[1])];
export const isub = (a: I, b: I): I => [DOWN(a[0] - b[1]), UP(a[1] - b[0])];
export const imul = (a: I, b: I): I => {
  const p = [a[0] * b[0], a[0] * b[1], a[1] * b[0], a[1] * b[1]];
  return [DOWN(Math.min(...p)), UP(Math.max(...p))];
};
const inside = (a: I, b: I) => a[0] >= b[0] && a[1] <= b[1];
export type Box3 = readonly [I, I, I];
const S: I = [10, 10];
const B: I = [DOWN(8 / 3), UP(8 / 3)];
/** Taylor coefficients of the solution, as intervals, from a box of starts. */
function taylor(q: Box3, r: I, order: number): I[][] {
  const [x, y, z]: I[][] = [[q[0]], [q[1]], [q[2]]];
  for (let n = 0; n < order; n++) {
    let [xz, xy]: I[] = [[0, 0], [0, 0]];
    for (let k = 0; k <= n; k++) {
      xz = iadd(xz, imul(x[k], z[n - k]));
      xy = iadd(xy, imul(x[k], y[n - k]));
    }
    const over = (a: I): I => [DOWN(a[0] / (n + 1)), UP(a[1] / (n + 1))];
    const nx = over(imul(S, isub(y[n], x[n])));
    const ny = over(isub(isub(imul(r, x[n]), xz), y[n]));
    const nz = over(isub(xy, imul(B, z[n])));
    x.push(nx);
    y.push(ny);
    z.push(nz);
  }
  return [x, y, z];
}
/** A rough box that nothing from q can leave within a time h, by Picard's argument: q + [0, h]·f(box) lies in the box. */
function roughBox(q: Box3, h: number, R: I): Box3 | null {
  const H: I = [0, UP(h)];
  let rough = q.map(([a, b]) => [a - 0.1 * (b - a) - 1e-9, b + 0.1 * (b - a) + 1e-9] as I) as unknown as Box3;
  let found = false;
  for (let k = 0; k < 30 && !found; k++) {
    const [x, y, z] = taylor(rough, R, 1);
    const next = [x, y, z].map((c, i) => iadd(q[i], imul(H, c[1]))) as unknown as Box3;
    if (next.every((c, i) => inside(c, rough[i]))) found = true;
    // Any box that holds its own next one will do, so each try starts from the last answer and not from the last guess.
    else rough = next.map(([a, b]) => {
      const w = 0.1 * (b - a) + 1e-9;
      return [a - w, b + w] as I;
    }) as unknown as Box3;
    if (!rough.every((c) => c[1] - c[0] < 1e3)) return null;
  }
  return found ? rough : null;
}
/** A box that is certain to contain every solution that started in `q`, a time h later: a Taylor polynomial with the error term taken over the rough box. */
export function sureStep(q: Box3, h: number, r = 28, order = 10): Box3 | null {
  const R: I = [r, r];
  const rough = roughBox(q, h, R);
  if (!rough) return null;
  const [main, rest] = [taylor(q, R, order), taylor(rough, R, order + 1)];
  const step: I = [h, h];
  return main.map((c, i) => {
    let v = rest[i][order + 1];
    for (let n = order; n >= 0; n--) v = iadd(c[n], imul(step, v));
    return v;
  }) as unknown as Box3;
}
/** A box that may lie askew: middle + turn · size, with `turn` close to a rotation (Lohner's method). */
export interface Skew {
  middle: V3;
  turn: number[][];
  size: Box3;
}
export const skewFrom = (q: Box3): Skew => {
  const middle = q.map(([a, b]) => (a + b) / 2) as V3;
  return { middle, turn: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], size: q.map((c, i) => isub(c, [middle[i], middle[i]])) as unknown as Box3 };
};
type IM = I[][];
const point = (v: number): I => [v, v];
const mmul = (a: IM, b: IM): IM => a.map((row) => b[0].map((_, j) => row.reduce<I>((s, v, k) => iadd(s, imul(v, b[k][j])), [0, 0])));
const mvec = (a: IM, v: readonly I[]): I[] => a.map((row) => row.reduce<I>((s, c, k) => iadd(s, imul(c, v[k])), [0, 0]));
/** The upright box around a skew one. */
export const hull = (k: Skew): Box3 => mvec(k.turn.map((r) => r.map(point)), k.size).map((c, i) => iadd(point(k.middle[i]), c)) as unknown as Box3;
/** The same guarantee as `sureStep`, for a skew box: far less is lost, because the box turns with the flow. */
export function skewStep(k: Skew, h: number, r = 28, order = 10): Skew | null {
  const R = point(r);
  const all = hull(k);
  const rough = roughBox(all, h, R);
  const core = sureStep(k.middle.map(point) as unknown as Box3, h, r, order);
  if (!rough || !core) return null;
  // How the end depends on the start: V′ = Df(x) V, V(0) = 1, as intervals over all starts in the box.
  const slopes = (q: Box3, V0: IM, n: number): IM[] => {
    const [x, y, z] = taylor(q, R, n);
    const V: IM[] = [V0];
    for (let m = 0; m < n; m++) {
      const next: IM = [0, 1, 2].map(() => [0, 1, 2].map((): I => [0, 0]));
      for (let j = 0; j < 3; j++) {
        let [xz, xy]: I[] = [[0, 0], [0, 0]];
        for (let i = 0; i <= m; i++) {
          const W = V[m - i];
          xz = iadd(xz, iadd(imul(x[i], W[2][j]), imul(z[i], W[0][j])));
          xy = iadd(xy, iadd(imul(x[i], W[1][j]), imul(y[i], W[0][j])));
        }
        const W = V[m];
        const col = [imul(S, isub(W[1][j], W[0][j])), isub(isub(imul(R, W[0][j]), xz), W[1][j]), isub(xy, imul(B, W[2][j]))];
        col.forEach((v, i) => (next[i][j] = [DOWN(v[0] / (m + 1)), UP(v[1] / (m + 1))]));
      }
      V.push(next);
    }
    return V;
  };
  const one: IM = [0, 1, 2].map((i) => [0, 1, 2].map((j) => point(i === j ? 1 : 0)));
  const big = (c: I) => Math.max(Math.abs(c[0]), Math.abs(c[1]));
  // Row sums bound how fast V can grow, so V stays within e^{Lh} of its start.
  const L = 1.0001 * Math.max(20, big(isub(R, rough[2])) + 1 + big(rough[0]), big(rough[1]) + big(rough[0]) + 2.6667);
  const g = 1.0001 * Math.exp(L * h);
  const wide: IM = one.map((row) => row.map((): I => [-g, g]));
  const n = 6;
  const [main, rest] = [slopes(all, one, n), slopes(rough, wide, n + 1)[n + 1]];
  const step = point(h);
  const J: IM = one.map((row, i) => row.map((_, j) => {
    let v = rest[i][j];
    for (let m = n; m >= 0; m--) v = iadd(main[m][i][j], imul(step, v));
    return v;
  }));
  const JA = mmul(J, k.turn.map((row) => row.map(point)));
  const middle = core.map(([a, b]) => (a + b) / 2) as V3;
  const slack = core.map((c, i) => isub(c, point(middle[i])));
  // Longest edge first, then Gram and Schmidt: the new axes follow the stretched box.
  const cols = [0, 1, 2].map((j) => JA.map((row) => (row[j][0] + row[j][1]) / 2));
  const long = cols.map((c, j) => ({ c, w: Math.hypot(...c) * (k.size[j][1] - k.size[j][0]) })).sort((a, b) => b.w - a.w);
  const Q: number[][] = [];
  for (const { c } of long) {
    const v = [...c];
    for (let pass = 0; pass < 2; pass++) for (const q of Q) {
      const d = q[0] * v[0] + q[1] * v[1] + q[2] * v[2];
      v.forEach((_, i) => (v[i] -= d * q[i]));
    }
    const s = Math.hypot(...v);
    if (!(s > 1e-12 * Math.hypot(...c))) return null;
    Q.push(v.map((e) => e / s));
  }
  // Q holds the new axes as rows. Its columns form `turn`; QQᵀ is 1 up to a tiny error, which is measured and paid for.
  const QT = [0, 1, 2].map((i) => Q.map((q) => q[i]));
  const near = mmul(Q.map((q) => q.map(point)), QT.map((q) => q.map(point)));
  const e = 3 * Math.max(...near.flatMap((row, i) => row.map((c, j) => big(isub(c, point(i === j ? 1 : 0))))));
  if (!(e < 0.01)) return null;
  const inv = (v: I[]): I[] => {
    const w = mvec(Q.map((q) => q.map(point)), v);
    const top = (1.1 * e * Math.max(...w.map(big))) / (1 - e);
    return w.map((c) => iadd(c, [-top, top]));
  };
  const turned = [0, 1, 2].map((j) => inv(JA.map((row) => row[j])));
  const T: IM = [0, 1, 2].map((i) => turned.map((c) => c[i]));
  const size = mvec(T, k.size).map((c, i) => iadd(c, inv(slack)[i])) as unknown as Box3;
  return size.every((c) => Number.isFinite(c[0] + c[1])) ? { middle, turn: QT, size } : null;
}
/** The first return to the sheet z = r − 1 on the way down: Lorenz's flow as a map of a flat square. */
export function nextHit(r: number, x: number, y: number, h = 0.004): { x: number; y: number; time: number } | null {
  let s: V3 = [x, y, r - 1];
  for (let k = 1; k < 20000; k++) {
    const n = lorenzStep(r, s, h);
    if (k > 1 && s[2] > r - 1 && n[2] <= r - 1) {
      const q = (s[2] - (r - 1)) / (s[2] - n[2]);
      // One finishing step of the right length is far more exact than a straight line between.
      let e = lorenzStep(r, s, q * h);
      const v = e[0] * e[1] - BETA * e[2];
      const d = (r - 1 - e[2]) / v;
      e = lorenzStep(r, e, d);
      return { x: e[0], y: e[1], time: (k - 1 + q) * h + d };
    }
    s = n;
  }
  return null;
}
export const lorenzRun = (r: number, s: V3, h: number, n: number): V3 => {
  let y: ArrayLike<number> = s;
  for (let i = 0; i < n; i++) y = rk4(lorenzRhs(r), 0, y, h);
  return [y[0], y[1], y[2]];
};

export const UNDECIDED = 255;
/**
 * For starts (x, y, r − 1) on a square grid: which steady roll wins, and how long it takes. 0 to 100 for the one with x > 0, 128 to 228 for the other, by time; UNDECIDED if neither.
 * A start counts as decided once it is so close to a roll that the unstable loop around it, which shrinks to nothing at r = 24.74, is well outside.
 */
export function* sides(r: number, half: number, n: number, time: number, h: number): Generator<{ map: Uint8Array; done: boolean }, { map: Uint8Array; done: boolean }> {
  const map = new Uint8Array(n * n).fill(UNDECIDED);
  const c = Math.sqrt(BETA * Math.max(0, r - 1));
  const near = r >= R_HOPF ? 0 : 0.7 * Math.min(1, Math.sqrt((R_HOPF - r) / 6)) * Math.min(1, c);
  if (!near) return { map, done: true };
  // Coarse rows first, so that the whole picture is there early. The law looks the same after a half turn about the z-axis, which saves half the work.
  const half2 = Math.ceil(n / 2);
  for (const gap of [8, 4, 2, 1]) for (let j = 0; j < half2; j += gap) {
    if (gap < 8 && j % (2 * gap) === 0) continue;
    // What a coarser row left here is only a stand-in.
    map.fill(UNDECIDED, j * n, (j + 1) * n);
    for (let i = 0; i < n; i++) {
      let [x, y, z] = [-half + ((i + 0.5) / n) * 2 * half, half - ((j + 0.5) / n) * 2 * half, r - 1];
      for (let t = 0; t < time; t += h) {
        // Written out: this runs tens of millions of times.
        const [a1, b1, c1] = [SIGMA * (y - x), x * (r - z) - y, x * y - BETA * z];
        const [x2, y2, z2] = [x + (h / 2) * a1, y + (h / 2) * b1, z + (h / 2) * c1];
        const [a2, b2, c2] = [SIGMA * (y2 - x2), x2 * (r - z2) - y2, x2 * y2 - BETA * z2];
        const [x3, y3, z3] = [x + (h / 2) * a2, y + (h / 2) * b2, z + (h / 2) * c2];
        const [a3, b3, c3] = [SIGMA * (y3 - x3), x3 * (r - z3) - y3, x3 * y3 - BETA * z3];
        const [x4, y4, z4] = [x + h * a3, y + h * b3, z + h * c3];
        x += (h / 6) * (a1 + 2 * a2 + 2 * a3 + SIGMA * (y4 - x4));
        y += (h / 6) * (b1 + 2 * b2 + 2 * b3 + x4 * (r - z4) - y4);
        z += (h / 6) * (c1 + 2 * c2 + 2 * c3 + x4 * y4 - BETA * z4);
        if (Math.abs(z - r + 1) < near && Math.abs(Math.abs(x) - c) < near && Math.abs(x - y) < near) {
          map[j * n + i] = (x > 0 ? 0 : 128) + Math.round((100 * t) / time);
          break;
        }
      }
    }
    for (let k = 1; k < gap && j + k < half2; k++) map.copyWithin((j + k) * n, j * n, (j + 1) * n);
    for (let k = j * n; k < Math.min(half2, j + gap) * n; k++) map[n * n - 1 - k] = map[k] === UNDECIDED ? UNDECIDED : map[k] < 128 ? map[k] + 128 : map[k] - 128;
    yield { map, done: false };
  }
  return { map, done: true };
}
