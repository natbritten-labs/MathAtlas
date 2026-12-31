/**
 * Vessels of solid clay that soften into a ball, a ring, or a ring with more holes.
 *
 * A vessel is a body turned on a wheel, hollowed from the top, with handles joined to its side.
 * Softening has two parts, and neither tears the clay or makes it meet itself:
 *
 *  1. The hollow rises until the vessel is filled, while its foot and lip slump. The skin of a turned
 *     body is a curve spun round an axis, and at each moment that curve is a slumped outline with the
 *     hollow pressed into it by sliding every vertical line within itself, in order.
 *  2. The filled clay is the solid { field ≤ 0 } of a smooth function, and that function is blended
 *     into the one of a simple form. Both are mirror images front to back, so the skin is always two
 *     copies of one sheet, z = ±height(x, y), over a flat shape with holes in it. Only that flat
 *     shape has to be followed, and its holes never close.
 *
 * __tests__/topology/porcelain.test.ts checks all this on the shapes themselves.
 */

export type Field = (x: number, y: number, z: number) => number;

/** An oval tube standing in the plane z = 0: its middle, its half axes, its lean, and its thickness */
export interface Loop {
  x: number;
  y: number;
  a: number;
  b: number;
  tube: number;
  lean?: number;
  /** 2 is an ellipse, larger is squarer */
  square?: number;
}

export interface Vessel {
  name: string;
  /** Heights and radii of the outside, from the foot to the rim */
  profile: [number, number][];
  /** The same once the clay has slumped: plumper, with no foot and no lip */
  slump?: [number, number][];
  /** Thickness of the wall at the rim, and of the floor. No wall: solid clay, without a hollow. */
  wall: number;
  floor: number;
  /** A tube in the clay for each hole. Without handles there are none. */
  handles: Loop[];
  /** How softly the handles run into the body */
  join?: number;
}

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };

/** Smooth maximum of two fields, which rounds the edge where they meet. The cubic keeps reflections smooth too. */
function join(a: number, b: number, k: number) {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.max(a, b) + (h * h * h * k) / 6;
}
const meet = (a: number, b: number, k: number) => -join(-a, -b, k);

/** A smooth curve through samples of f at even steps: a cubic B-spline, so its bend is continuous */
function curve(f: (x: number) => number, lo: number, hi: number, n: number) {
  const step = (hi - lo) / n;
  const c = Float64Array.from({ length: n + 3 }, (_, i) => f(clamp(lo + (i - 1) * step, lo, hi)));
  return (x: number) => {
    const u = clamp((x - lo) / step, 0, n - 1e-9);
    const i = Math.floor(u);
    const t = u - i;
    const s = 1 - t;
    return (s * s * s * c[i] + (4 - 6 * t * t + 3 * t * t * t) * c[i + 1] + (4 - 6 * s * s + 3 * s * s * s) * c[i + 2] + t * t * t * c[i + 3]) / 6;
  };
}

/** Straight lines through the points, before they are smoothed */
function lines(points: [number, number][]) {
  return (x: number) => {
    let i = 1;
    while (i < points.length - 1 && points[i][0] < x) i++;
    const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
    return mix(y0, y1, clamp((x - x0) / (x1 - x0), 0, 1));
  };
}

/** Roughly the distance to an oval tube */
function tubeField(x: number, y: number, z: number, l: Loop): number {
  const Y = (y - l.y) / l.b;
  const X = (x - l.x - (l.lean ?? 0) * (y - l.y)) / l.a;
  const n = l.square ?? 2;
  const [ax, ay] = [Math.abs(X), Math.abs(Y)];
  const [px, py] = n === 2 ? [ax, ay] : [ax ** (n - 1), ay ** (n - 1)];
  const q = Math.max(1e-3, n === 2 ? Math.sqrt(ax * ax + ay * ay) : (px * ax + py * ay) ** (1 / n));
  const s = n === 2 ? q : q ** (n - 1);
  const f = (q - 1) / Math.max(1e-3, Math.hypot(px / l.a, py / l.b) / s);
  return Math.sqrt(f * f + z * z) - l.tube;
}

/** The point of a loop at an angle, where 0 is its right end */
export function onLoop(l: Loop, angle: number): [number, number] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const n = l.square ?? 2;
  const q = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n);
  return [l.x + l.a * q * c + (l.lean ?? 0) * l.b * q * s, l.y + l.b * q * s];
}

