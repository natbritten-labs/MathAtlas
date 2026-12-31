/**
 * The lacework: the pierced plate that turns above the horizon. Its outline is our own, but every pointer ends on a star
 * and the ring inside follows the Sun's path. Units: the equator has radius 1, x runs to right ascension 0 and y to 6 hours.
 */
import { EDGE, OBLIQUITY, STARS, direction, project, reach, type Star } from '@/lib/geometry/astrolabe';

type P = [number, number];
interface Stem { points: P[]; widths: number[] }

/** The outer ring lies inside the Tropic of Capricorn, the edge of the drawing */
const RIM = { outer: EDGE, inner: EDGE - 0.072 };
/** The Sun's path on the brass. The outer edge of its ring is the true circle. */
export const PATH = { y: -(EDGE - reach(OBLIQUITY)) / 2, radius: (EDGE + reach(OBLIQUITY)) / 2, wide: 0.115 };

/** Stars that have a pointer of their own */
const POINTED = ['Sirius', 'Rigel', 'Betelgeuse', 'Aldebaran', 'Capella', 'Procyon', 'Pollux', 'Regulus', 'Alphard', 'Algorab', 'Spica', 'Arcturus', 'Alphecca',
  'Unukalhai', 'Rasalhague', 'Vega', 'Altair', 'Deneb', 'Enif', 'Markab', 'Diphda', 'Menkar', 'Algol', 'Mirach', 'Alkaid', 'Dubhe', 'Sabik', 'Hamal', 'Denebola', 'Zubeneschamali', 'Sadalsuud'];

const placeOf = ({ ra, dec }: Star): P => project(direction(ra, dec));

const TAU = 2 * Math.PI;
const mirror = (stem: Stem): Stem => ({ points: stem.points.map(([x, y]) => [-x, y]), widths: stem.widths });

/** A tendril that winds in to an eye, from the point of its circle in direction `from` */
function volute(cx: number, cy: number, radius: number, from: number, sense: 1 | -1, turns: number, width: number): Stem {
  const points: P[] = [];
  const widths: number[] = [];
  const n = Math.ceil(turns * 64);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // Nearly a circle at first, so that it leans on its neighbours, then winding in
    const r = radius * (1 - 0.80 * t ** 1.25);
    const a = from + sense * t * turns * TAU;
    points.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    widths.push(width * (1 - 0.45 * t));
  }
  return { points, widths };
}

/** A smooth stroke along a cubic curve, as wide as `width` says from end to end */
function curve(a: P, b: P, c: P, d: P, width: (t: number) => number, n = 28): Stem {
  const points: P[] = [];
  const widths: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = 1 - t;
    const k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    points.push([k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]]);
    widths.push(width(t));
  }
  return { points, widths };
}

/** A leaf from a point in a direction, bending to one side as it goes */
function leaf([x, y]: P, angle: number, length: number, wide: number, bend: number): Stem {
  const tip: P = [x + length * Math.cos(angle + bend), y + length * Math.sin(angle + bend)];
  return curve([x, y], [x + 0.4 * length * Math.cos(angle), y + 0.4 * length * Math.sin(angle)],
    [x + 0.75 * length * Math.cos(angle + 0.35 * bend), y + 0.75 * length * Math.sin(angle + 0.35 * bend)], tip,
    (t) => wide * Math.sin(Math.PI * t ** 0.72) ** 0.9 + 0.012 * (1 - t), 18);
}

