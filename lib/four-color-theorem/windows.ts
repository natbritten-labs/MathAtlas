import { mulberry32 } from '@/lib/statistics/random';

/**
 * Maps for stained-glass windows, in metres on the plane of the glass (x across, y up).
 *
 * A design says which piece any point belongs to. The plane is sampled on a triangular grid, and pieces are
 * the connected patches of grid points with one name. Where a triangle has corners in two pieces the border
 * crosses it, and where all three differ the borders meet. So every meeting point has three pieces round it,
 * and two pieces are neighbours exactly when they share a stretch of border.
 */

type P = readonly [number, number];

/** A pointed arch: half as wide as w, from the sill at b, straight up to s, then arcs of radius r up to a point. A circle when round. */
export interface Outline { w: number; b: number; s: number; r: number; round?: boolean; x?: number }

/** Distance to an outline, negative inside */
export function outside(o: Outline, x: number, y: number): number {
  const u = Math.abs(x - (o.x ?? 0));
  if (o.round) return Math.hypot(u, y - o.s) - o.r;
  const side = y > o.s ? Math.hypot(u + o.r - o.w, y - o.s) - o.r : u - o.w;
  return Math.max(side, o.b - y);
}
export const topOf = (o: Outline) => o.s + (o.round ? o.r : Math.sqrt(Math.max(0, 2 * o.r * o.w - o.w * o.w)));

/** Which piece a point is in, by name. Borders between different groups are stone, the others lead. */
interface Design { outline: Outline; at(x: number, y: number): { group: number; piece: number } }

export type Style = 'arch' | 'rose' | 'country';
export const STYLES: readonly Style[] = ['arch', 'rose', 'country'];

// ---- smooth noise, for lines that no ruler drew
function noise(seed: number) {
  const value = (i: number, j: number) => {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
    const [u, v] = [ease(x - i), ease(y - j)];
    const low = value(i, j) * (1 - u) + value(i + 1, j) * u;
    return low * (1 - v) + (value(i, j + 1) * (1 - u) + value(i + 1, j + 1) * u) * v;
  };
}

/** Seeds no closer than `gap`, for the points that `inside` accepts. Some seeds join a neighbour, which makes pieces of awkward shapes. */
function scatter(rand: () => number, box: readonly [number, number, number, number], inside: (x: number, y: number) => boolean, gap: (x: number, y: number) => number, join = 0) {
  const seeds: { x: number; y: number; name: number }[] = [];
  const [x0, y0, x1, y1] = box;
  for (let miss = 0; miss < 900;) {
    const [x, y] = [x0 + (x1 - x0) * rand(), y0 + (y1 - y0) * rand()];
    const far = gap(x, y);
    if (inside(x, y) && seeds.every((s) => Math.hypot(s.x - x, s.y - y) > far)) { seeds.push({ x, y, name: seeds.length }); miss = 0; } else miss++;
  }
  for (const s of seeds) {
    if (rand() > join) continue;
    const near = seeds.filter((t) => t !== s).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    if (near) s.name = near.name;
  }
  return (x: number, y: number) => {
    let best = Infinity;
    let name = 0;
    for (const s of seeds) {
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < best) { best = d; name = s.name; }
    }
    return name;
  };
}

