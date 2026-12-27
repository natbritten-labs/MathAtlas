import type { C } from './octagon';

/** Maps of the ball to itself given by zeros and poles, with an optional mirror. The plane is seen from the south pole. */
export interface BallMap {
  zeros: C[];
  poles: C[];
  mirror: boolean;
}
const mul = (x: C, y: C): C => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
/** The value as a pair (top, bottom), so that poles are no trouble. */
export function valueAt(m: BallMap, z: C): [C, C] {
  const go = (roots: readonly C[]) => roots.reduce<C>((p, r) => mul(p, [z[0] - r[0], z[1] - r[1]]), [1, 0]);
  const [t, b] = [go(m.zeros), go(m.poles)];
  return m.mirror ? [[t[0], -t[1]], [b[0], -b[1]]] : [t, b];
}
export const toBall = (top: C, bottom: C): number[] => {
  const [t, b] = [top[0] ** 2 + top[1] ** 2, bottom[0] ** 2 + bottom[1] ** 2];
  const n = t + b || 1e-300;
  return [(2 * (top[0] * bottom[0] + top[1] * bottom[1])) / n, (t - b) / n, (-2 * (top[1] * bottom[0] - top[0] * bottom[1])) / n];
};
export const fromBall = (p: readonly number[]): C => {
  const k = 1 / Math.max(1e-9, 1 - p[1]);
  return [p[0] * k, -p[2] * k];
};
/** Once zeros and poles in the same place are cancelled, the degree is the larger of the two numbers; a mirror makes it negative. */
export function degreeOf(m: BallMap): number {
  const poles = m.poles.slice();
  const zeros = m.zeros.filter((z) => {
    const i = poles.findIndex((p) => Math.hypot(p[0] - z[0], p[1] - z[1]) < 1e-9);
    if (i >= 0) poles.splice(i, 1);
    return i < 0;
  });
  const d = Math.max(zeros.length, poles.length);
  return m.mirror ? 0 - d : d;
}
/** All places that go to a point of the ball: roots of top·b − bottom·a, found together (Durand and Kerner). */
export function placesOver(m: BallMap, target: readonly number[]): number[][] {
  const w = fromBall([target[0], target[1], target[2]]);
  const goal: C = m.mirror ? [w[0], -w[1]] : w;
  const poly = (roots: readonly C[]): C[] => roots.reduce<C[]>((p, r) => {
    const out: C[] = Array.from({ length: p.length + 1 }, () => [0, 0]);
    p.forEach((c, i) => {
      out[i + 1] = [out[i + 1][0] + c[0], out[i + 1][1] + c[1]];
      const s = mul(c, r);
      out[i] = [out[i][0] - s[0], out[i][1] - s[1]];
    });
    return out;
  }, [[1, 0]]);
  const [t, b] = [poly(m.zeros), poly(m.poles)];
  const n = Math.max(t.length, b.length);
  // Divide the target by its size, so that points near the top of the ball stay tame.
  const k = 1 / Math.max(1, Math.hypot(goal[0], goal[1]));
  const f: C[] = Array.from({ length: n }, (_, i) => {
    const s = mul(b[i] ?? [0, 0], [goal[0] * k, goal[1] * k]);
    return [(t[i]?.[0] ?? 0) * k - s[0], (t[i]?.[1] ?? 0) * k - s[1]];
  });
  const out: number[][] = [];
  while (f.length > 1 && Math.hypot(f[f.length - 1][0], f[f.length - 1][1]) < 1e-9) {
    f.pop();
    out.push([0, 1, 0]);
  }
  const deg = f.length - 1;
  const lead = f[deg];
  const l2 = lead[0] ** 2 + lead[1] ** 2;
  const mon = f.map((c): C => mul(c, [lead[0] / l2, -lead[1] / l2]));
  const size = 1 + Math.max(0, ...mon.slice(0, deg).map((c) => Math.hypot(c[0], c[1])));
  let z = Array.from({ length: deg }, (_, i): C => [Math.min(size, 3) * Math.cos(0.4 + (2 * Math.PI * i) / deg), Math.min(size, 3) * Math.sin(0.4 + (2 * Math.PI * i) / deg)]);
  for (let it = 0; it < 300; it++) {
    let change = 0;
    z = z.map((x, i) => {
      const v = mon.reduceRight<C>((s, c) => {
        const p = mul(s, x);
        return [p[0] + c[0], p[1] + c[1]];
      }, [0, 0]);
      const d = z.reduce<C>((s, y, j) => (j === i ? s : mul(s, [x[0] - y[0], x[1] - y[1]])), [1, 0]);
      const dd = d[0] ** 2 + d[1] ** 2 || 1e-30;
      const step = mul(v, [d[0] / dd, -d[1] / dd]);
      change = Math.max(change, Math.hypot(step[0], step[1]));
      return [x[0] - step[0], x[1] - step[1]];
    });
    if (change < 1e-12) break;
  }
  return [...out, ...z.map((x) => toBall(x, [1, 0]))];
}
