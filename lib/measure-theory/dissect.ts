import { shoelace, type Point } from './regions';

/**
 * Cut any polygon into finitely many pieces and move them, by turning and sliding only, into a
 * square (the theorem of Wallace, Bolyai and Gerwien). Every triangle becomes a rectangle, every
 * rectangle one of the square's width, and the rectangles are stacked.
 */
export interface Motion {
  angle: number;
  x: number;
  y: number;
}
export interface Piece {
  /** Where the piece starts, inside the polygon. */
  from: Point[];
  /** Where it ends, inside the square with corners (0, 0) and (side, side). */
  to: Point[];
  motion: Motion;
  /** Which triangle of the polygon it came from. */
  triangle: number;
}

const move = ({ angle, x, y }: Motion, [px, py]: Point): Point => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * px - s * py + x, s * px + c * py + y];
};
const after = (b: Motion, a: Motion): Motion => {
  const [x, y] = move(b, [a.x, a.y]);
  return { angle: a.angle + b.angle, x, y };
};
const back = (m: Motion): Motion => {
  const c = Math.cos(m.angle);
  const s = Math.sin(m.angle);
  return { angle: -m.angle, x: -(c * m.x + s * m.y), y: s * m.x - c * m.y };
};
const slide = (x: number, y: number): Motion => ({ angle: 0, x, y });
/** Half a turn about a point. */
const flip = (x: number, y: number): Motion => ({ angle: Math.PI, x: 2 * x, y: 2 * y });

interface Part {
  at: Point[];
  motion: Motion;
}
const TINY = 1e-12;

/** Cut along a x + b y = c. Returns the parts where it is less, then those where it is more. */
function cut(parts: Part[], a: number, b: number, c: number): [Part[], Part[]] {
  const side = (keep: 1 | -1) =>
    parts.flatMap((p) => {
      const out: Point[] = [];
      p.at.forEach((u, i) => {
        const v = p.at[(i + 1) % p.at.length];
        const du = keep * (a * u[0] + b * u[1] - c);
        const dv = keep * (a * v[0] + b * v[1] - c);
        if (du >= 0) out.push(u);
        if (du > 0 !== dv > 0 && Math.abs(du - dv) > 1e-15 && du !== 0 && dv !== 0) {
          const t = du / (du - dv);
          out.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]);
        }
      });
      return out.length > 2 && Math.abs(shoelace(out)) > TINY ? [{ at: out, motion: p.motion }] : [];
    });
  return [side(-1), side(1)];
}
const carry = (parts: Part[], m: Motion): Part[] => parts.map((p) => ({ at: p.at.map((q) => move(m, q)), motion: after(m, p.motion) }));

/** Whether two segments cross or touch, other than at a shared end. */
function cross(a: Point, b: Point, c: Point, d: Point): boolean {
  const o = (p: Point, q: Point, r: Point) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const apart = (i: 0 | 1) => Math.max(a[i], b[i]) < Math.min(c[i], d[i]) || Math.max(c[i], d[i]) < Math.min(a[i], b[i]);
  // Two pieces of one line pass the test of sides without touching, so look at their extents too.
  return !apart(0) && !apart(1) && o(a, b, c) * o(a, b, d) <= 0 && o(c, d, a) * o(c, d, b) <= 0;
}
export function isSimple(pts: readonly Point[]): boolean {
  const n = pts.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (cross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return false;
    }
  return Math.abs(shoelace(pts)) > 1e-4;
}

