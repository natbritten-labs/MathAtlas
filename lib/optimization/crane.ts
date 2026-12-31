/**
 * A red-crowned crane drawn as closed lines, as in a woodcut. Every piece of the bird is filled with contours of the
 * part of it that can be seen, one inside the other: many in the black feathers, one in the white ones. The marks on
 * the ice are dots set along these lines, closer together along a line than one line is to the next. A short route
 * through the marks therefore follows the lines, and has to step across only once for each.
 * Units are decimetres on the ice, with y up the picture.
 */
type P = [number, number];
/** Later pieces lie on top and hide what is under their outline. */
interface Piece {
  outline: P[];
  /** How far in from the edge each contour runs */
  levels: number[];
  /** Closed lines of its own, which nothing covers */
  extra?: P[][];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: P, b: P, s = 1): P => [a[0] + b[0] * s, a[1] + b[1] * s];
const towards = (degrees: number): P => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];

/** A value between b and c on a smooth curve through a, b, c and d */
const glide = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** The value at q (0 to 1) of something given at evenly spaced places */
function keyed(keys: number[], q: number) {
  const t = Math.min(0.999999, Math.max(0, q)) * (keys.length - 1);
  const i = Math.floor(t);
  const key = (k: number) => keys[Math.min(keys.length - 1, Math.max(0, k))];
  return glide(key(i - 1), key(i), key(i + 1), key(i + 2), t - i);
}
const path = (points: P[], q: number): P => [keyed(points.map((p) => p[0]), q), keyed(points.map((p) => p[1]), q)];

/** `count` contours, the first at `edge` and the others `step` apart */
const nested = (count: number, edge: number, step: number) => Array.from({ length: count }, (_, k) => edge + k * step);

interface FeatherShape {
  base: P; angle: number; length: number; width: number;
  /** How far the tip swings sideways, as a share of the length */
  bend: number;
  /** 2 for a pointed tip, 6 for a blunt one */
  blunt: number;
  levels: number[];
}

function feather({ base, angle, length, width, bend, blunt, levels }: FeatherShape): Piece {
  const [along, across] = [towards(angle), towards(angle + 90)];
  const point = (u: number, v: number): P => {
    const slope = 2 * bend * u;
    const size = Math.hypot(1, slope);
    const middle = add(add(base, along, length * u), across, bend * length * u * u);
    return add(middle, [(across[0] - along[0] * slope) / size, (across[1] - along[1] * slope) / size], v);
  };
  // Closer steps near the tip, where the outline turns
  const us = Array.from({ length: 41 }, (_, i) => 1 - (1 - i / 40) ** 1.7);
  const half = (u: number) => (width / 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(0.5, u))) * Math.sqrt(1 - u ** blunt);
  return { outline: [...us.map((u) => point(u, half(u))), ...us.slice(0, -1).reverse().map((u) => point(u, -half(u)))], levels };
}

/** A row of feathers along a bone, given by a few values from the first to the last */
interface Row { count: number; along: P[]; from?: number; to?: number; angle: number[]; length: number[]; width: number[]; bend: number[]; blunt: number; levels: number[] }
const row = (r: Row): Piece[] => Array.from({ length: r.count }, (_, i) => {
  const q = i / (r.count - 1);
  return feather({
    base: path(r.along, lerp(r.from ?? 0, r.to ?? 1, q)), angle: keyed(r.angle, q), length: keyed(r.length, q), width: keyed(r.width, q), bend: keyed(r.bend, q),
    blunt: r.blunt, levels: r.levels,
  });
});

const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);

/** A point beside a middle line, `v` half-widths to its left */
function beside(middle: P[], halves: number[], q: number, v: number): P {
  const [a, b] = [path(middle, Math.max(0, q - 0.004)), path(middle, Math.min(1, q + 0.004))];
  const size = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return add(path(middle, q), [-(b[1] - a[1]) / size, (b[0] - a[0]) / size], v * keyed(halves, q));
}

/** A long shape around a middle line. `slivers` are thin loops inside it, between two places across it, wherever they fit. */
function limb(middle: P[], halves: number[], levels: number[], slivers: [number, number][] = [], least = 0): Piece {
  const qs = steps(120);
  const side = (v: number) => qs.map((q) => beside(middle, halves, q, v));
  return {
    outline: [...side(1), ...side(-1).reverse()], levels,
    extra: slivers.map(([low, high]) => {
      const room = qs.filter((q) => keyed(halves, q) * (high - low) >= least);
      return sliver(middle, halves, [room[0], room[room.length - 1]], (low + high) / 2, (high - low) / 2);
    }),
  };
}

