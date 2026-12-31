import { seededRng } from '@/lib/crypto/random';

/**
 * The hidden pictures. Each is drawn in greys on a canvas, and then turned into dots that are either light or dark,
 * packed more or less closely as in an engraving. So a picture is one bit for every dot, and nothing else.
 */

export type Name = 'bird' | 'moon' | 'tree' | 'key';
export const NAMES: Record<Name, string> = { bird: 'Bird', moon: 'Moon', tree: 'Tree', key: 'Key' };

type Brush = CanvasRenderingContext2D;
/** How many canvas pixels to one dot */
const FINE = 6;
const TURN = Math.PI * 2;
const grey = (v: number, a = 1) => { const c = Math.round(255 * Math.min(1, Math.max(0, v))); return `rgb(${c} ${c} ${c}/${a})`; };
const disc = (g: Brush, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TURN); g.fill(); };
const line = (g: Brush, points: number[][], wide: number, v: number) => {
  g.strokeStyle = grey(v);
  g.lineWidth = wide;
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
};
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const wobble = (x: number, k: number) => Math.sin(x * 0.11 + k) + 0.55 * Math.sin(x * 0.27 + 2.1 * k) + 0.3 * Math.sin(x * 0.63 + 3.7 * k) + 0.16 * Math.sin(x * 1.4 + k);

const sky = (g: Brush, w: number, h: number, x: number, y: number, r: number, stops: [number, number][]) => {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, v]) => s.addColorStop(at, grey(v)));
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
};

/** A twig that wanders from (x, y), with leaves on both sides */
function spray(g: Brush, x: number, y: number, angle: number, length: number, rng: () => number, bend: number) {
  const points = [[x, y]];
  const step = 2.2;
  const n = Math.round(length / step);
  for (let i = 0; i < n; i++) {
    angle += bend + (rng() - 0.5) * 0.16;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    points.push([x, y]);
    if (i > 1 && i % 2 === 0) for (const side of [-1, 1]) {
      if (rng() < 0.18) continue;
      const lean = angle + side * (0.55 + rng() * 0.5);
      const long = (8 + rng() * 4) * (1 - 0.35 * (i / n));
      const [u, v] = [x + Math.cos(lean) * long, y + Math.sin(lean) * long];
      const [cx, cy] = [(x + u) / 2, (y + v) / 2];
      const [px, py] = [-Math.sin(lean) * long * 0.34, Math.cos(lean) * long * 0.34];
      g.fillStyle = grey(0.02);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(cx + px, cy + py, u, v);
      g.quadraticCurveTo(cx - px, cy - py, x, y);
      g.fill();
    }
  }
  points.forEach((p, i) => { if (i) line(g, [points[i - 1], p], 1.9 * (1 - i / points.length) + 0.7, 0); });
}

