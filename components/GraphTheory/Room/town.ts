import { makeSeededRandom } from '@/lib/ramsey/colouring';
import { Model, type Skin, type V } from './model';
import { CROSSINGS, deck, LANE, QUAY, REACH, shore, SHORES, STREETS, type Crossing, type Flat } from './plan';

/** A lamp that is always lit: where it is, and how far and how strongly it lights the snow */
interface Glow { at: V; reach: number; strength: number; /** 0 for a flame that is seen, 1 for light out of a window */ hidden: number }
export interface Town {
  land: Model;
  /** One for each of CROSSINGS */
  bridges: Model[];
  glows: Glow[];
  /** Places at the windows of each land */
  windows: V[][];
}

/** Which spots are taken, on a fine grid */
function ground() {
  const STEP = 0.04;
  const n = Math.ceil((2 * REACH) / STEP);
  const taken = new Uint8Array(n * n);
  const cell = (v: number) => Math.floor((v + REACH) / STEP);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (shore([i * STEP - REACH, j * STEP - REACH]).inland < 0.07) taken[j * n + i] = 1;
  }
  const spots = (x: number, z: number, yaw: number, w: number, d: number): number[] => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const list: number[] = [];
    const [a, b] = [Math.ceil(w / STEP) + 1, Math.ceil(d / STEP) + 1];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) {
      const [u, v] = [(i / a - 0.5) * w, (j / b - 0.5) * d];
      const [p, q] = [cell(x + c * u + s * v), cell(z - s * u + c * v)];
      list.push(p < 0 || q < 0 || p >= n || q >= n ? -1 : q * n + p);
    }
    return list;
  };
  return {
    free: (x: number, z: number, yaw: number, w: number, d: number) => spots(x, z, yaw, w, d).every((k) => k >= 0 && !taken[k]),
    take: (x: number, z: number, yaw: number, w: number, d: number) => { for (const k of spots(x, z, yaw, w, d)) if (k >= 0) taken[k] = 1; },
  };
}

type Gable = 'plain' | 'stepped' | 'curved' | 'hipped';
interface House { /** Width of the gable end, and length of the ridge */ w: number; d: number; eaves: number; rise: number; gable: Gable; timbered: boolean; land: number; seed: number; plain?: boolean }

/** The outline of a gable that stands up above the roof */
function gableOutline(kind: Gable, h: number, e: number, r: number): [number, number][] {
  const half: [number, number][] = [];
  if (kind === 'stepped') {
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const y = e + (r * i) / steps + 0.035;
      half.push([h * (1 - i / steps), y], [h * (1 - (i + 1) / steps) + (i === steps - 1 ? 0.022 : 0), y]);
    }
    half.push([0.022, e + r + 0.06]);
  } else {
    // Two scrolls and a round top
    half.push([h, e + 0.02], [h * 0.98, e + 0.06], [h * 0.8, e + r * 0.2], [h * 0.68, e + r * 0.36], [h * 0.65, e + r * 0.5], [h * 0.74, e + r * 0.53], [h * 0.5, e + r * 0.66], [h * 0.38, e + r * 0.82], [h * 0.42, e + r * 0.9], [h * 0.26, e + r * 1.02], [h * 0.1, e + r * 1.1]);
  }
  return [[-h, 0], [h, 0], ...half, ...half.slice().reverse().map(([x, y]): [number, number] => [-x, y])];
}

/** One slope of a roof: a thin board, and the snow lying on it */
function slope(m: Model, s: number, h: number, e: number, r: number, w0: number, w1: number, tag: number, seed: number, snow = 0.016): void {
  const [out, len] = [0.026, Math.hypot(h, r)];
  const [nx, ny] = [(s * r) / len, h / len];
  const low: [number, number] = [s * (h + out), e - (out * r) / h];
  const at = (t: number, up: number): [number, number] => [low[0] * (1 - t) + nx * up, low[1] + (e + r - low[1]) * t + ny * up];
  const wall: Skin['wall'] = [(w1 - w0) / 2, len + out, 0, seed];
  const strip = (t0: number, t1: number, a: number, b: number, stuff: 'roof' | 'wood') => {
    const [p, q] = [at(t0, a), at(t1, b)];
    const mid = (w0 + w1) / 2;
    m.face([[p[0], p[1], w0], [p[0], p[1], w1], [q[0], q[1], w1], [q[0], q[1], w0]], stuff, { wall, tag, uv: [[w0 - mid, t0 * (len + out)], [w1 - mid, t0 * (len + out)], [w1 - mid, t1 * (len + out)], [w0 - mid, t1 * (len + out)]] });
  };
  strip(0, 1, 0, 0, 'wood');
  // The snow is rounded off at the eaves
  strip(0, 0.03, 0.004, snow * 0.8, 'roof');
  strip(0.03, 0.12, snow * 0.8, snow, 'roof');
  strip(0.12, 1, snow, snow * 0.8, 'roof');
  for (const w of [w0, w1]) {
    const [a, b, c, d] = [at(0, -0.006), at(1, -0.006), at(1, 0.004), at(0, 0.004)];
    m.face([[...a, w], [...b, w], [...c, w], [...d, w]] as V[], 'wood', { tag });
    const [f, g] = [at(1, snow * 0.8), at(0.03, snow * 0.8)];
    m.face([[...d, w], [...c, w], [...f, w], [...g, w]] as V[], 'snow', { tag });
  }
}

