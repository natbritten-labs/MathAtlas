import { COLUMNS, evenly, GOLD, keepOut, lengthOf, THIN, type Column, type Place } from './ropes';

/** How many places along each rope are kept */
export const PLACES = 168;
/** How wide the ring is, measured to where the ropes come through */
const MOUTH = 0.2;
/** How near a column the eye of a bundle may be, for each rank */
const CLEAR = [1.9, 1.3, 1, 0];

/** One silk rope: its track, its length, and where it belongs in the pattern */
export interface Silk {
  path: Place[];
  length: number;
  /** Which bundle it is in, which rank of the flower that bundle is in, and its place across the bundle from −1 to 1 */
  bundle: number; tier: number; across: number;
  /** The direction in which the bundle leaves the ring */
  angle: number;
}

/**
 * Opens the floor round each column as water parts round a post: a place at the very middle of a column moves to its
 * edge, and far places stay. No two places come together, so no route can be caught inside a column.
 */
export function part(p: Place, columns: Column[] = COLUMNS, room = THIN * 1.15): Place {
  for (const { at, r } of columns) {
    const edge = r + room, reach = 3.2 * edge, dx = p[0] - at[0], dy = p[1] - at[1], far = Math.hypot(dx, dy);
    if (far >= reach || far < 1e-9) continue;
    const to = far + edge * (1 - far / reach) ** 2;
    return [at[0] + (dx / far) * to, at[1] + (dy / far) * to];
  }
  return p;
}

interface Bundle { eye: Place; line: Place[]; count: number; tier: number }
const PITCH = THIN * 1.7;

/**
 * The middle line of a bundle, from the ring to its eye. It is worked out backwards: a spiral with even gaps comes out
 * of the eye, and then its bend fades away little by little until the line is as far from the eye as the ring is. The
 * bend never jumps, so there is no corner and no straight piece that meets a curve.
 */
function curl(eye: Place, end: number, turns: number, width: number, hand: number, fade: number): Place[] {
  const far = Math.hypot(...eye), b = width / (2 * Math.PI), whole = 2 * Math.PI * turns, line: Place[] = [], STEP = 0.02;
  for (let t = 0; t < whole; t += STEP / (end + b * t)) line.push([(end + b * t) * Math.cos(t), (end + b * t) * Math.sin(t)]);
  const rho = end + b * whole, bend = (rho * rho + 2 * b * b) / (rho * rho + b * b) ** 1.5;
  let p: Place = [rho * Math.cos(whole), rho * Math.sin(whole)], way = whole + Math.atan2(rho, b);
  for (let s = 0; Math.hypot(...p) < far && s < 4 * far; s += STEP) {
    line.push(p);
    const u = Math.min(1, s / fade);
    way += bend * (1 - u) * (1 - u) * (1 + 2 * u) * STEP;
    p = [p[0] + STEP * Math.cos(way), p[1] + STEP * Math.sin(way)];
  }
  // Turned, and mirrored for the other hand, so that the line begins at the ring
  const from = Math.atan2(p[1], p[0]) * hand, turn = Math.atan2(-eye[1], -eye[0]) - from, [c, s] = [Math.cos(turn), Math.sin(turn)];
  return line.reverse().map(([x, y]): Place => [eye[0] + x * c - hand * y * s, eye[1] + x * s + hand * y * c]).filter((q) => Math.hypot(...q) > MOUTH);
}

/** The great flower: ranks of bundles that leave the ring side by side, each curling up round an eye of its own */
export function plantFlower(): Silk[] {
  const bundles: Bundle[] = [];
  const add = (eye: Place, count: number, tier: number, hand: number, turns: number, end: number, fade: number) => {
    bundles.push({ eye, count, tier, line: curl(eye, end, turns, count * PITCH * 1.01, hand, fade) });
  };
  const rank = (tier: number, far: number, from: number, n: number, count: number, turns: number, hand: number, fade: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((from + (360 * i) / n) * Math.PI) / 180, eye: Place = [far * Math.cos(a), far * Math.sin(a)];
      // Where a column stands in the pattern, it has a bundle of its own
      if (COLUMNS.some((c) => Math.hypot(c.at[0] - eye[0], c.at[1] - eye[1]) < CLEAR[tier])) continue;
      add(eye, count, tier, hand, turns, count * PITCH * 0.5 + 0.03, fade);
    }
  };
  rank(0, 6.8, 6, 15, 7, 1.15, 1, 5.2);
  rank(1, 4.3, 0, 10, 6, 1.1, -1, 3.2);
  rank(2, 2.35, 20, 7, 5, 1, 1, 1.8);
  // A column can be the eye too
  COLUMNS.forEach((c, i) => add(c.at, c === GOLD ? 6 : 7, 3, i % 2 ? 1 : -1, c === GOLD ? 1.15 : 1.35, c.r + THIN * 2 + (c === GOLD ? 6 : 7) * PITCH * 0.5, 4.5));
  return bundles.flatMap((b, bundle) => Array.from({ length: b.count }, (_, k): Silk => {
    const { line } = b, across = (2 * k) / (b.count - 1) - 1, off = across * (b.count - 1) * 0.5 * PITCH;
    // The ends come to rest one after another, on a slant
    const keep = line.length - Math.round(4 + 22 * (k / b.count) + 5 * Math.cos(k * 2.4 + bundle));
    const path = line.slice(0, keep).map((p, i): Place => {
      const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, fan = 0.16 + 0.84 * Math.min(1, Math.hypot(...p) / 2.2);
      const q: Place = [p[0] - ((c[1] - a[1]) / d) * off * fan, p[1] + ((c[0] - a[0]) / d) * off * fan];
      return b.tier === 3 && Math.hypot(q[0] - b.eye[0], q[1] - b.eye[1]) < 2.2 ? q : part(q);
    });
    const even = evenly(path, PLACES);
    for (const p of even.slice(1)) keepOut(p, COLUMNS, THIN);
    return { path: even, length: lengthOf(even), bundle, tier: b.tier, across, angle: Math.atan2(b.eye[1], b.eye[0]) };
  }));
}