/** The scrolls of the right half; the left half is their mirror image */
function scrolls(): { vines: Stem[]; leaves: Stem[]; eyes: P[] } {
  const vines: Stem[] = [];
  const leaves: Stem[] = [];
  const eyes: P[] = [];
  /** A short tie to a ring that passes close by, so that the whole hangs together */
  const tie = (cx: number, cy: number, r: number, ringY: number, ring: number, inside: boolean) => {
    const d = Math.hypot(cx, cy - ringY);
    const gap = inside ? ring - d - r : d - ring - r;
    if (gap > 0.11) return;
    const [ux, uy] = [(cx / d) * (inside ? 1 : -1), ((cy - ringY) / d) * (inside ? 1 : -1)];
    const [a, b]: P[] = [[cx + ux * (r - 0.02), cy + uy * (r - 0.02)], [cx + ux * (r + gap + 0.015), cy + uy * (r + gap + 0.015)]];
    vines.push(curve(a, a, b, b, (t) => 0.026 + 0.024 * (2 * t - 1) ** 2, 8));
  };
  const add = (cx: number, cy: number, r: number, from: number, sense: 1 | -1, turns = 1.6, width = 0.05) => {
    const v = volute(cx, cy, r, from, sense, turns, width);
    vines.push(v);
    const n = v.points.length;
    // A flower where it ends
    const [e, f] = [v.points[n - 2], v.points[n - 1]];
    const out = Math.atan2(f[1] - e[1], f[0] - e[0]) + sense * 0.5;
    eyes.push(f);
    if (r > 0.09) for (const [a, l] of [[-1.35, 0.26], [-0.62, 0.34], [0.05, 0.38], [0.72, 0.34], [1.45, 0.26]]) leaves.push(leaf(f, out + a, r * l, r * 0.115, a * 0.25));
    const at = (t: number) => {
      const i = Math.min(n - 2, Math.floor(t * n));
      const [p, q] = [v.points[i], v.points[i + 1]];
      return { p, along: Math.atan2(q[1] - p[1], q[0] - p[0]) };
    };
    // Split leaves on the inside of the outer turn, each a long blade with a short curl behind it
    for (const [t, long] of [[0.07, 0.40], [0.19, 0.46], [0.31, 0.44], [0.43, 0.38], [0.56, 0.28]]) {
      const { p, along } = at(t);
      leaves.push(leaf(p, along + sense * 0.30, r * long, r * 0.17, sense * 0.95), leaf(p, along + sense * 0.95, r * long * 0.55, r * 0.10, sense * 0.9));
    }
    // And a few outside it, where the scrolls leave a corner
    for (const t of [0.13, 0.27, 0.40]) {
      const { p, along } = at(t);
      if (r > 0.12) leaves.push(leaf(p, along - sense * 0.35, r * 0.36, r * 0.12, -sense * 0.75));
    }
    if (Math.hypot(cx, cy - PATH.y) < PATH.radius) tie(cx, cy, r, PATH.y, PATH.radius - PATH.wide, true);
    else { tie(cx, cy, r, PATH.y, PATH.radius, false); tie(cx, cy, r, 0, RIM.inner, true); }
    return v;
  };
  // Inside the Sun's path
  add(0.455, -0.775, 0.345, 2.35, -1, 1.75, 0.054);
  add(0.150, -1.225, 0.120, 1.45, 1, 1.4, 0.034);
  add(0.685, -0.215, 0.190, -2.4, 1, 1.6, 0.040);
  add(0.40, 0.255, 0.215, -2.55, -1, 1.6, 0.042);
  add(0.775, 0.130, 0.100, 2.6, 1, 1.4, 0.030);
  // The running scroll between the Sun's path and the rim, smaller and smaller into the horns
  const chain: [number, number, number][] = [[0.375, 1.035, 0.335], [0.945, 0.685, 0.268], [1.230, 0.195, 0.196], [1.287, -0.205, 0.142], [1.232, -0.525, 0.106], [1.132, -0.780, 0.078], [1.020, -0.975, 0.054]];
  let before: P = [0, 0.80];
  let last: Stem | null = null;
  chain.forEach(([x, y, r], i) => {
    const sense = i % 2 ? 1 : -1;
    const from = Math.atan2(before[1] - y, before[0] - x);
    const wide = 0.050 * (r / 0.335) ** 0.45;
    const v = add(x, y, r, from, sense, i > 3 ? 1.3 : 1.7, wide);
    if (last) {
      // The vine runs on from one scroll into the next
      const k = Math.floor(last.points.length * 0.10);
      const [a, b] = [last.points[k], last.points[k + 1]];
      const [c, d] = [v.points[0], v.points[1]];
      const reachOut = 0.45 * Math.hypot(c[0] - a[0], c[1] - a[1]);
      const unit = ([p, q]: P, [s, t]: P): P => { const l = Math.hypot(s - p, t - q); return [((s - p) / l) * reachOut, ((t - q) / l) * reachOut]; };
      const [u, w] = [unit(a, b), unit(c, d)];
      vines.push(curve(a, [a[0] + u[0], a[1] + u[1]], [c[0] - w[0], c[1] - w[1]], c, () => wide));
    }
    last = v;
    before = [x, y];
  });
  // From the hub into the scrolls
  vines.push(curve([0.03, -0.09], [0.05, -0.32], [0.08, -0.46], [0.213, -0.530], (t) => 0.050 + 0.01 * t));
  vines.push(curve([0.0, -0.62], [0.0, -0.85], [0.04, -1.08], [0.164, -1.106], () => 0.034));
  vines.push(curve([0.06, 0.05], [0.12, 0.09], [0.17, 0.11], [0.222, 0.135], () => 0.040));
  vines.push(curve([0.09, -0.05], [0.25, -0.12], [0.36, -0.36], [0.545, -0.343], () => 0.036));
  // Buds along the solstice bar
  for (const [y, l] of [[-0.30, 0.13], [-0.70, 0.15], [-1.00, 0.10], [0.30, 0.13], [0.46, 0.10], [0.84, 0.12]]) leaves.push(leaf([0, y], y > 0 ? 1.15 : -1.15, l, 0.042, y > 0 ? -0.8 : 0.8));
  for (const [x, l] of [[0.28, 0.12], [0.48, 0.11]]) leaves.push(leaf([x, 0], -0.4, l, 0.036, -0.7), leaf([x, 0], 0.4, l * 0.8, 0.030, 0.7));
  return { vines, leaves, eyes };
}