/** A house in the present frame, its gable to the front */
function house(m: Model, spec: House, random: () => number): void {
  const { w, d, eaves: e, rise: r, gable, land: tag, seed } = spec;
  const h = w / 2;
  const stuff = spec.timbered ? 'timbered' : 'wall';
  const wall: Skin['wall'] = [h, e, r, seed];
  const parapet = gable === 'stepped' || gable === 'curved';
  const end = d / 2;
  for (const s of [-1, 1]) {
    m.face([[s * h, 0, -end], [s * h, 0, end], [s * h, e, end], [s * h, e, -end]], stuff, { tag, wall: [end, e, 0, seed + 0.31 * s], uv: [[-end, 0], [end, 0], [end, e], [-end, e]] });
    if (!(parapet && s > 0)) m.face([[-h, 0, s * end], [h, 0, s * end], [h, e, s * end], [0, e + r, s * end], [-h, e, s * end]], stuff, { tag, wall, uv: [[-h, 0], [h, 0], [h, e], [0, e + r], [-h, e]] });
    slope(m, s, h, e, r, -end - 0.02, end + (parapet ? -0.01 : 0.022), tag, seed);
  }
  // A roll of snow along the ridge
  m.beam([0, e + r + 0.01, -end - 0.02], [0, e + r + 0.01, end + (parapet ? -0.01 : 0.022)], 0.01, 'snow', 5);
  if (parapet) m.slab(gableOutline(gable, h, e, r), end - 0.012, end + 0.008, stuff, { tag, wall }, 'snow');
  if (gable === 'hipped') {
    // A small slope across the top of the gable
    const t = 0.62;
    m.face([[-h * (1 - t) - 0.012, e + r * t, end + 0.03], [h * (1 - t) + 0.012, e + r * t, end + 0.03], [0, e + r + 0.018, end - 0.08]], 'roof', { tag, wall: [h, 0.2, 0, seed], uv: [[-0.05, 0], [0.05, 0], [0, 0.15]] });
  }
  if (spec.plain) return;
  const stacks = random() < 0.35 ? 2 : 1;
  for (let i = 0; i < stacks; i++) {
    const [u, v] = [(random() < 0.5 ? -1 : 1) * h * (0.12 + 0.3 * random()), (stacks === 1 ? random() - 0.5 : i - 0.5) * d * 0.62];
    const top = e + r + 0.035 + 0.05 * random();
    m.box(u - 0.017, e + r * 0.3, v - 0.022, u + 0.017, top, v + 0.022, 'brick', { tag });
    m.box(u - 0.021, top, v - 0.026, u + 0.021, top + 0.008, v + 0.026, 'stone', { tag });
    m.box(u - 0.019, top + 0.008, v - 0.024, u + 0.019, top + 0.02, v + 0.024, 'snow', { tag });
  }
  const dormers = d > 0.34 ? Math.floor(random() * 3) : Math.floor(random() * 1.6);
  for (const s of [-1, 1]) for (let i = 0; i < dormers; i++) {
    const v = (dormers === 1 ? 0 : i - 0.5) * d * 0.46 + 0.02 * (random() - 0.5);
    dormer(m, s, h, e, r, v, tag, seed + 0.13 * i + 0.4 * s);
  }
}

function dormer(m: Model, s: number, h: number, e: number, r: number, v: number, tag: number, seed: number): void {
  const [face, wide, tall] = [h * 0.74, 0.03, 0.05];
  const base = e + r * (1 - face / h);
  // Where a level line going in from the front meets the slope
  const back = (y: number) => h * (1 - (y - e) / r);
  const [eave, top] = [base + tall, base + tall + 0.034];
  m.face([[s * face, base - 0.01, v - wide], [s * face, base - 0.01, v + wide], [s * face, eave, v + wide], [s * face, top, v], [s * face, eave, v - wide]], 'wall', { tag, wall: [wide, tall, 0.034, seed + 7], uv: [[-wide, 0], [wide, 0], [wide, tall], [0, tall + 0.034], [-wide, tall]] });
  for (const k of [-1, 1]) {
    m.face([[s * face, base, v + k * wide], [s * face, eave, v + k * wide], [s * back(eave), eave, v + k * wide]], 'wood', { tag });
    const [o, y] = [v + k * (wide + 0.01), eave - 0.011];
    const f = s * (face + 0.012);
    m.face([[f, y + 0.012, o], [f, top + 0.014, v], [s * back(top + 0.01), top + 0.014, v], [s * back(y), y + 0.012, o]], 'roof', { tag, wall: [0.05, 0.05, 0, seed], uv: [[0, 0.02], [0, 0.06], [0.05, 0.06], [0.05, 0.02]] });
    m.face([[f, y, o], [f, y + 0.012, o], [f, top + 0.014, v], [f, top + 0.002, v]], 'snow', { tag });
  }
}