/** The simple forms, by the number of holes. Only sizes matter here: a piece softens where it stands. */
export const BALL = 0.46;
const RING: Record<number, Loop[]> = {
  1: [{ x: 0, y: 0, a: 0.43, b: 0.43, tube: 0.19 }],
  2: [-1, 1].map((s) => ({ x: 0.46 * s, y: 0, a: 0.37, b: 0.37, tube: 0.17 })),
  3: [[-0.35, 0.2], [0.35, 0.2], [0, -0.4]].map(([x, y]) => ({ x, y, a: 0.32, b: 0.32, tube: 0.155 })),
};

/** How many holes go through a vessel. The hollow is not one. */
export const holes = (v: Vessel) => v.handles.length;

/** Half of the outline of a turned body, from the middle of its foot to its top and down into the hollow */
export interface Arc {
  r: Float64Array;
  y: Float64Array;
  /** Outward direction */
  nr: Float64Array;
  ny: Float64Array;
  /** Thickness of the clay behind each point */
  thick: Float64Array;
  /** How much of its light each point gets */
  open: Float64Array;
  /** The point at the rim */
  crest: number;
}
/** Points on an arc: below the handles, beside them, and above them */
export const LOW = 90;
export const BESIDE = 90;
const HIGH = 300;
const ARC = LOW + BESIDE + HIGH;