/** The floor in small squares, to work out which rope lies on which */
const CELL = 0.05, LEFT = -9, SIDE = 380;
/** Ropes are pressed thinner where they all come through the ring */
const pressed = (far: number) => { const t = Math.min(1, Math.max(0, (far - 0.3) / 1.7)); return 0.36 + 0.64 * t * t * (3 - 2 * t); };
/** How far a rope has gone down into the opening under the ring */
export const sunk = (far: number) => 1.9 * Math.max(0, 0.43 - far);

/** Lays ropes down one after another. Each lies on the floor, or on whatever was pressed down there before it. */
export function createPile() {
  const least = new Float32Array(SIDE * SIDE);
  const raw = new Float32Array(PLACES), need = new Float32Array(PLACES);
  return {
    clear() { least.fill(0); },
    /** Finds the height of a rope's middle line at every place, and writes it into `out` */
    lay(path: ArrayLike<number>, from: number, length: number, thick: number, out: Float32Array, to: number) {
      const gap = length / (PLACES - 1);
      for (let i = 0; i < PLACES; i++) {
        const x = path[from + 2 * i], y = path[from + 2 * i + 1], far = Math.sqrt(x * x + y * y), own = thick * pressed(far);
        const cx = Math.floor((x - LEFT) / CELL), cy = Math.floor((y - LEFT) / CELL);
        const under = cx >= 0 && cy >= 0 && cx < SIDE && cy < SIDE ? least[cy * SIDE + cx] : 0;
        raw[i] = Math.max(own, under);
      }
      // A deep heap sinks under its own weight
      for (let i = 0; i < PLACES; i++) if (raw[i] > 0.5) raw[i] = 0.5 + 0.4 * (1 - Math.exp((0.5 - raw[i]) / 0.4));
      // A rope is stiff, so it bridges the small valleys between those it lies on
      for (let i = 0; i < PLACES; i++) { let most = 0; for (let k = Math.max(0, i - 5); k <= Math.min(PLACES - 1, i + 5); k++) most = Math.max(most, raw[k]); need[i] = Math.hypot(path[from + 2 * i], path[from + 2 * i + 1]) < 0.5 ? raw[i] : most; }
      raw.set(need);
      // Silk bends only so sharply, so it rises before what it crosses and comes down after it
      const climb = gap * 0.38;
      for (let i = 1; i < PLACES; i++) raw[i] = Math.max(raw[i], raw[i - 1] - climb);
      for (let i = PLACES - 2; i >= 0; i--) raw[i] = Math.max(raw[i], raw[i + 1] - climb);
      for (let k = 0; k < 14; k++) for (let i = 1, was = raw[0]; i < PLACES - 1; i++) { const own = raw[i]; raw[i] = 0.25 * was + 0.5 * own + 0.25 * raw[i + 1]; was = own; }
      for (let i = 0; i < PLACES; i++) out[to + i] = raw[i] - sunk(Math.hypot(path[from + 2 * i], path[from + 2 * i + 1]));
    },
    /** Leaves the first `part` of a rope there, at the heights that were found, for others to lie on. The ropes of a bundle lie side by side, so they are all laid before any of them is left. */
    leave(path: ArrayLike<number>, from: number, length: number, part: number, thick: number, high: Float32Array, at: number) {
      const last = Math.min(PLACES - 1, Math.ceil((part / Math.max(length, 1e-6)) * (PLACES - 1)) + 1);
      for (let i = 0; i <= last && part > 0.02; i++) {
        const x = path[from + 2 * i], y = path[from + 2 * i + 1], own = thick * pressed(Math.sqrt(x * x + y * y)), wide = own * 1.96;
        const [x0, x1] = [Math.ceil((x - wide - LEFT) / CELL - 0.5), Math.floor((x + wide - LEFT) / CELL - 0.5)];
        const [y0, y1] = [Math.ceil((y - wide - LEFT) / CELL - 0.5), Math.floor((y + wide - LEFT) / CELL - 0.5)];
        for (let b = Math.max(0, y0); b <= Math.min(SIDE - 1, y1); b++) for (let a = Math.max(0, x0); a <= Math.min(SIDE - 1, x1); a++) {
          const dx = (a + 0.5) * CELL + LEFT - x, dy = (b + 0.5) * CELL + LEFT - y, h = wide * wide - dx * dx - dy * dy;
          if (h <= 0) continue;
          const top = high[at + i] + Math.sqrt(h), c = b * SIDE + a;
          if (top > least[c]) least[c] = top;
        }
      }
    },
  };
}