/** A brick church in the present frame, its west front to the front, like the cathedral but simplified */
function cathedral(m: Model, tag: number): void {
  const [h, e, r, back, face] = [0.21, 0.5, 0.5, -0.5, 0.36];
  const long = (face - back) / 2;
  for (const s of [-1, 1]) {
    m.face([[s * h, 0, back], [s * h, 0, face], [s * h, e, face], [s * h, e, back]], 'gothic', { tag, wall: [long, e, 0, 0.5], uv: [[-long, 0], [long, 0], [long, e], [-long, e]] });
    slope(m, s, h, e, r, back - 0.015, face, tag, 0.4, 0.014);
    m.box(s * h - 0.004, e - 0.012, back, s * h + 0.014 * s, e - 0.004, face, 'stone', { tag });
    for (let i = 0; i <= 6; i++) {
      const w = back + (i / 6) * (face - back) - (i === 6 ? 0.02 : 0);
      m.box(s * h, 0, w - 0.013, s * (h + 0.05), e * 0.55, w + 0.013, 'brick', { tag });
      m.face([[s * (h + 0.054), e * 0.55, w - 0.017], [s * (h + 0.054), e * 0.55, w + 0.017], [s * h, e * 0.8, w + 0.017], [s * h, e * 0.8, w - 0.017]], 'snow', { tag });
      for (const k of [-1, 1]) m.face([[s * (h + 0.05), e * 0.55, w + k * 0.013], [s * h, e * 0.55, w + k * 0.013], [s * h, e * 0.8, w + k * 0.013]], 'brick', { tag });
    }
  }
  m.beam([0, e + r + 0.008, back], [0, e + r + 0.008, face], 0.01, 'snow', 5);
  m.face([[-h, 0, back], [h, 0, back], [h, e, back], [0, e + r, back], [-h, e, back]], 'brick', { tag });
  // The choir, lower and narrower, with a three-sided end
  const [ch, ce, cr, cb] = [0.15, 0.42, 0.36, back - 0.26];
  const apse: [number, number][] = [[ch, cb], [ch * 0.5, cb - 0.1], [-ch * 0.5, cb - 0.1], [-ch, cb]];
  for (const s of [-1, 1]) {
    m.face([[s * ch, 0, cb], [s * ch, 0, back], [s * ch, ce, back], [s * ch, ce, cb]], 'gothic', { tag, wall: [0.13, ce, 0, 1.5], uv: [[-0.13, 0], [0.13, 0], [0.13, ce], [-0.13, ce]] });
    slope(m, s, ch, ce, cr, cb, back, tag, 0.7, 0.014);
  }
  for (let i = 0; i < 3; i++) {
    const [[a, b], [c, d]] = [apse[i], apse[i + 1]];
    const half = Math.hypot(a - c, b - d) / 2;
    m.face([[a, 0, b], [c, 0, d], [c, ce, d], [a, ce, b]], 'gothic', { tag, wall: [half, ce, 0, 2.5 + i], uv: [[-half, 0], [half, 0], [half, ce], [-half, ce]] });
    m.face([[a * 1.1, ce - 0.01, b - 0.01], [c * 1.1, ce - 0.01, d - 0.014], [0, ce + cr + 0.012, cb]], 'roof', { tag, wall: [0.1, 0.3, 0, 3 + i], uv: [[-0.1, 0], [0.1, 0], [0, 0.3]] });
  }
  // The west front, with its one tall spire on the south side
  const [fh, fw, top] = [0.26, 0.2, 0.8];
  m.within(0, 0, face + fw / 2, 0, () => {
    for (const s of [-1, 1]) {
      m.face([[s * fh, 0, -fw / 2], [s * fh, 0, fw / 2], [s * fh, top, fw / 2], [s * fh, top, -fw / 2]], 'gothic', { tag, wall: [fw / 2, top, 0, 6.5], uv: [[-fw / 2, 0], [fw / 2, 0], [fw / 2, top], [-fw / 2, top]] });
      m.face([[-fh, 0, (s * fw) / 2], [fh, 0, (s * fw) / 2], [fh, top, (s * fw) / 2], [-fh, top, (s * fw) / 2]], 'gothic', { tag, wall: [fh, top, 0, 7.5], uv: [[-fh, 0], [fh, 0], [fh, top], [-fh, top]] });
    }
    m.box(-fh - 0.008, top, -fw / 2 - 0.008, fh + 0.008, top + 0.012, fw / 2 + 0.008, 'stone', { tag }, 'snow');
    for (const y of [0.267, 0.533]) m.box(-fh - 0.005, y, -fw / 2 - 0.005, fh + 0.005, y + 0.007, fw / 2 + 0.005, 'stone', { tag }, 'snow');
    // North: a low stepped gable. South: twelve sides and a spire.
    m.within(-fh * 0.5, top + 0.0121, 0, 0, () => {
      m.slab(gableOutline('stepped', fh * 0.46, 0.01, 0.17), fw / 2 - 0.02, fw / 2, 'brick', { tag }, 'snow');
      m.slab(gableOutline('stepped', fh * 0.46, 0.01, 0.17), -fw / 2, -fw / 2 + 0.02, 'brick', { tag }, 'snow');
      for (const s of [-1, 1]) slope(m, s, fh * 0.42, 0, 0.16, -fw / 2 + 0.02, fw / 2 - 0.02, tag, 0.2, 0.012);
    });
    m.within(fh * 0.5, top + 0.012, 0, 0, () => {
      const tower = fw / 2 - 0.006;
      m.lathe(0, 0, [[tower, 0], [tower, 0.19]], 12, 'gothic', { tag, wall: [0.024, 0.19, 0, 9.5] }, true);
      m.lathe(0, 0, [[tower + 0.012, 0.19], [tower + 0.012, 0.202], [tower * 0.96, 0.206]], 12, 'stone', { tag }, true);
      m.lathe(0, 0, [[tower * 0.98, 0.204], [tower * 0.52, 0.5], [0.003, 0.92]], 12, 'slate', { tag }, true);
      m.beam([0, 0.91, 0], [0, 1.0, 0], 0.0025, 'iron');
      m.lathe(0, 0, [[0.001, 0.952], [0.007, 0.96], [0.001, 0.968]], 6, 'iron');
      m.beam([-0.016, 0.985, 0], [0.016, 0.985, 0], 0.002, 'iron');
      m.face(clockFace(0, 0.1, tower + 0.002, 0.034), 'clock', { uv: clockFace(0, 0, 0, 1).map(([x, y]): [number, number] => [x, y]) });
    });
  });
  // A little turret on the ridge
  m.within(0, e + r, back + 0.1, 0, () => {
    m.lathe(0, 0, [[0.018, -0.03], [0.018, 0.07]], 6, 'wood', { tag }, true);
    m.lathe(0, 0, [[0.026, 0.07], [0.001, 0.22]], 6, 'slate', { tag }, true);
  });
}
const clockFace = (u: number, v: number, w: number, r: number): V[] => Array.from({ length: 20 }, (_, k): V => [u + r * Math.cos((k / 10) * Math.PI), v + r * Math.sin((k / 10) * Math.PI), w]);