/** Everything about a vessel that the potter's wheel needs */
export function throwVessel(v: Vessel) {
  const top = v.profile[v.profile.length - 1][0];
  const outside = curve(lines(v.profile), 0, top, 56);
  const deep = v.wall > 0;
  // Without a slumped outline of its own, a vessel slumps to the plumpest outline that spans its profile
  const span = (y: number) => {
    let most = 0;
    for (const [y0, r0] of v.profile) for (const [y1, r1] of v.profile) {
      if (y0 <= y && y1 >= y) most = Math.max(most, y1 > y0 ? mix(r0, r1, (y - y0) / (y1 - y0)) : r0);
    }
    return most;
  };
  const slumped = curve(v.slump ? lines(v.slump) : span, 0, top, 24);
  const ROUND = 0.36 * top;
  /** Slumped clay is domed above and below, so that it is flat nowhere */
  const DOME = 0.45;

  // The inside of the wall follows the outside, but never leans inwards on the way up, so that the
  // hollow can be pressed straight down
  const steps = 400;
  const inner = new Float64Array(steps + 1);
  let least = Infinity;
  for (let i = steps; i >= 0; i--) {
    const y = (top * i) / steps;
    least = Math.min(least, outside(y) - v.wall);
    const up = clamp((y - v.floor) / (0.3 * top), 0, 1);
    inner[i] = Math.max(0, least - 0.03 * (top - y)) * Math.sqrt(1 - (1 - up) ** 2);
  }
  const mouth = inner[steps];
  const depthAt = (r: number) => {
    let i = steps;
    while (i > 0 && inner[i] > r) i--;
    const [r0, r1] = [inner[i], inner[Math.min(steps, i + 1)]];
    const y = (top * (i + (r1 > r0 ? clamp((r - r0) / (r1 - r0), 0, 1) : 0))) / steps;
    return r >= mouth ? 0 : top - Math.max(v.floor, y);
  };
  const EDGE = 0.012;
  /** The hollow is worn round, as by a potter's thumb: a fold in it would catch the light in steps */
  const worn = (r: number) => {
    const w = Math.min(0.09, 0.2 * mouth, 0.7 * (mouth - r));
    if (w <= 0) return depthAt(r);
    let [sum, all] = [0, 0];
    for (let i = -12; i <= 12; i++) {
      const part = 1 + Math.cos((Math.PI * i) / 13);
      sum += part * depthAt(Math.abs(r + (w * i) / 13));
      all += part;
    }
    return sum / all;
  };
  const depth = deep ? curve(worn, 0, mouth + EDGE, 110) : () => 0;

  /** The outline when the hollow is pressed in by a: 0 is filled and slumped, 1 is the vessel */
  const arc = (a: number): Arc => {
    const firm = ease(a * 1.25);
    const side = (y: number) => mix(slumped(y), outside(y), firm);
    const [foot, lip] = [mix(ROUND, 0.045, firm), mix(ROUND, deep ? 1.5 * v.wall : ROUND, firm)];
    // 1. The filled outline: at each height, how wide it is
    const wide = (y: number) => {
      const slope = (side(y + 0.01) - side(y - 0.01)) / 0.02;
      const s = 1 / Math.sqrt(1 + slope * slope);
      const dome = DOME * (1 - firm);
      const field = (r: number) => join(join((r - side(y)) * s, dome * r * r - y, foot), y - top + dome * r * r, lip);
      if (field(0) >= 0) return -1;
      let [lo, hi] = [0, 2];
      for (let m = 0; m < 40; m++) { const mid = (lo + hi) / 2; if (field(mid) < 0) lo = mid; else hi = mid; }
      return lo;
    };
    const flat: [number, number][] = [];
    const n = 500;
    for (let i = 0; i <= n; i++) {
      const y = (top * (1 - Math.cos((Math.PI * i) / n))) / 2;
      const r = wide(y);
      if (r >= 0) flat.push([r, y]);
    }
    flat.unshift([0, flat[0][1]]);
    flat.push([0, flat[flat.length - 1][1]]);
    // How high each vertical line enters the clay for good, which is not at the foot where the side leans out
    const crown = flat.reduce((best, q, i) => (q[0] >= mouth && q[1] > top / 2 ? i : best), flat.length - 2);
    const entry = (r: number) => {
      for (let i = crown; i > 0; i--) if (flat[i][0] < r) return mix(flat[i][1], flat[i + 1][1], (r - flat[i][0]) / (flat[i + 1][0] - flat[i][0] || 1));
      return 0;
    };
    // 2. The hollow, pressed into the part above the rim
    const raw: [number, number][] = [];
    flat.forEach(([r, y], i) => {
      const last = i ? flat[i - 1] : null;
      const sink = (rr: number, yy: number): [number, number] => {
        if (!a || i <= crown || rr > mouth + EDGE) return [rr, yy];
        const low = Math.min(entry(rr), top - depth(rr) - 0.3 * v.wall);
        return [rr, yy - (a * depth(rr) * (yy - low)) / (top + 0.004 - low)];
      };
      const parts = last ? Math.max(1, Math.ceil((Math.abs(last[0] - r) * (a && i > crown ? 14 : 1)) / 0.006)) : 1;
      for (let q = 1; q <= parts; q++) raw.push(last ? sink(mix(last[0], r, q / parts), mix(last[1], y, q / parts)) : [r, y]);
    });
    // 3. The same number of points beside the handles, at the same heights, whatever a is
    const along = [0];
    for (let i = 1; i < raw.length; i++) along.push(along[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    let crest = 0;
    raw.forEach((q, i) => { if (q[1] > raw[crest][1]) crest = i; });
    const at = (h: number) => {
      let i = 1;
      while (i < crest && raw[i][1] < h) i++;
      return along[i - 1] + (along[i] - along[i - 1]) * clamp((h - raw[i - 1][1]) / (raw[i][1] - raw[i - 1][1] || 1), 0, 1);
    };
    const [s0, s1, s2] = [at(band[0]), at(band[1]), along[along.length - 1]];
    const out: Arc = {
      r: new Float64Array(ARC + 1), y: new Float64Array(ARC + 1), nr: new Float64Array(ARC + 1), ny: new Float64Array(ARC + 1),
      thick: new Float64Array(ARC + 1), open: new Float64Array(ARC + 1), crest: 0,
    };
    for (let i = 0, j = 0; i <= ARC; i++) {
      const want = i < LOW ? (s0 * i) / LOW
        : i < LOW + BESIDE ? at(mix(band[0], band[1], (i - LOW) / BESIDE))
          : mix(s1, s2, (i - LOW - BESIDE) / HIGH);
      while (j < along.length - 2 && along[j + 1] < want) j++;
      const t = clamp((want - along[j]) / (along[j + 1] - along[j] || 1), 0, 1);
      out.r[i] = mix(raw[j][0], raw[j + 1][0], t);
      out.y[i] = mix(raw[j][1], raw[j + 1][1], t);
      if (out.y[i] > out.y[out.crest]) out.crest = i;
    }
    const rim = out.crest;
    for (let i = 0; i <= ARC; i++) {
      const [p, q] = [Math.max(0, i - 1), Math.min(ARC, i + 1)];
      const [dr, dy] = [out.r[q] - out.r[p], out.y[q] - out.y[p]];
      const l = Math.hypot(dr, dy) || 1;
      [out.nr[i], out.ny[i]] = i === ARC ? [0, 1] : i ? [dy / l, -dr / l] : [0, -1];
      const within = a > 0 && i > rim;
      const wall = within ? side(out.y[i]) - out.r[i] : out.r[i] - inward(raw, crest, out.r[i], out.y[i]);
      out.thick[i] = Math.max(0.004, Math.min(out.y[i] + 0.03, wall));
      out.open[i] = within ? sky(out.r[i], out.y[i], out.nr[i], out.ny[i], out.r[rim], out.y[rim]) : 1;
    }
    return out;
  };

  // ---- the handles, and the slumped body they are joined to
  /** Heights between which the handles are joined on */
  const band: [number, number] = v.handles.length
    ? [Math.max(0.12 * top, Math.min(...v.handles.map((l) => l.y - l.b))), Math.min(0.86 * top, Math.max(...v.handles.map((l) => l.y + l.b)))]
    : [0.4 * top, 0.6 * top];
  const body: Field = (x, y, z) => {
    const r = Math.sqrt(x * x + z * z);
    const slope = (slumped(y + 0.01) - slumped(y - 0.01)) / 0.02;
    return join(join((r - slumped(y)) / Math.sqrt(1 + slope * slope), DOME * r * r - y, ROUND), y - top + DOME * r * r, ROUND);
  };
  const soft = v.join ?? 0.09;
  const handled: Field = (x, y, z) => {
    let f = Infinity;
    for (const l of v.handles) f = Math.min(f, tubeField(x, y, z, l));
    return f;
  };
  const ropes: Field = (x, y, z) => v.handles.reduce((f, l) => meet(f, tubeField(x, y, z, l), soft), 10);
  /** Only loops, with no body */
  const bare = !deep && v.handles.length > 0;
  const filled: Field = (x, y, z) => (bare ? ropes(x, y, z) : v.handles.length ? meet(body(x, y, z), handled(x, y, z), soft) : body(x, y, z));

  const goal = RING[v.handles.length] ?? [];
  const level = v.handles.reduce((sum, l) => sum + l.y / v.handles.length, 0);
  const middle = v.handles.length === 1 ? v.handles[0].x : 0;
  const loops = (b: number): Loop[] => v.handles.map((l, i) => {
    const g = goal[i];
    return {
      x: mix(l.x, g.x + middle, b), y: mix(l.y, g.y + level, b), a: mix(l.a, g.a, b), b: mix(l.b, g.b, b),
      tube: mix(l.tube, g.tube, b), lean: mix(l.lean ?? 0, 0, b), square: mix(l.square ?? 2, 2, b),
    };
  });
  /** The filled clay, softened by b from 0 to 1. Without handles, arcs say it all. */
  const solid = (b: number): Field => {
    if (b <= 0) return filled;
    const now = loops(b);
    const simple: Field = (x, y, z) => {
      if (!now.length) return Math.sqrt(x * x + (y - BALL) ** 2 + z * z) - BALL;
      let f = tubeField(x, y, z, now[0]);
      for (let i = 1; i < now.length; i++) f = meet(f, tubeField(x, y, z, now[i]), 0.16);
      return f;
    };
    return b >= 1 ? simple : (x, y, z) => (1 - b) * filled(x, y, z) + b * simple(x, y, z);
  };

  return {
    vessel: v, bare, top, outside, slumped, body, handled, solid, loops, arc,
    /** Sideways shift that keeps the piece in the middle */
    centre: (b: number) => mix(0.3 * middle, middle, b),
  };
}
export type Thrown = ReturnType<typeof throwVessel>;

/** How wide the hollow is at height y, for a point on the outside at radius r */
function inward(raw: [number, number][], crest: number, r: number, y: number) {
  for (let i = crest + 1; i < raw.length; i++) {
    const [[r0, y0], [r1, y1]] = [raw[i - 1], raw[i]];
    if (y1 <= y) return Math.min(r, y0 > y1 ? mix(r0, r1, clamp((y0 - y) / (y0 - y1), 0, 1)) : r1);
  }
  return 0;
}

/** The share of its light that a point in a hollow gets through the mouth, a disc of radius R at height Y */
function sky(r: number, y: number, nr: number, ny: number, R: number, Y: number) {
  let sum = 0;
  const [N, M] = [8, 16];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    // Directions spread by the cosine law about the normal (nr, ny, 0)
    const [u, w] = [Math.sqrt((i + 0.5) / N), (2 * Math.PI * (j + 0.5)) / M];
    const up = Math.sqrt(1 - u * u);
    const [p, q] = [u * Math.cos(w), u * Math.sin(w)];
    const [dx, dy, dz] = [nr * up - ny * p, ny * up + nr * p, q];
    if (dy <= 1e-3) continue;
    const t = (Y - y) / dy;
    sum += 1 - ease((Math.hypot(r + dx * t, dz * t) / R - 0.85) / 0.3);
  }
  return sum / (N * M);
}