/** Ear clipping. */
export function triangulate(polygon: readonly Point[]): [Point, Point, Point][] {
  const pts = shoelace(polygon) > 0 ? polygon.slice() : polygon.slice().reverse();
  const turn = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const out: [Point, Point, Point][] = [];
  while (pts.length > 3) {
    const n = pts.length;
    let best = -1;
    let quality = -Infinity;
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n]];
      const area = turn(a, b, c);
      if (area <= 0) continue;
      if (pts.some((p) => p !== a && p !== b && p !== c && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0)) continue;
      const q = area / Math.max((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2, 1e-9);
      if (q > quality) [best, quality] = [i, q];
    }
    if (best < 0) {
      // Three corners in a row on one line leave no ear with area; drop the flattest corner.
      best = pts.findIndex((_, i) => Math.abs(turn(pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n])) < 1e-9);
      if (best < 0) return out;
    } else out.push([pts[(best + n - 1) % n], pts[best], pts[(best + 1) % n]]);
    pts.splice(best, 1);
  }
  if (Math.abs(shoelace(pts)) > TINY) out.push(pts as [Point, Point, Point]);
  return out;
}

/** A w × h rectangle at the origin turned into one of width W, also at the origin. */
function rewidth(parts: Part[], w: number, h: number, W: number): { parts: Part[]; height: number } {
  while (w > 2 * W * (1 + 1e-12)) {
    const [l, r] = cut(parts, 1, 0, w / 2);
    parts = [...l, ...carry(r, slide(-w / 2, h))];
    [w, h] = [w / 2, 2 * h];
  }
  while (w < W * (1 - 1e-12)) {
    const [low, high] = cut(parts, 0, 1, h / 2);
    parts = [...low, ...carry(high, slide(w, -h / 2))];
    [w, h] = [2 * w, h / 2];
  }
  if (Math.abs(w - W) < 1e-9 * W) return { parts, height: h };
  // The slanted cut from the top left of the tall rectangle to the bottom right of the wide one.
  const H = (w * h) / W;
  const [under, over] = cut(parts, H, w, w * H);
  const [body, toe] = cut(under, 1, 0, W);
  return { parts: [...body, ...carry(toe, slide(-W, h)), ...carry(over, slide(W - w, H - h))], height: H };
}

export function dissect(polygon: readonly Point[]): { pieces: Piece[]; side: number } {
  const side = Math.sqrt(Math.abs(shoelace(polygon)));
  const pieces: Piece[] = [];
  let level = 0;
  triangulate(polygon).forEach((t, triangle) => {
    // Longest side at the bottom, so that the foot of the height falls inside it.
    const len = [0, 1, 2].map((i) => Math.hypot(t[(i + 1) % 3][0] - t[i][0], t[(i + 1) % 3][1] - t[i][1]));
    const i = len.indexOf(Math.max(...len));
    const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]];
    const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const lay = after({ angle, x: 0, y: 0 }, slide(-a[0], -a[1]));
    const base = len[i];
    const [fx, h] = move(lay, c);
    let parts = carry([{ at: [a, b, c], motion: slide(0, 0) }], lay);
    // Fold the top half down on both sides of the height.
    const [low, high] = cut(parts, 0, 1, h / 2);
    const [l, r] = cut(high, 1, 0, fx);
    parts = [...low, ...carry(l, flip(fx / 2, h / 2)), ...carry(r, flip((fx + base) / 2, h / 2))];
    const done = rewidth(parts, base, h / 2, side);
    for (const p of carry(done.parts, slide(0, level))) {
      const undo = back(p.motion);
      pieces.push({ from: p.at.map((q) => move(undo, q)), to: p.at, motion: p.motion, triangle });
    }
    level += done.height;
  });
  return { pieces, side };
}

/** Part of the way from start to finish: the piece turns about its own middle while the middle moves. */
export function partWay(p: Piece, t: number, offset: Point): Point[] {
  const mid = (q: readonly Point[]): Point => [q.reduce((s, v) => s + v[0], 0) / q.length, q.reduce((s, v) => s + v[1], 0) / q.length];
  const [ax, ay] = mid(p.from);
  const [bx, by] = mid(p.to);
  const turn = Math.atan2(Math.sin(p.motion.angle), Math.cos(p.motion.angle)) * t;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const mx = ax + (bx + offset[0] - ax) * t;
  const my = ay + (by + offset[1] - ay) * t;
  return p.from.map(([x, y]) => [mx + c * (x - ax) - s * (y - ay), my + s * (x - ax) + c * (y - ay)]);
}