/** The crest above the brass, of the same leaves and tendrils, up to the neck that holds the shackle */
export function crest(): Stem[] {
  const half: Stem[] = [];
  let before: P = [0, 2.02];
  ([[0.250, 1.940, 0.165], [0.540, 1.800, 0.145], [0.775, 1.655, 0.105]] as const).forEach(([x, y, r], i) => {
    const sense = i % 2 ? 1 : -1;
    const v = volute(x, y, r, Math.atan2(before[1] - y, before[0] - x), sense, 1.5, 0.050 - 0.006 * i);
    half.push(v);
    for (const t of [0.10, 0.24, 0.38, 0.52]) {
      const k = Math.floor(t * v.points.length);
      const [p, q] = [v.points[k], v.points[k + 1]];
      const along = Math.atan2(q[1] - p[1], q[0] - p[0]);
      half.push(leaf(p, along - sense * 0.4, r * 0.55, r * 0.24, -sense * 0.8), leaf(p, along + sense * 0.4, r * 0.40, r * 0.17, sense * 0.8));
    }
    half.push(leaf(v.points[v.points.length - 1], 1.2, r * 0.36, r * 0.3, 0.3));
    before = [x, y];
  });
  // A bud between them, held by two ribs that meet in the neck
  half.push(curve([0.055, 1.78], [0.10, 1.90], [0.10, 2.10], [0.022, 2.25], (t) => 0.030 + 0.016 * t));
  half.push(leaf([0, 1.80], 1.15, 0.13, 0.034, 0.5));
  return [...half, ...half.map(mirror), leaf([0, 1.79], Math.PI / 2, 0.36, 0.085, 0), curve([0, 2.2], [0, 2.22], [0, 2.25], [0, 2.27], () => 0.085)];
}

/** All of the lacework, once */
export function design() {
  const half = scrolls();
  const vines = [...half.vines, ...half.vines.map(mirror)];
  const leaves = [...half.leaves, ...half.leaves.map(mirror)];
  const eyes: P[] = [...half.eyes, ...half.eyes.map(([x, y]): P => [-x, y])];
  // The bar of the solstices, and the bar of the equinoxes
  vines.push(curve([0, 0.09], [0, 0.3], [0, 0.45], [0, 0.6], () => 0.040), curve([0, -0.09], [0, -0.6], [0, -1.0], [0, -1.42], (t) => 0.050 - 0.012 * t));
  vines.push(curve([0, 0.64], [0, 0.9], [0, 1.2], [0, 1.47], () => 0.046));
  for (const s of [-1, 1]) vines.push(curve([0.09 * s, 0], [0.3 * s, 0], [0.6 * s, 0], [0.93 * s, 0], () => 0.034));
  // The palmette above the Sun's highest place
  for (const s of [-1, 1]) for (const [a, l] of [[0.42, 0.25], [0.85, 0.19]]) leaves.push(leaf([0, 1.30], Math.PI / 2 - s * a, l * 0.62, 0.045, -s * 0.5));

  // Every pointer grows from the nearest vine that gives it room
  const roots: { at: P; along: number; wide: number }[] = [];
  for (const { points, widths } of vines) for (let i = 1; i < points.length - 1; i++) {
    roots.push({ at: points[i], along: Math.atan2(points[i + 1][1] - points[i - 1][1], points[i + 1][0] - points[i - 1][0]), wide: widths[i] });
  }
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * TAU;
    for (const [cy, r] of [[PATH.y, PATH.radius - 0.02], [PATH.y, PATH.radius - PATH.wide + 0.02], [0, RIM.inner + 0.02]]) {
      roots.push({ at: [r * Math.cos(a), cy + r * Math.sin(a)], along: a + Math.PI / 2, wide: 0.03 });
    }
  }
  const pointers = STARS.filter((s) => POINTED.includes(s.name)).map((star) => {
    const tip = placeOf(star);
    let best = roots[0];
    let least = Infinity;
    for (const root of roots) {
      const d = Math.hypot(root.at[0] - tip[0], root.at[1] - tip[1]);
      const cost = Math.abs(d - 0.15) + (d < 0.085 ? 1 : 0);
      if (cost < least) { least = cost; best = root; }
    }
    const [x, y] = best.at;
    const d = Math.hypot(tip[0] - x, tip[1] - y);
    const to = Math.atan2(tip[1] - y, tip[0] - x);
    // It leaves along the vine and swings round to the star
    const way = Math.cos(best.along - to) >= 0 ? best.along : best.along + Math.PI;
    const lean = Math.atan2(Math.sin(way - to), Math.cos(way - to)) * 0.75;
    const stem = curve([x, y], [x + 0.42 * d * Math.cos(to + lean), y + 0.42 * d * Math.sin(to + lean)], [x + 0.7 * d * Math.cos(to - 0.1 * lean), y + 0.7 * d * Math.sin(to - 0.1 * lean)], tip,
      (t) => 0.028 * (1 - t) + 0.058 * Math.sin(Math.PI * t ** 0.8) ** 1.4, 26);
    return { star, stem };
  });
  return { vines, leaves, eyes, pointers };
}