/** A thin loop beside a middle line, closing gently at both ends */
function sliver(middle: P[], halves: number[], [from, to]: [number, number], v: number, thick: number): P[] {
  const side = (sign: number) => steps(80).map((t) => beside(middle, halves, lerp(from, to, t), v + sign * thick * Math.sqrt(1 - Math.abs(2 * t - 1) ** 4)));
  return [...side(1), ...side(-1).reverse()];
}

/** The white feathers over the roots of the black ones: a band along the bone that ends in scallops */
function scallops(bone: P[], angles: number[], count: number, depth: number[], bulge: number, levels: number[]): Piece {
  const at = (q: number, d: number) => add(path(bone, q), towards(keyed(angles, q)), d);
  const edge = Array.from({ length: count }, (_, i) => steps(14).slice(0, -1).map((t): P => {
    const [q0, q1] = [i / count, (i + 1) / count];
    const [a, b] = [at(q0, keyed(depth, q0)), at(q1, keyed(depth, q1))];
    const size = Math.min(1, 0.45 + 2.2 * q0) * bulge * (1 - Math.abs(2 * t - 1) ** 2.4) ** 0.6;
    return add(lerp2(a, b, t), towards(keyed(angles, (q0 + q1) / 2)), size);
  })).flat();
  return { outline: [...edge, at(1, keyed(depth, 1)), ...steps(30).reverse().map((q) => path(bone, q))], levels };
}
const lerp2 = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Distance from an outline, positive inside it */
function depth([x, y]: P, outline: P[]) {
  let best = Infinity;
  let within = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[j];
    const [bx, by] = outline[i];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within;
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2);
  }
  return within ? Math.sqrt(best) : -Math.sqrt(best);
}

const GRID = 1.5;

/** The closed lines at the given distances inside the part of a piece that can be seen */
function contours(piece: Piece, over: Piece[]): P[][] {
  const box = ({ outline }: Piece) => [0, 1].flatMap((k) => [Math.min(...outline.map((p) => p[k])), Math.max(...outline.map((p) => p[k]))]);
  const [left, right, low, high] = box(piece);
  const most = piece.levels[piece.levels.length - 1] + GRID;
  const covers = over.filter((o) => { const b = box(o); return b[0] < right + most && b[1] > left - most && b[2] < high + most && b[3] > low - most; });
  const [w, h] = [Math.ceil((right - left) / GRID) + 3, Math.ceil((high - low) / GRID) + 3];
  const field = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p: P = [left + ((i % w) - 1) * GRID, low + (Math.floor(i / w) - 1) * GRID];
    let d = depth(p, piece.outline);
    for (const o of covers) { if (d <= 0) break; d = Math.min(d, -depth(p, o.outline)); }
    field[i] = d;
  }
  return piece.levels.flatMap((level) => {
    // Marching squares: each crossing of a grid edge leads to the next, with the higher ground on the left
    const next = new Map<number, number>();
    const above = (i: number) => field[i] > level;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const i = y * w + x;
      const corners = [i, i + 1, i + w + 1, i + w];
      // Edges by their lower corner: even numbers run along x and odd ones along y
      const edges = [2 * i, 2 * (i + 1) + 1, 2 * (i + w), 2 * i + 1];
      const [ups, downs]: [number[], number[]] = [[], []];
      for (let k = 0; k < 4; k++) {
        const [a, b] = [above(corners[k]), above(corners[(k + 1) % 4])];
        if (a && !b) ups.push(edges[k]);
        if (!a && b) downs.push(edges[k]);
      }
      if (ups.length === 1) next.set(ups[0], downs[0]);
      if (ups.length === 2) { for (const u of ups) next.set(u, edges[(edges.indexOf(u) + 3) % 4]); }
    }
    const place = (e: number): P => {
      const i = e >> 1;
      const j = e & 1 ? i + w : i + 1;
      const t = (level - field[i]) / (field[j] - field[i]);
      return [left + ((i % w) - 1 + (e & 1 ? 0 : t)) * GRID, low + (Math.floor(i / w) - 1 + (e & 1 ? t : 0)) * GRID];
    };
    const lines: P[][] = [];
    while (next.size) {
      const line: P[] = [];
      let e: number | undefined = next.keys().next().value;
      while (e !== undefined && next.has(e)) { line.push(place(e)); const to: number = next.get(e)!; next.delete(e); e = to; }
      lines.push(line);
    }
    return lines;
  });
}