/** A small town church: a nave, and a square tower with a pointed roof at the front */
function church(m: Model, tag: number, size: number, spire: number): void {
  const [h, e, r, d] = [0.17 * size, 0.3 * size, 0.28 * size, 0.42 * size];
  for (const s of [-1, 1]) {
    m.face([[s * h, 0, -d], [s * h, 0, d], [s * h, e, d], [s * h, e, -d]], 'gothic', { tag, wall: [d, e, 0, 11 + tag], uv: [[-d, 0], [d, 0], [d, e], [-d, e]] });
    m.face([[-h, 0, s * d], [h, 0, s * d], [h, e, s * d], [0, e + r, s * d], [-h, e, s * d]], 'brick', { tag });
    slope(m, s, h, e, r, -d - 0.02, d, tag, 0.6);
  }
  const [t, top] = [0.1 * size, 0.66 * size];
  m.within(0, 0, d + t * 0.8, 0, () => {
    for (let k = 0; k < 4; k++) m.within(0, 0, 0, (k * Math.PI) / 2, () => {
      m.face([[-t, 0, t], [t, 0, t], [t, top, t], [-t, top, t]], 'gothic', { tag, wall: [t, top, 0, 13 + tag + k], uv: [[-t, 0], [t, 0], [t, top], [-t, top]] });
      const o = t + 0.012;
      m.face([[-o, top, o], [o, top, o], [t * 0.5, top + spire * 0.35, t * 0.5], [-t * 0.5, top + spire * 0.35, t * 0.5]], 'slate', { tag });
      m.face([[-t * 0.5, top + spire * 0.35, t * 0.5], [t * 0.5, top + spire * 0.35, t * 0.5], [0, top + spire, 0]], 'slate', { tag });
    });
    m.beam([0, top + spire - 0.01, 0], [0, top + spire + 0.08, 0], 0.003, 'iron');
  });
}

/** Up to the glass of a lamp, whose flame is at `v` */
function lamp(m: Model, v: number, stuff: 'lamp' | 'streetlamp' | 'flame', skin: Skin, size = 1): void {
  const [a, b, t] = [0.0085 * size, 0.013 * size, 0.026 * size];
  for (let k = 0; k < 4; k++) m.within(0, 0, 0, (k * Math.PI) / 2, () => {
    m.face([[-a, v - t / 2, a], [a, v - t / 2, a], [b, v + t / 2, b], [-b, v + t / 2, b]], stuff, skin);
    m.beam([a, v - t / 2, a], [b, v + t / 2, b], 0.0014 * size, 'iron', 3);
    m.face([[-b * 1.2, v + t / 2, b * 1.2], [b * 1.2, v + t / 2, b * 1.2], [0, v + t * 0.95, 0]], 'snow');
  });
  m.box(-a, v - t / 2 - 0.004 * size, -a, a, v - t / 2, a, 'iron');
}

