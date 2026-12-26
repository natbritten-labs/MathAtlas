import type { Bounds, Cells } from './rle';
import { LIFE, step32, type LifeRule } from './rules';
import type { Universe } from './universe';

const key = (tx: number, ty: number) => (tx + 0x100000) * 0x400000 + (ty + 0x100000);
interface Tile {
  tx: number;
  ty: number;
  /** 32 rows of 32 cells; bit i of row j is the cell i to the right and j down. */
  rows: Int32Array;
  /** Whether this tile changed in the last generation, and in the one before. */
  busy: boolean;
}
const count = (v: number) => {
  let x = v - ((v >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};
const NONE = new Int32Array(32);

/**
 * The plain engine: an unlimited grid kept as tiles of 32 × 32 cells, with 32 cells computed at a time. Tiles exist
 * only where something lives, and tiles that have stopped changing, with neighbours that have too, are skipped.
 * Its cost per generation follows the number of busy tiles, whatever the pattern looks like.
 */
export class Tiles implements Universe {
  generation = 0;
  private tiles = new Map<number, Tile>();
  private spare: Int32Array[] = [];
  constructor(cells: Cells = [], readonly rule: LifeRule = LIFE) {
    if (rule.birth & 1) throw new Error('A rule that fills empty space needs a finite board');
    for (const [x, y] of cells) this.set(x, y, true);
  }
  get size() {
    return this.tiles.size;
  }
  get population() {
    let n = 0;
    for (const t of this.tiles.values()) for (let j = 0; j < 32; j++) n += count(t.rows[j]);
    return n;
  }
  get(x: number, y: number): number {
    const t = this.tiles.get(key(x >> 5, y >> 5));
    return t ? (t.rows[y & 31] >>> (x & 31)) & 1 : 0;
  }
  set(x: number, y: number, alive: boolean) {
    const k = key(x >> 5, y >> 5);
    let t = this.tiles.get(k);
    if (!t) {
      if (!alive) return;
      t = { tx: x >> 5, ty: y >> 5, rows: new Int32Array(32), busy: true };
      this.tiles.set(k, t);
    }
    if (alive) t.rows[y & 31] |= 1 << (x & 31);
    else t.rows[y & 31] &= ~(1 << (x & 31));
    t.busy = true;
  }
  step(generations = 1) {
    for (let g = 0; g < generations; g++) this.once();
  }
  private once() {
    const { tiles, rule } = this;
    const near = new Map<number, [number, number]>();
    // A busy tile can change itself and the eight around it.
    for (const t of tiles.values()) {
      if (!t.busy) continue;
      const r = t.rows;
      let west = 0;
      let east = 0;
      let any = 0;
      for (let j = 0; j < 32; j++) {
        any |= r[j];
        west |= r[j] & 1;
        east |= r[j] & (1 << 31);
      }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const k = key(t.tx + dx, t.ty + dy);
          if (near.has(k)) continue;
          // An empty tile comes to life only if there are live cells along the shared edge.
          if ((dx || dy) && !tiles.has(k)) {
            const edge = dy < 0 ? r[0] : dy > 0 ? r[31] : any;
            if (!edge || (dx < 0 && !west) || (dx > 0 && !east)) continue;
          }
          near.set(k, [t.tx + dx, t.ty + dy]);
        }
      }
    }
    const fresh: [number, number, number, Int32Array, boolean][] = [];
    for (const [k, [tx, ty]] of near) {
      const rows = (dx: number, dy: number) => tiles.get(key(tx + dx, ty + dy))?.rows ?? NONE;
      const [nw, n, ne, w, c, e, sw, s, se] = [rows(-1, -1), rows(0, -1), rows(1, -1), rows(-1, 0), rows(0, 0), rows(1, 0), rows(-1, 1), rows(0, 1), rows(1, 1)];
      const out = this.spare.pop() ?? new Int32Array(32);
      let changed = false;
      for (let j = 0; j < 32; j++) {
        const up = j ? c[j - 1] : n[31];
        const upW = j ? w[j - 1] : nw[31];
        const upE = j ? e[j - 1] : ne[31];
        const down = j < 31 ? c[j + 1] : s[0];
        const downW = j < 31 ? w[j + 1] : sw[0];
        const downE = j < 31 ? e[j + 1] : se[0];
        const mid = c[j];
        const v = step32(rule, mid, (up << 1) | (upW >>> 31), up, (up >>> 1) | (upE << 31), (mid << 1) | (w[j] >>> 31), (mid >>> 1) | (e[j] << 31), (down << 1) | (downW >>> 31), down, (down >>> 1) | (downE << 31));
        out[j] = v;
        if (v !== mid) changed = true;
      }
      fresh.push([k, tx, ty, out, changed]);
    }
    for (const t of tiles.values()) t.busy = false;
    for (const [k, tx, ty, rows, changed] of fresh) {
      const t = tiles.get(k);
      if (!changed) {
        this.spare.push(rows);
        continue;
      }
      if (t) {
        this.spare.push(t.rows);
        t.rows = rows;
        t.busy = true;
      } else tiles.set(k, { tx, ty, rows, busy: true });
    }
    // Empty tiles are dropped once they have been still for a generation.
    for (const [k, t] of tiles) if (!t.busy && t.rows.every((r) => r === 0)) tiles.delete(k);
    this.generation++;
  }
  bounds(): Bounds | null {
    let b: Bounds | null = null;
    for (const t of this.tiles.values()) {
      let cols = 0;
      let top = -1;
      let bottom = -1;
      for (let j = 0; j < 32; j++) {
        if (!t.rows[j]) continue;
        cols |= t.rows[j];
        if (top < 0) top = j;
        bottom = j;
      }
      if (top < 0) continue;
      const [x, y] = [t.tx * 32, t.ty * 32];
      const west = x + 31 - Math.clz32(cols & -cols);
      const east = x + 31 - Math.clz32(cols);
      b = b
        ? { x0: Math.min(b.x0, west), x1: Math.max(b.x1, east), y0: Math.min(b.y0, y + top), y1: Math.max(b.y1, y + bottom) }
        : { x0: west, x1: east, y0: y + top, y1: y + bottom };
    }
    return b;
  }
  cells(limit = 1e6): [number, number][] {
    const out: [number, number][] = [];
    for (const t of this.tiles.values()) {
      for (let j = 0; j < 32; j++) {
        for (let r = t.rows[j]; r; r &= r - 1) {
          if (out.length >= limit) return out;
          out.push([t.tx * 32 + 31 - Math.clz32(r & -r), t.ty * 32 + j]);
        }
      }
    }
    return out;
  }
  view(out: Float32Array, width: number, height: number, x0: number, y0: number, size: number) {
    out.fill(0);
    const one = 1 / (size * size);
    for (const t of this.tiles.values()) {
      const [bx, by] = [t.tx * 32, t.ty * 32];
      if (bx + 32 <= x0 || by + 32 <= y0 || bx >= x0 + width * size || by >= y0 + height * size) continue;
      for (let j = 0; j < 32; j++) {
        const row = t.rows[j];
        if (!row) continue;
        const v = Math.floor((by + j - y0) / size);
        if (v < 0 || v >= height) continue;
        for (let r = row; r; r &= r - 1) {
          const u = Math.floor((bx + 31 - Math.clz32(r & -r) - x0) / size);
          if (u >= 0 && u < width) out[v * width + u] += one;
        }
      }
    }
  }
}