/** Fill a stroke of changing width, round at both ends */
export function brush(ctx: CanvasRenderingContext2D, { points, widths }: Stem, scale = 1) {
  const n = points.length;
  const sides: [P[], P[]] = [[], []];
  for (let i = 0; i < n; i++) {
    const [p, q] = [points[Math.max(0, i - 1)], points[Math.min(n - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nx, ny] = [(-(q[1] - p[1]) / l) * widths[i] * 0.5 * scale, ((q[0] - p[0]) / l) * widths[i] * 0.5 * scale];
    sides[0].push([points[i][0] + nx, points[i][1] + ny]);
    sides[1].push([points[i][0] - nx, points[i][1] - ny]);
  }
  ctx.beginPath();
  [...sides[0], ...sides[1].reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  for (const i of [0, n - 1]) { ctx.beginPath(); ctx.arc(points[i][0], points[i][1], Math.max(0.001, widths[i] * 0.5 * scale), 0, TAU); ctx.fill(); }
}

const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
function band(ctx: CanvasRenderingContext2D, y: number, outer: number, inner: number) {
  ctx.beginPath();
  ctx.arc(0, y, outer, 0, TAU);
  ctx.arc(0, y, inner, 0, TAU, true);
  ctx.fill();
}

type Design = ReturnType<typeof design>;

/** The metal, in white. The context is scaled to the units above. */
export function drawMetal(ctx: CanvasRenderingContext2D, { vines, leaves, eyes, pointers }: Design) {
  ctx.fillStyle = '#fff';
  band(ctx, 0, RIM.outer, RIM.inner);
  band(ctx, PATH.y, PATH.radius, PATH.radius - PATH.wide);
  dot(ctx, 0, 0, 0.115);
  for (const s of [...vines, ...leaves]) brush(ctx, s);
  for (const [x, y] of eyes) dot(ctx, x, y, 0.020);
  for (const { stem } of pointers) { brush(ctx, stem); dot(ctx, stem.points[0][0], stem.points[0][1], 0.022); }
}

/** The veins, as thin lines cut into the metal */
export function drawVeins(ctx: CanvasRenderingContext2D, { vines, leaves, pointers }: Design) {
  ctx.strokeStyle = '#fff';
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (points: P[], from: number, to: number, w: number) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    points.slice(Math.floor(from * points.length), Math.ceil(to * points.length)).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  // The ring of the Sun's path keeps its face free for its own marks
  ctx.save();
  ctx.beginPath();
  ctx.rect(-2, -2, 4, 4);
  ctx.arc(0, PATH.y, PATH.radius, 0, TAU);
  ctx.arc(0, PATH.y, PATH.radius - PATH.wide, 0, TAU);
  ctx.clip('evenodd');
  for (const s of leaves) line(s.points, 0.1, 0.8, 0.006);
  for (const s of vines) line(s.points, 0.02, 0.98, 0.006);
  for (const { stem } of pointers) line(stem.points, 0.12, 0.86, 0.007);
  ctx.restore();
}