/** Four tall lights under flowing tracery, each filled with whatever shapes the glazier had */
function arch(seed: number): Design {
  const rand = mulberry32(seed);
  const outline: Outline = { w: 4.6, b: 2.2, s: 7.2, r: 8.26 };
  const [n1, n2] = [noise(seed + 1), noise(seed + 2)];
  const bend = (x: number, y: number): P => [x + 0.34 * n1(x * 0.9, y * 0.55) + 0.12 * n1(x * 2.3 + 9, y * 2), (y + 0.5 * n2(x * 0.8, y * 0.7) + 0.14 * n2(x * 2.4, y * 2 + 5)) * 0.72];
  const lights = [-3.45, -1.15, 1.15, 3.45].map((x): Outline => ({ x, w: 1.15, b: 2.2, s: 6.1, r: 1.75 }));
  const heads = [-2.3, 2.3].map((x): Outline => ({ x, w: 2.3, b: 2.2, s: 7.2, r: 4.13 }));
  const eyes: Outline[] = [{ x: -2.3, r: 0.98 }, { x: 2.3, r: 0.98 }].map((e) => ({ ...e, w: 0, b: 0, s: 8.72, round: true }));
  eyes.push({ x: 0, r: 1.62, w: 0, b: 0, s: 11.32, round: true });
  const fill = lights.map(() => scatter(rand, [-6, 1, 6, 9], () => true, (x, y) => 0.5 + 0.16 * n1(x * 0.7 + 30, y * 0.7), 0.3));
  const rest = scatter(rand, [-6, 3, 6, 12], () => true, (x, y) => 0.56 + 0.12 * n2(x + 7, y), 0.2);
  return {
    outline,
    at(x, y) {
      for (let i = 0; i < 4; i++) {
        const d = outside(lights[i], x, y);
        if (d > 0) continue;
        if (d > -0.2) {
          // A border of small pieces runs round each light
          const u = x - lights[i].x!;
          const along = y > lights[i].s ? 40 + Math.floor(Math.atan2(y - lights[i].s, Math.abs(u) + 0.6) / 0.24) : y < lights[i].b + 0.2 ? 60 + Math.floor(Math.abs(u) / 0.4 + 0.2) : Math.floor((y - 2.2) / 0.47 + 0.3);
          return { group: i, piece: 1000 + along * 2 + (u > 0 ? 1 : 0) };
        }
        return { group: i, piece: fill[i](...bend(x, y)) };
      }
      for (let i = 0; i < 3; i++) {
        const [dx, dy] = [x - eyes[i].x!, y - eyes[i].s];
        const q = Math.hypot(dx, dy) / eyes[i].r;
        if (q > 1) continue;
        const petals = i === 2 ? 8 : 6;
        const turn = Math.atan2(dx, dy) / (2 * Math.PI) + 1;
        if (q < 0.24) return { group: 4 + i, piece: 0 };
        // Curved petals, and between their tips a ring of small pieces
        const p = (turn + 0.1 * Math.sin(3.6 * (q - 0.24))) * petals;
        const tip = 0.8 - 0.34 * Math.abs((p % 1) - 0.5) ** 1.5 * 2.8;
        if (q < tip) return { group: 4 + i, piece: (q < 0.52 && i === 2 ? 20 : 1) + Math.floor(p) % petals };
        const m = (turn * petals * 2 + 0.31) % (petals * 2);
        return { group: 4 + i, piece: 40 + Math.floor(m) };
      }
      const head = heads.findIndex((h) => outside(h, x, y) <= 0);
      return { group: 7 + head + 1, piece: rest(...bend(x, y)) };
    },
  };
}