/** Dots `gap` apart around a closed line, leaving out thin places where its two sides come closer than `apart` */
function dotted(line: P[], gap: number, apart: number, least: number): P[] {
  const even = (count: number, from: P[]) => {
    const sizes = from.map((p, i) => Math.hypot(from[(i + 1) % from.length][0] - p[0], from[(i + 1) % from.length][1] - p[1]));
    const step = sizes.reduce((sum, s) => sum + s, 0) / count;
    const found: P[] = [];
    let k = 0;
    let gone = 0;
    for (let m = 0; m < count; m++) {
      while (k < from.length - 1 && gone + sizes[k] < step * m) gone += sizes[k++];
      found.push(lerp2(from[k], from[(k + 1) % from.length], sizes[k] ? (step * m - gone) / sizes[k] : 0));
    }
    return found;
  };
  const round = (points: P[]) => points.reduce((sum, p, i) => sum + Math.hypot(points[(i + 1) % points.length][0] - p[0], points[(i + 1) % points.length][1] - p[1]), 0);
  const total = round(line);
  if (total < least) return [];
  const fine = even(Math.ceil(total), line);
  const n = fine.length;
  const wide = fine.filter((p, i) => !fine.some((q, j) => {
    const along = Math.min(Math.abs(i - j), n - Math.abs(i - j));
    return along > apart * 2.2 && Math.hypot(p[0] - q[0], p[1] - q[1]) < apart;
  }));
  if (wide.length < least) return [];
  return even(Math.round(round(wide) / gap), wide);
}

interface Hand { gap: number; apart: number; least: number }
function dots(pieces: Piece[], { gap, apart, least }: Hand): P[] {
  const lines = pieces.flatMap((piece, i) => [...contours(piece, pieces.slice(i + 1)), ...(piece.extra ?? [])]);
  // A little higher than life, because the lake is seen at a slant
  return lines.flatMap((line) => dotted(line, gap, apart, least)).map((p) => [p[0], p[1] * 1.1]);
}

/** Angles are given for a wing on the right, and mirrored for one on the left */
interface WingShape {
  side: 1 | -1; shoulder: P; elbow: P; wrist: P; hand: P; primaries: number[]; secondaries: number[]; reach: number[]; drop: number[];
  /** Feathers in the hand and in the arm, and scallops in the two white rows */
  counts: [number, number, number, number]; wide: number; black: number[]; white: number[]; scale: number;
}

function wing({ side, shoulder, elbow, wrist, hand, primaries, secondaries, reach, drop, counts, wide, black, white, scale }: WingShape): Piece[] {
  const turned = (angles: number[]) => (side > 0 ? angles : angles.map((a) => 180 - a));
  const swung = (...bends: number[]) => bends.map((b) => b * side);
  const bone = steps(12).slice(3).map((q) => path([hand, wrist, elbow, shoulder], q));
  const over = turned([lerp(primaries[3], secondaries[0], 0.2), secondaries[1], secondaries[2], secondaries[3]]);
  const mid = (a: P, b: P, lift: number): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift];
  return [
    // The long feathers of the hand, the outermost at the back, tapering to their tips
    ...row({ count: counts[0], along: [hand, wrist], from: 0, to: 0.97, angle: turned(primaries), length: reach, width: [0.80, 0.94, 1, 1].map((w) => w * wide), bend: swung(0.08, 0.03, -0.05, -0.09), blunt: 2.4, levels: black }),
    // The black feathers of the arm
    ...row({ count: counts[1], along: [wrist, elbow, shoulder], from: 0.05, to: 0.96, angle: turned(secondaries), length: drop, width: [wide * 1.02, wide * 1.1, wide * 1.12, wide * 1.12], bend: swung(-0.09, -0.12, -0.15, -0.22), blunt: 3.4, levels: black }),
    scallops(bone, over, counts[2], [22, 58, 78, 84, 80].map((d) => d * scale), 26 * scale, white),
    scallops(bone, over, counts[3], [10, 28, 36, 38, 36].map((d) => d * scale), 19 * scale, white),
    // The smooth front edge
    limb([hand, mid(hand, wrist, 3), wrist, mid(wrist, elbow, 7), elbow, mid(elbow, shoulder, 1), shoulder], [5, 7, 9, 11.5, 13, 13, 11], [1], [], 6),
  ];
}

/** Turn pieces about the origin */
function turn(pieces: Piece[], degrees: number): Piece[] {
  const [c, s] = towards(degrees);
  const spin = ([x, y]: P): P => [x * c - y * s, x * s + y * c];
  return pieces.map((piece) => ({ ...piece, outline: piece.outline.map(spin), extra: piece.extra?.map((line) => line.map(spin)) }));
}

/** The tail, and the black plumes that droop over it on either side */
function train(black: number[], white: number[], wide: number): Piece[] {
  return [
    ...row({ count: 5, along: [[-16, -70], [0, -80], [16, -70]], angle: [-112, -90, -68], length: [96, 112, 96], width: [wide], bend: [0.04, 0, -0.04], blunt: 3, levels: white }),
    ...[1, -1].flatMap((s) => row({ count: 4, along: [[s * 40, 24], [s * 14, -30]], angle: [-90 + s * 36, -90 + s * 9], length: [172, 164, 142], width: [wide], bend: [-0.24 * s, -0.10 * s], blunt: 2.6, levels: black })),
  ];
}