/** A swallow gliding to the right and banking, seen from a little below, in units of about its longer wing */
function swallow(g: Brush, dot: number) {
  const along = (c: number[][], t: number) => [0, 1].map((k) => (1 - t) ** 3 * c[0][k] + 3 * t * (1 - t) ** 2 * c[1][k] + 3 * t * t * (1 - t) * c[2][k] + t ** 3 * c[3][k]);
  /** One solid wing, from its front edge (shoulder to tip) and back edge (tip to body), the back edge finely notched by the feathers */
  const wing = (front: number[][], back: number[][], feathers: number) => {
    const ends = Array.from({ length: feathers + 1 }, (_, i) => along(back, (i / feathers) ** 0.9));
    g.beginPath();
    g.moveTo(front[0][0], front[0][1]);
    g.bezierCurveTo(front[1][0], front[1][1], front[2][0], front[2][1], front[3][0], front[3][1]);
    ends.forEach(([x, y], i) => {
      if (!i) return;
      const [u, v] = ends[i - 1];
      // Each feather ends in a round tip a little beyond the edge
      const out = i > 1 ? 0.16 : 0;
      g.quadraticCurveTo(u + (x - u) * 0.35 + (y - v) * out * 2, v + (y - v) * 0.35 - (x - u) * out * 2, x, y);
    });
    g.closePath();
    g.fillStyle = grey(0);
    g.fill();
    // Thin lines of light between the long feathers
    g.lineCap = 'round';
    ends.forEach(([x, y], i) => {
      if (i < 2 || i > feathers - 1) return;
      const [u, v] = along(front, 0.36 + 0.36 * (1 - i / feathers));
      line(g, [[x, y], [x + (u - x) * 0.5, y + (v - y) * 0.5]], dot * 0.95, 1);
    });
  };
  wing([[0.20, 0.03], [0.34, 0.30], [0.20, 0.55], [-0.26, 0.86]], [[-0.26, 0.86], [-0.02, 0.58], [-0.04, 0.34], [-0.17, 0.05]], 5);
  wing([[0.24, -0.04], [0.42, -0.42], [0.20, -0.78], [-0.44, -1.10]], [[-0.44, -1.10], [-0.10, -0.74], [-0.06, -0.42], [-0.20, -0.04]], 7);
  // Body, round head, short bill and the forked tail, all in one outline
  g.fillStyle = grey(0);
  g.fill(new Path2D('M 0.30 -0.115 C 0.08 -0.16 -0.14 -0.12 -0.32 -0.055 C -0.52 -0.06 -0.74 -0.12 -1.02 -0.26 C -0.82 -0.09 -0.66 -0.01 -0.50 0.015 C -0.64 0.05 -0.80 0.12 -0.96 0.25 C -0.72 0.17 -0.50 0.11 -0.32 0.075 C -0.12 0.16 0.12 0.185 0.32 0.11 Z M 0.495 -0.02 L 0.60 0.04 L 0.47 0.07 Z'));
  disc(g, 0.40, -0.01, 0.122);
  // The pale belly
  g.fillStyle = grey(0.8);
  g.fill(new Path2D('M 0.17 0.06 C 0.08 0.115 -0.08 0.11 -0.23 0.045 C -0.10 0.015 0.06 -0.005 0.17 0.01 Z'));
}

/** The dark plains of the Moon, where they are: north, east and radius in degrees, and how dark */
const SEAS = [
  [33, -16, 19, 1], [28, 18, 11.5, 1], [9, 30, 13.5, 1], [17, 59, 7.5, 1], [-7, 51, 11, 0.85], [-15, 35, 5.8, 0.9], [-21, -16, 11.5, 0.85], [-24, -39, 6.8, 1], [-10, -23, 7, 0.8],
  [13, 4, 4.5, 0.8], [7, -31, 8, 0.75], [18, -56, 15, 0.95], [2, -48, 12, 0.9], [36, -58, 12, 0.85], [-8, -46, 8, 0.8], [57, -22, 5.5, 0.8], [57, -6, 5.5, 0.8], [56, 10, 5.5, 0.8], [54, 25, 5, 0.75], [2, 36, 8, 0.9],
];
/** Young craters with bright rays */
const RAYS = [[-43, -11, 5, 1], [10, -20, 4, 0.7], [8, -38, 2.6, 0.6], [24, -47, 2.4, 0.8]];
function moonLight(x: number, y: number): number {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const at = (north: number, east: number) => {
    const [n, e] = [(north * Math.PI) / 180, (east * Math.PI) / 180];
    return (Math.acos(Math.min(1, x * Math.cos(n) * Math.sin(e) + y * Math.sin(n) + z * Math.cos(n) * Math.cos(e))) * 180) / Math.PI;
  };
  const rough = 1.5 * Math.sin(x * 23 + 4 * Math.sin(y * 17)) + 1.1 * Math.sin(y * 31 + 3 * Math.sin(x * 29)) + 0.7 * Math.sin((x + y) * 57);
  let sea = 0;
  for (const [n, e, r, dark] of SEAS) sea = Math.max(sea, dark * smooth(r + 1.8, r - 1.8, at(n, e) + rough));
  let v = 0.97 - 0.66 * sea - 0.10 * (1 - z) ** 2;
  // The southern highlands are crowded with craters
  v -= 0.16 * (1 - sea) * smooth(0.55, 1, Math.sin(x * 38 + 5 * Math.sin(y * 13)) * Math.sin(y * 41 + 4 * Math.sin(x * 19)));
  for (const [n, e, r, bright] of RAYS) {
    const d = at(n, e);
    const [cx, cy] = [Math.cos((n * Math.PI) / 180) * Math.sin((e * Math.PI) / 180), Math.sin((n * Math.PI) / 180)];
    const spoke = Math.max(0, Math.cos(Math.atan2(y - cy, x - cx) * 9 + n)) ** 6;
    v += bright * (0.45 * smooth(r + 2, r - 1, d) + 0.42 * spoke * smooth(r * 9, r, d));
    if (n === -43) v -= 0.5 * smooth(2.6, 1.4, d);
  }
  return Math.min(1, v);
}