/** A wheel: an eye, twelve leaning petals, and a ring of roundels, all repeated by turning */
function rose(seed: number): Design {
  const rand = mulberry32(seed);
  const R = 5.15;
  const outline: Outline = { w: R, b: 0, s: 8.1, r: R, round: true };
  const N = 12;
  // One set of seeds for a petal, used twelve times
  const petal = scatter(rand, [-0.9, 1.1, 0.9, 3.9], (x, y) => Math.abs(x) < 0.27 * y, () => 0.47, 0.15);
  return {
    outline,
    at(x, y) {
      const [dx, dy] = [x, y - outline.s];
      const q = Math.hypot(dx, dy);
      const lean = 0.055 * Math.sin((q - 0.7) * 0.8);
      const turn = ((Math.atan2(dx, dy) / (2 * Math.PI) + 2 + lean) * N) % N;
      const k = Math.floor(turn);
      if (q < 0.42) return { group: 0, piece: 0 };
      if (q < 1.2) {
        const lobe = 0.98 - 0.42 * Math.abs((turn % 1) - 0.5) ** 1.6;
        return { group: 0, piece: q < lobe ? 1 + k : 20 + Math.floor((turn + 0.5) % N) };
      }
      const a = ((turn % 1) - 0.5) * (2 * Math.PI) / N;
      const [u, v] = [q * Math.sin(a), q * Math.cos(a)];
      // Petals end in round heads
      const wide = q * Math.sin(Math.PI / N);
      const head = v > 2.95 ? Math.hypot(u, v - 2.95) - 0.75 : -1;
      if (head < 0) {
        const edge = v > 2.95 ? -head : wide - Math.abs(u);
        if (edge < 0.17 && v > 1.7) return { group: 1 + k, piece: 100 + Math.floor((v > 2.95 ? 8 + (u + 0.75) / 0.42 : v / 0.52 + (u > 0 ? 0.4 : 0)) + 0.1) * 2 + (u > 0 ? 1 : 0) };
        return { group: 1 + k, piece: petal(u + 0.05 * Math.sin(5 * v), v) };
      }
      const M = 24;
      const t2 = ((Math.atan2(dx, dy) / (2 * Math.PI) + 2 + 0.25 / N) * M) % M;
      const j = Math.floor(t2);
      const b = ((t2 % 1) - 0.5) * (2 * Math.PI) / M;
      const [s, t] = [q * Math.sin(b), q * Math.cos(b) - 4.5];
      const ring = Math.hypot(s, t);
      if (ring < 0.5) {
        if (ring < 0.2) return { group: 20 + j, piece: 0 };
        return { group: 20 + j, piece: 1 + Math.floor((Math.atan2(s, t) / (2 * Math.PI) + 1 + 0.6 * ring) * 5) % 5 };
      }
      return { group: 50, piece: q > 4.5 ? 100 + Math.floor((t2 + 0.5) % M) : 200 + Math.floor((t2 + 0.42) % M) };
    },
  };
}

/** An invented country with ragged counties, islands, and a sea around it */
function country(seed: number): Design {
  const rand = mulberry32(seed);
  const outline: Outline = { w: 4.75, b: 2.2, s: 8.6, r: 4.75 };
  const rough = [0, 1, 2, 3, 4, 5].map((i) => noise(seed + 11 + i));
  const ragged = (k: number, x: number, y: number) => rough[k](x * 1.1, y * 1.1) * 0.3 + rough[k](x * 2.7 + 4, y * 2.7) * 0.15 + rough[k](x * 6 + 8, y * 6) * 0.055;
  const capital: P = [0.7, 6.1];
  const counties = scatter(rand, [-6, 1, 6, 14], () => true, (x, y) => 0.27 + 0.27 * Math.min(1, Math.hypot(x - capital[0], y - capital[1]) / 4), 0.22);
  const sea = scatter(rand, [-6, 1, 6, 14], () => true, () => 1.15);
  return {
    outline,
    at(x, y) {
      const [u, v] = [x + ragged(0, x, y), y + ragged(1, x, y)];
      const coast = Math.hypot((x + 0.35 * (y - 7.6) * 0.5) / 3.7, (y - 7.7) / 5.0) - 1 + 0.3 * rough[2](x * 0.75, y * 0.75) + 0.16 * rough[3](x * 1.9, y * 1.9) + 0.06 * rough[4](x * 5, y * 5);
      if (coast < 0) return { group: 0, piece: counties(u, v) };
      // The sea is cut into long flowing pieces
      return { group: 1, piece: sea(x * 0.8 + 0.5 * rough[5](x * 0.6, y * 0.6), y * 1.5 + 0.8 * rough[2](x * 0.5 + 3, y * 0.4)) };
    },
  };
}

const DESIGNS: Record<Style, (seed: number) => Design> = { arch, rose, country };

export interface Piece { x: number; y: number; area: number }
export interface WindowMap {
  outline: Outline;
  /** Left, bottom, right and top of the sampled plane */
  box: readonly [number, number, number, number];
  pieces: Piece[];
  /** neighbours[i] is in increasing order */
  neighbours: number[][];
  /** Border stretches: x, y, x, y, and 1 for stone or 0 for lead. The outline is not among them. */
  borders: Float32Array;
  /** Which two pieces each stretch of border parts */
  sides: Int32Array;
  /** Where three pieces meet: x, y */
  joints: Float32Array;
  /** Triangles that tile the glass: x, y, piece at every corner */
  tiles: Float32Array;
  /** The piece at a point, or −1 outside the glass */
  pieceAt(x: number, y: number): number;
}