/** A bridge from its first land to its second, with its lamps. `k` is its place in CROSSINGS. */
function bridge(m: Model, c: Crossing, k: number, random: () => number): void {
  const [dx, dz] = [c.b[0] - c.a[0], c.b[1] - c.a[1]];
  const long = Math.hypot(dx, dz);
  // In this frame the bridge runs along w, from 0 to `long`
  m.at(c.a[0], 0, c.a[1], Math.atan2(dx, dz));
  const y = (w: number) => deck(c, Math.min(1, Math.max(0, w / long)));
  const [half, parts] = [0.1, Math.round(long * 22)];
  const tag = k;
  for (let i = 0; i < parts; i++) {
    const [p, q] = [(i / parts) * long, ((i + 1) / parts) * long];
    m.face([[-half, y(p), p], [half, y(p), p], [half, y(q), q], [-half, y(q), q]], 'deck', { tag, wall: [half, long, 0, k], uv: [[p, -half], [p, half], [q, half], [q, -half]] });
    for (const s of [-1, 1]) {
      const o = s * (half + 0.012);
      m.face([[s * half, y(p) + 0.004, p], [o, y(p) + 0.004, p], [o, y(q) + 0.004, q], [s * half, y(q) + 0.004, q]], 'snow');
      if (!c.stone) m.face([[o, y(p) + 0.004, p], [o, y(p) - 0.034, p], [o, y(q) - 0.034, q], [o, y(q) + 0.004, q]], 'wood', { uv: [[p, 0.01], [p, 0.05], [q, 0.05], [q, 0.01]] });
    }
    m.face([[-half, y(p) - 0.03, p], [half, y(p) - 0.03, p], [half, y(q) - 0.03, q], [-half, y(q) - 0.03, q]], c.stone ? 'stone' : 'wood');
  }
  // The river is between the quays, a little inside the ends
  const wet = 0.09;
  if (c.stone) {
    const spans = Math.max(2, Math.round((long - 2 * wet) / 0.42));
    const wide = (long - 2 * wet) / spans;
    const under: [number, number][] = [];
    for (let i = 0; i < spans; i++) {
      const [from, to] = [wet + i * wide + 0.035, wet + (i + 1) * wide - 0.035];
      const crown = Math.min(y(from), y(to)) - 0.045;
      for (let j = 0; j <= 10; j++) {
        const t = (j / 10) * Math.PI;
        under.push([(from + to) / 2 - (Math.cos(t) * (to - from)) / 2, -0.06 + (crown + 0.06) * Math.sin(t) ** 0.8]);
      }
    }
    const upper: [number, number][] = Array.from({ length: 17 }, (_, i) => { const w = long * (1 - i / 16); return [w, y(w) + 0.05]; });
    // slab() works across the present frame, so turn it to run along the bridge
    for (const s of [-1, 1]) m.within(0, 0, 0, -Math.PI / 2, () => {
      m.slab([[0, -0.06], ...under, [long, -0.06], ...upper], s * half - 0.012, s * half + 0.012, 'stone', { tag }, 'snow');
    });
    for (let i = 1; i < under.length; i++) {
      if (i % 11 === 0) continue;
      const [[p, u], [q, v]] = [under[i - 1], under[i]];
      m.face([[-half, u, p], [half, u, p], [half, v, q], [-half, v, q]], 'stone');
    }
    for (let i = 1; i < spans; i++) {
      // Cutwaters
      const w = wet + i * wide;
      for (const s of [-1, 1]) {
        m.face([[s * half, -0.06, w - 0.045], [s * (half + 0.07), -0.06, w], [s * (half + 0.07), 0.07, w], [s * half, 0.07, w - 0.045]], 'stone');
        m.face([[s * half, -0.06, w + 0.045], [s * (half + 0.07), -0.06, w], [s * (half + 0.07), 0.07, w], [s * half, 0.07, w + 0.045]], 'stone');
        m.face([[s * half, 0.07, w - 0.045], [s * (half + 0.07), 0.07, w], [s * half, 0.07, w + 0.045], [s * half, 0.12, w]], 'snow');
      }
    }
  } else {
    const piers = Math.max(1, Math.round(long / 0.46) - 1);
    for (let i = 1; i <= piers; i++) {
      const w = (i / (piers + 1)) * long;
      const top = y(w) - 0.03;
      for (const u of [-0.085, 0, 0.085]) m.beam([u * 1.22, -0.08, w], [u, top, w], 0.0095, 'wood', 6);
      m.beam([-0.115, top - 0.004, w], [0.115, top - 0.004, w], 0.009, 'wood');
      m.beam([-0.1, 0.012, w], [0.09, top - 0.02, w], 0.0055, 'wood');
      m.beam([0.1, 0.012, w + 0.008], [-0.09, top - 0.02, w + 0.008], 0.0055, 'wood');
      // Struts under the deck, and a post upstream that breaks the ice
      for (const s of [-1, 1]) for (const u of [-0.09, 0.09]) m.beam([u, top - 0.09, w], [u, y(w + s * 0.13) - 0.03, w + s * 0.13], 0.006, 'wood');
      const up = Math.sign(dx ? 1 : dz) || 1;
      m.beam([up * 0.2, -0.05, w], [up * 0.11, 0.07, w], 0.009, 'wood', 5);
      m.lathe(up * 0.11, w, [[0.011, 0.068], [0.012, 0.076], [0.002, 0.083]], 6, 'snow');
    }
    // Railings: posts with caps of snow, two rails and a cross in every bay
    const bays = Math.round(long / 0.105);
    for (const s of [-1, 1]) for (let i = 0; i <= bays; i++) {
      const w = (i / bays) * long;
      const u = s * (half + 0.004);
      m.box(u - 0.0055, y(w) - 0.03, w - 0.0055, u + 0.0055, y(w) + 0.074, w + 0.0055, 'wood');
      const cap = y(w) + 0.074;
      m.lathe(u, w, [[0.0085, cap], [0.0095, cap + 0.004], [0.007, cap + 0.0095], [0.001, cap + 0.012 + 0.002 * random()]], 7, 'snow');
      if (i === bays) continue;
      const v = ((i + 1) / bays) * long;
      const [p, q] = [y(w), y(v)];
      m.beam([u, p + 0.058, w], [u, q + 0.058, v], 0.0044, 'wood');
      m.beam([u, p + 0.0635, w + 0.006], [u, q + 0.0635, v - 0.006], 0.0036 + 0.001 * random(), 'snow', 5);
      m.beam([u, p + 0.014, w], [u, q + 0.014, v], 0.0032, 'wood');
      m.beam([u, p + 0.016, w], [u, q + 0.056, v], 0.0022, 'wood', 3);
      m.beam([u, p + 0.056, w], [u, q + 0.016, v], 0.0022, 'wood', 3);
    }
  }
  for (const [t, s] of lampsOn(c)) {
    const w = t * long;
    const u = s * (half + (c.stone ? 0 : 0.004));
    m.within(u, y(w), w, 0, () => {
      m.beam([0, 0.03, 0], [0, 0.122, 0], 0.0036, 'iron', 5, 0.0026);
      lamp(m, 0.139, 'lamp', { tag, uv: [[t, 0], [t, 0], [t, 1], [t, 1]] });
    });
  }
}

/** Where a bridge has its lamps: how far across, and on which side */
export function lampsOn(c: Crossing): [number, number][] {
  const pairs = Math.max(3, Math.round(Math.hypot(c.a[0] - c.b[0], c.a[1] - c.b[1]) / 0.4));
  return Array.from({ length: pairs }, (_, i) => (i + 0.5) / pairs).flatMap((t): [number, number][] => [[t, -1], [t, 1]]);
}

/** A bare tree: each branch splits, a little shorter and thinner */
function tree(m: Model, x: number, z: number, tall: number, random: () => number): void {
  m.at(x, QUAY - 0.01, z, random() * 6);
  const grow = (from: V, dir: V, length: number, thick: number, depth: number) => {
    const to: V = [from[0] + dir[0] * length, from[1] + dir[1] * length, from[2] + dir[2] * length];
    m.beam(from, to, thick, 'bark', depth > 2 ? 5 : 3, thick * 0.68);
    if (!depth) return;
    const n = depth > 3 ? 3 : 2 + (random() < 0.4 ? 1 : 0);
    const spin = random() * 6.3;
    for (let i = 0; i < n; i++) {
      const [a, out] = [spin + (i / n) * 6.283 + 0.5 * random(), 0.42 + 0.35 * random()];
      const d: V = [dir[0] * 0.8 + Math.cos(a) * out, dir[1] * 0.85 + 0.12, dir[2] * 0.8 + Math.sin(a) * out];
      const l = Math.hypot(...d);
      grow(to, [d[0] / l, d[1] / l, d[2] / l], length * (0.66 + 0.16 * random()), thick * 0.64, depth - 1);
    }
  };
  grow([0, 0, 0], [0.05 * (random() - 0.5), 1, 0.05 * (random() - 0.5)], tall * 0.3, tall * 0.022, 5);
}