/** Beak, head, neck and body in one, with a line that runs up the neck and around the eye, and the patch on the crown */
function trunk(neck: P[], girth: number[], size: number, tilt: number, least: number): Piece {
  const [c, s] = towards(tilt);
  const from = ([a, b]: P): P => add(neck[0], [a * c - b * s, a * s + b * c], size);
  const middle = [...([[-146, -7], [-104, 2], [-66, 11], [-32, 18], [-8, 14], [4, -4]] as P[]).map(from), ...neck.slice(1)];
  const halves = [...[0.6, 4.4, 7.5, 17, 15, 11].map((h) => h * size), ...girth];
  const body = limb(middle, halves, [0], [[0.44, 0.72], [-0.72, -0.44]], least);
  const last = middle.length - 1;
  const eye = Array.from({ length: 15 }, (_, i): P => from(add([-26, 14], towards(35 + i * 20.7), 4.8)));
  const line = (sign: number) => steps(150).map((q) => lerp(4.3 / last, 0.985, q)).filter((q) => keyed(halves, q) > least).map((q) => {
    const h = keyed(halves, q);
    return beside(middle, halves, q, (sign * Math.min(0.34 * h, 4 + 0.1 * h)) / h);
  });
  body.extra!.push([...eye, ...line(-1), ...line(1).reverse()], sliver(middle, halves, [2.45 / last, 4.35 / last], 0.64, 0.14));
  return body;
}

export function soaringCrane(): P[] {
  const [black, white] = [nested(4, 3.2, 5), [3.2]];
  const shape = { counts: [9, 11, 11, 10] as [number, number, number, number], wide: 34, black, white, scale: 1 };
  const right = wing({ ...shape, side: 1, shoulder: [22, 60], elbow: [142, 130], wrist: [290, 146], hand: [386, 110], primaries: [13, -8, -32, -58], secondaries: [-66, -80, -92, -106], reach: [226, 262, 252, 206], drop: [184, 176, 172, 172] });
  const left = wing({ ...shape, side: -1, shoulder: [-22, 60], elbow: [-134, 152], wrist: [-270, 208], hand: [-372, 202], primaries: [31, 8, -18, -48], secondaries: [-58, -74, -90, -106], reach: [226, 262, 252, 206], drop: [184, 176, 172, 172] });
  const legs = [
    limb([[9, -140], [15, -200], [26, -250], [44, -292]], [3.8, 3.8, 3.8, 3], [0]),
    limb([[-8, -140], [-4, -200], [6, -250], [20, -304]], [3.8, 3.8, 3.8, 3], [0]),
  ];
  const body = trunk([[-42, 268], [-36, 222], [-10, 184], [8, 142], [6, 96], [2, 46], [0, -10], [0, -66], [0, -112]], [11, 12, 15, 25, 38, 40, 28, 3], 1.22, 0, 6);
  return dots([...turn([...legs, ...train(black, white, 34)], 3), ...left, ...right, body], { gap: 2.7, apart: 4, least: 34 });
}

/** The same bird in a steep turn, for a picture that is higher than wide: fewer lines, for a small screen */
export function bankingCrane(): P[] {
  const [black, white] = [nested(2, 4.2, 7), [4.2]];
  const shape = { counts: [8, 8, 8, 7] as [number, number, number, number], wide: 42, black, white, scale: 1 };
  const right = wing({ ...shape, side: 1, shoulder: [22, 60], elbow: [136, 120], wrist: [276, 122], hand: [364, 84], primaries: [10, -10, -32, -58], secondaries: [-66, -80, -92, -106], reach: [236, 270, 256, 206], drop: [186, 180, 176, 172] });
  const left = wing({ ...shape, side: -1, shoulder: [-22, 60], elbow: [-130, 136], wrist: [-264, 166], hand: [-356, 142], primaries: [18, -2, -26, -52], secondaries: [-62, -76, -90, -106], reach: [236, 270, 256, 206], drop: [186, 180, 176, 172] });
  const legs = [
    limb([[9, -140], [15, -210], [24, -280], [40, -344]], [4.8, 4.8, 4.8, 4], [0]),
    limb([[-9, -140], [-6, -210], [2, -280], [12, -360]], [4.8, 4.8, 4.8, 4], [0]),
  ];
  const body = trunk([[-14, 316], [-22, 268], [-12, 216], [6, 164], [8, 108], [2, 50], [0, -10], [0, -66], [0, -112]], [12, 13, 16, 26, 38, 40, 28, 3], 1.3, -62, 7);
  return dots(turn([...turn([...legs, ...train(black, white, 42)], 3), ...left, ...right, body], 62), { gap: 3.8, apart: 5.4, least: 44 });
}