const DROP = 1;
/** Pieces smaller than this, in square metres, are melted into a neighbour */
const LEAST = 0.022;

export function windowMap(style: Style, seed: number, step = 0.06): WindowMap {
  const design = DESIGNS[style](seed);
  // The designs are drawn as if the sill were higher up the wall
  const outline = { ...design.outline, b: design.outline.b - DROP, s: design.outline.s - DROP };
  const at = (x: number, y: number) => design.at(x, y + DROP);
  const pad = 0.2;
  const reach = outline.round ? outline.r : outline.w;
  const box = [-reach - pad, (outline.round ? outline.s - outline.r : outline.b) - pad, reach + pad, topOf(outline) + pad] as const;
  const rise = step * Math.sqrt(3) / 2;
  const cols = Math.ceil((box[2] - box[0]) / step) + 2;
  const rows = Math.ceil((box[3] - box[1]) / rise) + 1;
  const total = cols * rows;
  const px = (i: number) => box[0] + ((i % cols) - ((i / cols | 0) & 1) * 0.5) * step;
  const py = (i: number) => box[1] + (i / cols | 0) * rise;
  // The glass runs a little way under the stone, and stops there
  const nameAt = (x: number, y: number) => {
    const far = outside(outline, x, y);
    if (far > 0.06) return -1;
    // At the very edge, ask a little farther in, so that no slivers are left between two outlines
    const { group, piece } = far > -0.02 ? at(x * 0.985, outline.s + (y - outline.s) * 0.985) : at(x, y);
    return group * 4096 + piece;
  };
  const names = new Int32Array(total);
  for (let i = 0; i < total; i++) names[i] = nameAt(px(i), py(i));
  const around = (i: number): number[] => {
    const [c, r] = [i % cols, i / cols | 0];
    const odd = r & 1;
    const out: number[] = [];
    if (c) out.push(i - 1);
    if (c < cols - 1) out.push(i + 1);
    for (const next of [r - 1, r + 1]) {
      if (next < 0 || next >= rows) continue;
      for (const k of odd ? [c - 1, c] : [c, c + 1]) if (k >= 0 && k < cols) out.push(next * cols + k);
    }
    return out;
  };

  // Connected patches, and then the smallest melt into the neighbour they touch most
  const patch = new Int32Array(total).fill(-1);
  const members: number[][] = [];
  for (let i = 0; i < total; i++) {
    if (names[i] < 0 || patch[i] >= 0) continue;
    const list = [i];
    patch[i] = members.length;
    for (let k = 0; k < list.length; k++) for (const j of around(list[k])) if (patch[j] < 0 && names[j] === names[i]) { patch[j] = members.length; list.push(j); }
    members.push(list);
  }
  const group = members.map((m) => names[m[0]] >> 12);
  const cell = step * rise;
  for (const s of members.map((_, k) => k).sort((a, b) => members[a].length - members[b].length)) {
    if (members[s].length * cell > LEAST) continue;
    const touch = new Map<number, number>();
    for (const i of members[s]) for (const j of around(i)) {
      if (patch[j] < 0 || patch[j] === s) continue;
      touch.set(patch[j], (touch.get(patch[j]) ?? 0) + (group[patch[j]] === group[s] ? 100 : 1));
    }
    if (!touch.size) continue;
    const into = [...touch].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    for (const i of members[s]) { patch[i] = into; members[into].push(i); }
    members[s] = [];
  }
  const number = new Int32Array(members.length).fill(-1);
  const kept = members.flatMap((m, k) => (m.length ? [k] : []));
  kept.forEach((k, i) => { number[k] = i; });
  for (let i = 0; i < total; i++) if (patch[i] >= 0) patch[i] = number[patch[i]];
  const pieces = kept.map((k): Piece => {
    const m = members[k];
    return { x: m.reduce((s, i) => s + px(i), 0) / m.length, y: m.reduce((s, i) => s + py(i), 0) / m.length, area: m.length * cell };
  });

  // Where the border crosses a side of a triangle, found by halving. 
  // A name may stand for several patches by now, so any that ended up on one side counts for that side.
  const homes = new Map<number, Set<number>>();
  for (let i = 0; i < total; i++) if (names[i] >= 0) homes.set(names[i], (homes.get(names[i]) ?? new Set<number>()).add(patch[i]));
  const cut = new Map<number, P>();
  const crossing = (i: number, j: number): P => {
    const [a, b] = i < j ? [i, j] : [j, i];
    const key = a * total + b;
    let p = cut.get(key);
    if (!p) {
      let [lo, hi] = [0, 1];
      const at2 = (t: number): P => [px(a) + (px(b) - px(a)) * t, py(a) + (py(b) - py(a)) * t];
      for (let k = 0; k < 7; k++) {
        const mid = (lo + hi) / 2;
        const name = nameAt(...at2(mid));
        if (name === names[a]) lo = mid;
        else if (name === names[b]) hi = mid;
        else if (homes.get(name)?.has(patch[a])) lo = mid;
        else if (homes.get(name)?.has(patch[b])) hi = mid;
        else break;
      }
      cut.set(key, (p = at2((lo + hi) / 2)));
    }
    return p;
  };
  const borders: number[] = [];
  const sides: number[] = [];
  const joints: number[] = [];
  const tiles: number[] = [];
  const touching = pieces.map(() => new Set<number>());
  const border = (p: P, q: P, a: number, b: number) => {
    if (a < 0 || b < 0) return;
    borders.push(p[0], p[1], q[0], q[1], group[kept[a]] === group[kept[b]] ? 0 : 1);
    sides.push(a, b);
    touching[a].add(b);
    touching[b].add(a);
  };
  const tile = (piece: number, ...ring: P[]) => {
    if (piece < 0) return;
    for (let k = 2; k < ring.length; k++) for (const p of [ring[0], ring[k - 1], ring[k]]) tiles.push(p[0], p[1], piece);
  };
  const triangle = (i: number, j: number, k: number) => {
    const [a, b, c] = [patch[i], patch[j], patch[k]];
    const [A, B, C]: P[] = [[px(i), py(i)], [px(j), py(j)], [px(k), py(k)]];
    if (a === b && b === c) { tile(a, A, B, C); return; }
    if (a === b || b === c || a === c) {
      // Turn it so that the odd one out comes first
      if (a === b) { two(k, i, j); return; }
      if (a === c) { two(j, k, i); return; }
      two(i, j, k);
      return;
    }
    const [ab, bc, ca] = [crossing(i, j), crossing(j, k), crossing(k, i)];
    const m: P = [(ab[0] + bc[0] + ca[0]) / 3, (ab[1] + bc[1] + ca[1]) / 3];
    border(ab, m, a, b);
    border(bc, m, b, c);
    border(ca, m, c, a);
    if (a >= 0 && b >= 0 && c >= 0) joints.push(...m);
    tile(a, A, ab, m, ca);
    tile(b, B, bc, m, ab);
    tile(c, C, ca, m, bc);
  };
  const two = (i: number, j: number, k: number) => {
    const [p, q] = [crossing(i, j), crossing(i, k)];
    border(p, q, patch[i], patch[j]);
    tile(patch[i], [px(i), py(i)], p, q);
    tile(patch[j], [px(j), py(j)], [px(k), py(k)], q, p);
  };
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) {
    const i = r * cols + c;
    if (r & 1) { triangle(i, i + 1, i + cols); triangle(i + 1, i + cols + 1, i + cols); } else { triangle(i, i + 1, i + cols + 1); triangle(i, i + cols + 1, i + cols); }
  }
  return {
    outline, box, pieces,
    neighbours: touching.map((s) => [...s].sort((a, b) => a - b)),
    borders: Float32Array.from(borders), sides: Int32Array.from(sides), joints: Float32Array.from(joints), tiles: Float32Array.from(tiles),
    pieceAt(x, y) {
      if (outside(outline, x, y) > 0) return -1;
      const r = Math.round((y - box[1]) / rise);
      const c = Math.round((x - box[0]) / step + (r & 1) * 0.5);
      return patch[r * cols + c] ?? -1;
    },
  };
}