/** A river barge, frozen in, with its mast down or up */
function boat(m: Model, x: number, z: number, yaw: number, long: number, mast: boolean): void {
  m.at(x, 0, z, yaw);
  const n = 12;
  const wide = long * 0.15;
  const ring = (i: number): [V, V, V, V] => {
    const t = i / n;
    const w = (t - 0.5) * long;
    const b = wide * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)) + 0.002;
    const sheer = 0.052 + 0.045 * (2 * t - 1) ** 2;
    return [[-b * 0.6, -0.03, w * 0.92], [-b, sheer, w], [b, sheer, w], [b * 0.6, -0.03, w * 0.92]];
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = [ring(i), ring(i + 1)];
    m.face([p[0], q[0], q[1], p[1]], 'wood');
    m.face([p[3], q[3], q[2], p[2]], 'wood');
    m.beam(p[1], q[1], 0.0045, 'snow', 4);
    m.beam(p[2], q[2], 0.0045, 'snow', 4);
    m.face([[p[1][0] * 0.95, p[1][1] - 0.014, p[1][2]], [p[2][0] * 0.95, p[2][1] - 0.014, p[2][2]], [q[2][0] * 0.95, q[2][1] - 0.014, q[2][2]], [q[1][0] * 0.95, q[1][1] - 0.014, q[1][2]]], 'snow');
  }
  m.within(0, 0.03, -long * 0.2, 0, () => {
    const [h, d] = [wide * 0.62, long * 0.13];
    m.box(-h, 0, -d, h, 0.055, d, 'wood');
    m.face([[-h, 0.012, d + 0.001], [h, 0.012, d + 0.001], [h, 0.05, d + 0.001], [-h, 0.05, d + 0.001]], 'wall', { wall: [h, 0.05, 0, 21.3], uv: [[-h, 0.012], [h, 0.012], [h, 0.05], [-h, 0.05]] });
    for (const s of [-1, 1]) slope(m, s, h, 0.055, 0.03, -d - 0.01, d + 0.01, 0, 0.3, 0.01);
  });
  if (mast) {
    m.beam([0, 0.02, long * 0.12], [0, long * 1.05, long * 0.12], 0.005, 'wood', 5, 0.003);
    m.beam([0, 0.1, long * 0.12], [0, long * 0.42, -long * 0.42], 0.0045, 'snow', 5);
    for (const u of [-1, 1]) m.beam([u * wide, 0.06, long * 0.05], [0, long * 0.95, long * 0.12], 0.0008, 'iron', 3);
    m.beam([0, 0.09, long * 0.5], [0, long * 1.0, long * 0.12], 0.0008, 'iron', 3);
  }
}

/** A windmill with its sails at rest */
function windmill(m: Model, x: number, z: number, yaw: number): void {
  m.at(x, QUAY, z, yaw);
  m.lathe(0, 0, [[0.15, 0], [0.13, 0.1], [0.085, 0.42]], 10, 'wood', {}, true);
  m.lathe(0, 0, [[0.1, 0.42], [0.095, 0.47], [0.05, 0.53], [0.002, 0.55]], 10, 'roof', { wall: [0.1, 0.1, 0, 2] });
  m.beam([0, 0.46, 0], [0, 0.475, 0.14], 0.01, 'wood', 5);
  for (let k = 0; k < 4; k++) {
    const a = 0.4 + (k * Math.PI) / 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (l: number, o: number): V => [c * l - s * o, 0.475 + s * l + c * o, 0.14];
    m.beam(at(0, 0), at(0.36, 0), 0.0045, 'wood');
    m.beam(at(0.08, 0.05), at(0.36, 0.05), 0.002, 'snow', 3);
    for (let i = 0; i < 8; i++) m.beam(at(0.08 + i * 0.04, 0), at(0.08 + i * 0.04, 0.05), 0.0016, 'wood', 3);
  }
}

/** Somebody in a long hooded cloak, with a lantern on a stick. `front` is where they walk. The flame is at FLAME. */
export function walker(): Model {
  const m = new Model();
  const folds = 22;
  const profile: [number, number][] = [[0.027, 0.004], [0.0255, 0.018], [0.021, 0.045], [0.0185, 0.064], [0.0165, 0.074], [0.0095, 0.082]];
  for (let i = 1; i < profile.length; i++) for (let k = 0; k < folds; k++) {
    const p = ([r, y]: readonly [number, number], j: number): V => {
      const a = (j / folds) * 2 * Math.PI;
      const fold = 1 + (0.09 * Math.cos(6 * a) + 0.05 * Math.cos(11 * a + 1)) * (1 - y / 0.085);
      return [r * fold * Math.cos(a), y, r * fold * Math.sin(a) * 0.82 + 0.05 * y];
    };
    const n = (j: number): V => { const a = (j / folds) * 2 * Math.PI; const t = a + 0.5 * Math.sin(6 * a); return [Math.cos(t), 0.2, Math.sin(t)]; };
    m.round([p(profile[i - 1], k), p(profile[i - 1], k + 1), p(profile[i], k + 1), p(profile[i], k)], [n(k), n(k + 1), n(k + 1), n(k)], 'cloak');
  }
  // The hood leans forward
  const ball = (u: number, v: number, w: number, r: number, tall: number, stuff: 'cloak' | 'iron') => {
    const [rows, cols] = [7, 12];
    const q = (i: number, j: number): V => { const [a, b] = [(i / rows) * Math.PI, (j / cols) * 2 * Math.PI]; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
    const p = ([x, y, z]: V): V => [u + r * x, v + tall * y + 0.3 * r * z, w + r * z * 1.08 - 0.25 * r * Math.max(0, y)];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const c = [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)];
      m.round(c.map(p), c, stuff);
    }
  };
  ball(0, 0.091, 0.006, 0.0112, 0.0125, 'cloak');
  ball(0, 0.0895, 0.0105, 0.0078, 0.0095, 'iron');
  m.beam([0.014, 0.068, 0.004], [0.019, 0.062, 0.026], 0.0052, 'cloak', 7, 0.0036);
  m.beam([0.0195, 0.046, 0.012], [0.0185, 0.088, 0.05], 0.0012, 'wood', 5);
  m.beam([0.0185, 0.088, 0.05], [0.0185, 0.079, 0.05], 0.0004, 'iron', 3);
  m.within(0.0185, 0, 0.05, 0, () => lamp(m, FLAME[1], 'flame', {}, 0.62));
  return m;
}
export const FLAME: V = [0.0185, 0.066, 0.05];