const DRAW: Record<Name, (g: Brush, w: number, h: number) => void> = {
  bird(g, w, h) {
    sky(g, w, h, w * 0.5, h * 0.46, Math.hypot(w, h) * 0.58, [[0, 1], [0.40, 0.98], [0.65, 0.76], [1, 0.42]]);
    const rng = seededRng(12);
    const s = Math.min(w, h);
    // A few thin branches in the corners, well away from the bird
    spray(g, -4, h * 0.98, -0.42, s * (w > h ? 0.44 : 0.34), rng, 0.012);
    if (w > h) spray(g, -3, h * 0.74, -0.75, s * 0.20, rng, 0.03);
    spray(g, w + 4, h * (w > h ? 0.80 : 0.86), 2.75, s * 0.30, rng, -0.02);
    if (w > h) spray(g, w + 3, h * 1.0, -2.7, s * 0.34, rng, 0.015);
    const size = Math.min(w * 0.50, h * 0.52);
    g.translate(w * 0.56, h * (w > h ? 0.52 : 0.49));
    g.rotate(-0.62);
    g.scale(size, size);
    swallow(g, 1 / size);
  },
  moon(g, w, h) {
    g.fillStyle = grey(0);
    g.fillRect(0, 0, w, h);
    const r = Math.min(w * 0.42, h * 0.40);
    const [cx, cy] = [w * 0.5, h * (w > h ? 0.455 : 0.42)];
    const halo = g.createRadialGradient(cx, cy, r, cx, cy, r * 1.75);
    halo.addColorStop(0, grey(0.26));
    halo.addColorStop(1, grey(0));
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);
    const rng = seededRng(5);
    g.fillStyle = grey(1);
    for (let i = 0; i < (w * h) / 260; i++) { const [x, y] = [Math.floor(rng() * w), Math.floor(rng() * h * 0.7)]; if (Math.hypot(x - cx, y - cy) > r * 1.2) g.fillRect(x, y, 1, 1); }
    // Worked out place by place, twice as finely as the dots
    for (let y = -r; y < r; y += 0.5) for (let x = -r; x < r; x += 0.5) if (Math.hypot(x, y) < r) { g.fillStyle = grey(moonLight(x / r, -y / r)); g.fillRect(cx + x, cy + y, 0.52, 0.52); }
    // Hills, each nearer and darker, with mist lying between them
    const ridge = (base: number, high: number, k: number, top: number, low: number) => {
      const fill = g.createLinearGradient(0, base - high, 0, base + h * 0.16);
      fill.addColorStop(0, grey(top));
      fill.addColorStop(1, grey(low));
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 0.5) g.lineTo(x, base - high * 0.5 * wobble(x * (90 / w) * 1.3, k));
      g.lineTo(w, h);
      g.fill();
    };
    ridge(h * 0.755, h * 0.07, 1.3, 0.10, 0.50);
    ridge(h * 0.845, h * 0.06, 4.4, 0.03, 0.62);
    const base = h * 0.925, high = h * 0.045;
    ridge(base, high, 7.7, 0, 0);
    // Firs along the nearest ridge
    g.fillStyle = grey(0);
    for (let x = 1; x < w; x += 2.2 + rng() * 5.5) {
      const tall = h * (0.05 + 0.085 * rng() ** 2);
      const foot = base - high * 0.5 * wobble(x * (90 / w) * 1.3, 7.7) + 1;
      for (let k = 0; k < 4; k++) {
        const y = foot - (tall * k) / 5;
        g.beginPath();
        g.moveTo(x - tall * 0.21 * (1 - k / 5), y);
        g.lineTo(x, y - tall * 0.42);
        g.lineTo(x + tall * 0.21 * (1 - k / 5), y);
        g.fill();
      }
    }
  },
  tree(g, w, h) {
    const [sx, sy] = [w * 0.5, h * 0.52];
    sky(g, w, h, sx, sy, Math.hypot(w, h) * 0.56, [[0, 1], [0.42, 0.98], [0.66, 0.74], [1, 0.38]]);
    const rng = seededRng(2);
    g.lineCap = g.lineJoin = 'round';
    const perches: number[][] = [];
    const grow = (x: number, y: number, angle: number, long: number, wide: number, left: number) => {
      const points = [[x, y]];
      const turn = (rng() - 0.5) * 0.16;
      for (let i = 0; i < 4; i++) {
        // Branches bend back towards the light
        angle += turn + (rng() - 0.5) * 0.20 - 0.035 * Math.sin(angle + Math.PI / 2) * (left < 5 ? 1.6 : 0.4);
        x += (Math.cos(angle) * long) / 4;
        y += (Math.sin(angle) * long) / 4;
        points.push([x, y]);
      }
      points.forEach((p, i) => { if (i) line(g, [points[i - 1], p], Math.max(0.85, wide * (1 - 0.075 * i)), 0); });
      if (!left) { if (rng() < 0.3) perches.push([x, y]); return; }
      const thin = wide * 0.7;
      const spread = (left > 5 ? 0.52 : 0.38) + rng() * 0.26;
      const share = 0.45 + rng() * 0.2;
      grow(x, y, angle - spread * share * 1.6, long * (0.76 + rng() * 0.12), thin * (1.08 - share * 0.3), left - 1);
      grow(x, y, angle + spread * (1 - share) * 1.6, long * (0.74 + rng() * 0.12), thin * (0.85 + share * 0.2), left - 1);
      if (left < 6 && rng() < 0.4) grow(points[2][0], points[2][1], angle + (rng() < 0.5 ? -1 : 1) * (0.6 + rng() * 0.4), long * 0.6, thin * 0.5, Math.max(0, left - 2));
    };
    const s = Math.min(w * 0.98, h);
    const foot = h * 0.93;
    grow(w * 0.49, foot, -Math.PI / 2 - 0.03, s * 0.185, s * 0.088, 7);
    // Roots, a low rise and grass
    g.fillStyle = grey(0);
    g.beginPath();
    g.moveTo(w * 0.49 - s * 0.16, h);
    g.quadraticCurveTo(w * 0.49 - s * 0.045, foot, w * 0.49 - s * 0.038, foot - s * 0.10);
    g.lineTo(w * 0.49 + s * 0.036, foot - s * 0.10);
    g.quadraticCurveTo(w * 0.49 + s * 0.05, foot, w * 0.49 + s * 0.18, h);
    g.fill();
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x++) g.lineTo(x, h * 0.965 - h * 0.03 * Math.exp(-(((x - w * 0.5) / (w * 0.3)) ** 2)) - 0.35 * wobble(x * 2.3, 2));
    g.lineTo(w, h);
    g.fill();
    for (let x = 0; x < w; x += 1.3) line(g, [[x, h * 0.98], [x + (rng() - 0.5) * 2.5, h * 0.955 - rng() * 3.5]], 0.6, 0);
    // Some birds in it, and some leaving
    const perched = (x: number, y: number, way: number) => {
      g.save();
      g.translate(x, y - 1.3);
      g.scale(way, 1);
      g.fillStyle = grey(0);
      g.fill(new Path2D('M -3.6 1.7 L -1 0.4 C -0.8 -0.9 0.4 -1.5 1.0 -1.7 C 1.2 -2.7 2.4 -2.8 2.7 -2.0 L 3.6 -1.7 L 2.6 -1.4 C 2.6 0.4 1.4 1.6 0 1.6 Z'));
      g.restore();
    };
    perches.sort((a, b) => a[1] - b[1]);
    for (const k of [1, 9, 24]) if (perches[k]) perched(perches[k][0], perches[k][1], k % 2 ? 1 : -1);
    const flying = (x: number, y: number, size: number) => {
      g.strokeStyle = grey(0);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x - size, y - size * 0.35);
      g.quadraticCurveTo(x - size * 0.45, y - size * 0.55, x, y);
      g.quadraticCurveTo(x + size * 0.5, y - size * 0.75, x + size * 1.05, y - size * 0.55);
      g.stroke();
      g.fillStyle = grey(0);
      g.beginPath();
      g.ellipse(x + 0.2, y + 0.1, 1.5, 0.75, 0.3, 0, TURN);
      g.fill();
    };
    for (const [x, y, z] of w > h ? [[0.075, 0.44, 4.2], [0.13, 0.36, 3.2], [0.11, 0.60, 3.4], [0.93, 0.42, 3.6]] : [[0.16, 0.24, 3.4], [0.27, 0.17, 2.8], [0.84, 0.25, 3.2]]) flying(w * x, h * y, z);
  },
  key(g, w, h) {
    // Folds of dark cloth
    sky(g, w, h, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.52, [[0, 0.20], [0.7, 0.10], [1, 0]]);
    const wide = w > h;
    const length = wide ? Math.min(w * 0.86, h * 1.25) : h * 0.82;
    g.translate(w * 0.5, h * (wide ? 0.54 : 0.55));
    g.rotate(wide ? -0.42 : -Math.PI / 2 + 0.22);
    g.scale(length / 2, length / 2);
    const dot = 2 / length;
    /** A round bar of metal: dark at the rims, bright along one side */
    const bar = (path: Path2D, thick: number) => {
      g.lineCap = g.lineJoin = 'round';
      for (const [part, v, off] of [[1, 0, 0], [0.80, 0.50, 0], [0.56, 0.92, -0.08], [0.26, 1, -0.14]]) {
        g.save();
        g.translate(off * thick * 0.4, off * thick);
        g.strokeStyle = grey(v);
        g.lineWidth = part * thick + (part === 1 ? 1.6 * dot : 0);
        g.stroke(path);
        g.restore();
      }
    };
    const shadow = new Path2D('M -0.42 0.05 L 0.86 0.05');
    g.strokeStyle = grey(0);
    g.lineWidth = 0.16;
    g.stroke(shadow);
    // The handle: a pierced rose of four loops in a ring, with scrolls inside and a small crown
    const c = -0.66;
    const ring = new Path2D();
    ring.arc(c, 0, 0.285, 0, TURN);
    bar(ring, 0.062);
    for (let k = 0; k < 4; k++) {
      const a = (k * TURN) / 4 + TURN / 8;
      const loop = new Path2D();
      loop.arc(c + 0.125 * Math.cos(a), 0.125 * Math.sin(a), 0.088, 0, TURN);
      bar(loop, 0.036);
    }
    for (let k = 0; k < 8; k++) {
      const a = (k * TURN) / 8;
      if (k === 0) continue;
      g.fillStyle = grey(0);
      disc(g, c + 0.345 * Math.cos(a), 0.345 * Math.sin(a), 0.046 + dot);
      g.fillStyle = grey(0.95);
      disc(g, c + 0.345 * Math.cos(a), 0.345 * Math.sin(a), 0.042);
    }
    g.fillStyle = grey(0);
    disc(g, c, 0, 0.055 + dot);
    g.fillStyle = grey(1);
    disc(g, c, 0, 0.05);
    // The stem, turned with rings
    bar(new Path2D('M -0.36 0 L 0.93 0'), 0.088);
    for (const [x, tall, thick] of [[-0.345, 0.17, 0.05], [-0.275, 0.13, 0.038], [-0.215, 0.20, 0.05], [0.42, 0.13, 0.036], [0.93, 0.12, 0.045]]) bar(new Path2D(`M ${x} ${-tall / 2} L ${x} ${tall / 2}`), thick);
    // The bit, cut for the wards of its lock
    const bit = new Path2D('M 0.50 0.045 L 0.50 0.40 L 0.60 0.40 L 0.60 0.30 L 0.655 0.30 L 0.655 0.40 L 0.745 0.40 L 0.745 0.245 L 0.79 0.245 L 0.79 0.40 L 0.885 0.40 L 0.885 0.045 Z M 0.565 0.12 L 0.565 0.20 L 0.63 0.20 L 0.63 0.12 Z M 0.70 0.10 L 0.70 0.175 L 0.82 0.175 L 0.82 0.10 Z');
    g.strokeStyle = grey(0);
    g.lineWidth = 2.4 * dot;
    g.stroke(bit);
    const shine = g.createLinearGradient(0.5, 0.05, 0.88, 0.42);
    [[0, 0.70], [0.35, 1], [0.7, 0.86], [1, 0.5]].forEach(([at, v]) => shine.addColorStop(at, grey(v)));
    g.fillStyle = shine;
    g.fill(bit, 'evenodd');
  },
};

const CRISP: Record<Name, number> = { bird: 1.7, moon: 1.15, tree: 1.7, key: 1.25 };

/** One bit for each dot, reading order, 1 where the picture is dark */
export function draw(name: Name, across: number, down: number): Uint8Array {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [across * FINE, down * FINE];
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) return new Uint8Array(across * down);
  g.scale(FINE, FINE);
  DRAW[name](g, across, down);
  const { data } = g.getImageData(0, 0, canvas.width, canvas.height);
  const tone = Float32Array.from({ length: across * down }, (_, i) => {
    let sum = 0;
    for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) sum += data[4 * ((Math.floor(i / across) * FINE + v) * canvas.width + (i % across) * FINE + u)];
    const t = sum / (255 * FINE * FINE);
    // More contrast where the drawing is all lines, so that lines stay lines
    return Math.min(1, Math.max(0, 0.5 + (t - 0.5) * CRISP[name]));
  });
  // What each dot gets wrong by being only light or dark is made up for by its neighbours (Floyd and Steinberg)
  const dark = new Uint8Array(across * down);
  for (let y = 0; y < down; y++) for (let k = 0; k < across; k++) {
    const way = y % 2 ? -1 : 1;
    const x = way > 0 ? k : across - 1 - k;
    const i = y * across + x;
    const light = tone[i] > 0.5 ? 1 : 0;
    dark[i] = 1 - light;
    const off = tone[i] - light;
    for (const [u, v, part] of [[way, 0, 7], [-way, 1, 3], [0, 1, 5], [way, 1, 1]]) {
      if (x + u >= 0 && x + u < across && y + v < down) tone[(y + v) * across + x + u] += (off * part) / 16;
    }
  }
  return dark;
}

/** The screens are pierced only inside a pointed arch: 1 for each dot that lies in it */
export function arch(across: number, down: number): Uint8Array {
  return Uint8Array.from({ length: across * down }, (_, i) => {
    const u = Math.abs(((i % across) + 0.5) / across - 0.5) * 2;
    const high = 0.62 * (1 - u ** 2.4) ** 0.6 + 0.38 * (1 - u) ** 1.3;
    return (Math.floor(i / across) + 0.5) / across >= (0.25 * Math.min(across, down) * (1 - high)) / across ? 1 : 0;
  });
}