export function buildTown(): Town {
  const random = makeSeededRandom(1736);
  for (let i = 0; i < 7; i++) random();
  const m = new Model();
  const plots = ground();
  const glows: Glow[] = [];
  const windows: V[][] = [[], [], [], []];

  // ---- the land itself, and its quay walls
  SHORES.forEach((outline, tag) => {
    m.at(0, 0, 0);
    m.floor(outline, QUAY, 'ground', { tag });
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const long = Math.hypot(a[0] - b[0], a[1] - b[1]);
      m.face([[a[0], -0.12, a[1]], [b[0], -0.12, b[1]], [b[0], QUAY - 0.012, b[1]], [a[0], QUAY - 0.012, a[1]]], 'stone', { uv: [[0, -0.12], [long, -0.12], [long, QUAY], [0, QUAY]] });
      m.beam([a[0], QUAY - 0.004, a[1]], [b[0], QUAY - 0.004, b[1]], 0.0105, 'snow', 6);
    });
  });
  for (const s of STREETS) plots.take((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, 0, Math.abs(s.a[0] - s.b[0]) + 2 * LANE, Math.abs(s.a[1] - s.b[1]) + 2 * LANE);
  // Keep the ends of all bridges open
  for (const c of CROSSINGS) for (const p of [c.a, c.b]) plots.take(p[0], p[1], 0, 0.34, 0.34);

  // ---- landmarks
  plots.take(-1.31, -0.42, 0, 1.46, 0.62);
  // Its square is kept clear
  plots.take(-1.28, 0.2, 0, 1.6, 0.34);
  m.at(-1.46, QUAY, -0.42, -Math.PI / 2);
  cathedral(m, 2);
  for (let i = 0; i < 90; i++) windows[2].push([-1.9 + 1.2 * random(), QUAY + 0.1 + 0.25 * random(), -0.42 + (random() < 0.5 ? 0.22 : -0.22)]);
  // The first view is from here
  plots.take(1.78, 0.8, 0, 0.96, 1.3);
  // Lamps at the foot of the cathedral
  for (const x of [-1.75, -1.4, -1.05]) for (const z of [-0.78, -0.06]) glows.push({ at: [x, QUAY + 0.1, z], reach: 0.55, strength: 0.7, hidden: 1 });
  const churches: [number, number, number, number, number, number][] = [[-0.55, -4.85, -Math.PI / 2, 0, 1.35, 1.0], [1.55, -6.2, -Math.PI / 2, 0, 1.1, 0.7], [-4.18, 5.15, -Math.PI / 2, 1, 1.0, 0.8], [6.6, 0.62, -Math.PI / 2, 3, 0.8, 0.6]];
  for (const [x, z, yaw, tag, size, spire] of churches) {
    plots.take(x - 0.05, z, 0, 1.2 * size, 0.5 * size);
    m.at(x, QUAY, z, yaw);
    church(m, tag, size, spire);
  }
  // The castle on the north side: four ranges round a court, and a tall tower
  plots.take(-4.7, -6.2, 0, 1.3, 1.2);
  for (const [x, z, w, d] of [[-4.7, -5.8, 1.1, 0.28], [-4.7, -6.62, 1.1, 0.28], [-5.13, -6.2, 0.28, 0.6], [-4.27, -6.2, 0.28, 0.6]]) {
    const wide = w > d;
    m.at(x, QUAY, z, wide ? Math.PI / 2 : 0);
    house(m, { w: Math.min(w, d), d: Math.max(w, d), eaves: 0.5, rise: 0.22, gable: 'plain', timbered: false, land: 0, seed: 40 + x + z }, random);
  }
  m.at(-4.1, QUAY, -5.75);
  for (let k = 0; k < 4; k++) m.within(0, 0, 0, (k * Math.PI) / 2, () => {
    m.face([[-0.13, 0, 0.13], [0.13, 0, 0.13], [0.13, 1.05, 0.13], [-0.13, 1.05, 0.13]], 'gothic', { wall: [0.13, 1.05, 0, 30 + k], uv: [[-0.13, 0], [0.13, 0], [0.13, 1.05], [-0.13, 1.05]] });
    m.face([[-0.145, 1.05, 0.145], [0.145, 1.05, 0.145], [0, 1.75, 0]], 'slate');
  });

  // ---- houses along the streets
  const post = (x: number, z: number, land: number) => {
    m.at(x, QUAY, z);
    m.beam([0, 0, 0], [0, 0.16, 0], 0.0042, 'iron', 5, 0.003);
    lamp(m, 0.18, 'streetlamp', { tag: land }, 1.15);
    glows.push({ at: [x, QUAY + 0.18, z], reach: 0.95, strength: 1, hidden: 0 });
  };
  for (const s of STREETS) {
    const upright = s.a[0] === s.b[0];
    const long = Math.abs(s.a[0] - s.b[0]) + Math.abs(s.a[1] - s.b[1]);
    const point = (t: number, side: number, out: number): Flat => (upright ? [s.a[0] + side * out, s.a[1] + t] : [s.a[0] + t, s.a[1] + side * out]);
    for (const side of [-1, 1]) {
      const yaw = upright ? (side * Math.PI) / 2 : side > 0 ? 0 : Math.PI;
      const street = (yaw + Math.PI) % (2 * Math.PI); // the front looks at the street
      for (let t = 0.02; t < long; ) {
        let width = 0.21 + 0.13 * random();
        let depth = 0.34 + 0.16 * random();
        const site = () => point(t + width / 2, side, LANE + 0.012 + depth / 2);
        // A smaller house where a larger one has no room
        for (let tries = 0; tries < 3 && !plots.free(...site(), yaw, width - 0.02, depth - 0.02); tries++) { width = Math.max(0.17, width * 0.84); depth = Math.max(0.24, depth * 0.84); }
        const p = site();
        const far = Math.hypot(p[0], p[1]);
        // The town thins out, and Lomse was mostly gardens and yards
        const wanted = random() < (s.land === 3 ? 0.5 : 1) * Math.min(1, Math.max(0.12, 1.75 - far / 7.5));
        if (!wanted || !plots.free(p[0], p[1], yaw, width - 0.02, depth - 0.02)) { t += wanted ? 0.04 : width; continue; }
        plots.take(p[0], p[1], yaw, width - 0.02, depth - 0.02);
        // Low by the water, so that the river can be seen from the south
        const tall = Math.abs(p[1]) > 3.8 ? 0.36 + 0.24 * random() : s.land === 2 && p[0] > -2.1 && p[1] > 0 ? 0.18 + 0.1 * random() : 0.27 + 0.2 * random();
        const pick = random();
        const front = random() < 0.62;
        const w = front ? width : depth;
        const gable: Gable = !front || pick < 0.3 ? 'plain' : pick < 0.55 ? 'stepped' : pick < 0.78 ? 'curved' : 'hipped';
        m.at(p[0], QUAY, p[1], front ? street : street + Math.PI / 2);
        house(m, { w, d: front ? depth : width, eaves: tall, rise: (w / 2) * (1.15 + 0.5 * random()), gable, timbered: gable !== 'stepped' && gable !== 'curved' && random() < 0.42, land: s.land, seed: random() * 50, plain: far > 9.5 }, random);
        const lit = m.place(front ? [0, 0.08, depth / 2 + 0.03] : [0, 0.08, 0]);
        const [ox, oz] = point(t + width / 2, side, LANE - 0.02);
        if (random() < 0.5 && far < 9) glows.push({ at: front ? lit : [ox, QUAY + 0.08, oz], reach: 0.34, strength: 0.3 + 0.35 * random(), hidden: 1 });
        if (far < 8.5) for (let i = 0; i < 5; i++) {
          const q = point(t + width * random(), side, LANE + depth * (random() < 0.6 ? 0 : 1));
          windows[s.land].push([q[0], QUAY + 0.05 + tall * random(), q[1]]);
        }
        t += width + (random() < 0.12 ? 0.09 : 0.004);
      }
      // Street lamps
      for (let t = 0.35 + 0.3 * side; t < long; t += 1.25) {
        const p = point(t, side, LANE - 0.018);
        if (Math.hypot(...p) < 9 && shore(p).inland > 0.03 && !CROSSINGS.some((c) => [c.a, c.b].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.4))) post(p[0], p[1], s.land);
      }
    }
  }

  // ---- boats, trees, a mill, stacks of timber
  const boats: [number, number, number, number, boolean][] = [
    [-2.75, 2.63, 1.53, 0.46, true], [-0.35, 2.66, 1.6, 0.4, false], [0.45, 2.7, 1.62, 0.52, true], [3.2, 1.98, 1.55, 0.44, false], [1.7, -1.72, 1.74, 0.46, true],
    [3.4, -2.66, 1.57, 0.46, true], [0.3, -2.58, 1.6, 0.42, false], [-2.75, -1.68, 1.57, 0.36, false], [6.6, 2.72, 1.6, 0.5, true], [-6.1, 2.72, 1.5, 0.5, true], [0.86, 0.02, 0.05, 0.34, false], [-4.56, -0.1, 0.1, 0.36, false], [7, -2.56, 1.5, 0.46, true], [-7.4, -2.62, 1.4, 0.5, true],
  ];
  for (const b of boats) boat(m, ...b);
  windmill(m, 8.6, -0.62, 0.5);
  windmill(m, 6.1, -0.72, -0.4);
  for (let i = 0, grown = 0; i < 4000 && grown < 95; i++) {
    const p: Flat = [-9 + 19 * random(), -6 + 12.5 * random()];
    const { inland, land } = shore(p);
    if (inland < 0.06 || !plots.free(p[0], p[1], 0, 0.1, 0.1)) continue;
    if (land !== 3 && random() > 0.35) continue;
    // Keep the first view clear
    if (land === 3 && p[0] < 2.6 && p[1] > -0.1) continue;
    plots.take(p[0], p[1], 0, 0.2, 0.2);
    tree(m, p[0], p[1], 0.36 + 0.26 * random(), random);
    grown++;
  }
  for (let i = 0, laid = 0; i < 900 && laid < 14; i++) {
    const p: Flat = [1.5 + 7 * random(), -1.5 + 3.1 * random()];
    if (!plots.free(p[0], p[1], 0, 0.36, 0.2)) continue;
    plots.take(p[0], p[1], 0, 0.4, 0.24);
    m.at(p[0], QUAY, p[1], 0.3 * (random() - 0.5));
    for (let row = 0; row < 3; row++) for (let k = 0; k < 5 - row; k++) m.beam([-0.16, 0.014 + row * 0.022, (k - (4 - row) / 2) * 0.027], [0.16, 0.014 + row * 0.022, (k - (4 - row) / 2) * 0.027], 0.0125, row === 2 || k === 0 || k === 4 - row ? 'snow' : 'wood', 6);
    laid++;
  }

  const bridges = CROSSINGS.map((c, k) => {
    const one = new Model();
    bridge(one, c, k, random);
    return one;
  });
  return { land: m, bridges, glows, windows };
}
