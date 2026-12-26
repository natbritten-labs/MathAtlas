import type { Bounds, Cells } from './rle';
import { LIFE, step32, type LifeRule } from './rules';
import type { Universe } from './universe';

/** What became of a request to move on: finished, stopped for lack of time (ask again to go on), or out of memory. */
export type Progress = 'done' | 'more' | 'full';
class Stop {
  constructor(readonly why: 'more' | 'full') {}
}

const BYTES_PER_NODE = 4 * 7 + 8 + 1 + 1;
/** Coordinates stay whole numbers up to here. */
export const MAX_LEVEL = 50;
export const MAX_JUMP = MAX_LEVEL - 4;

/**
 * Bill Gosper’s Hashlife (1984). The grid is a tree of squares, each made of four squares half as wide, and two squares
 * with the same contents are the same node. Every node remembers what its middle half turns into, so that work done
 * once is never done again, wherever and whenever the same square comes back.
 *
 * Node 0 means “none”. The smallest nodes, of level 3, are 8 × 8 cells: rows 0–3 in `a` and rows 4–7 in `b`, one byte
 * a row, bit i for the cell i to the right.
 */
export class Hashlife implements Universe {
  generation = 0;
  /** Squares worked out from their parts since the start, and answers that were already known. */
  worked = 0;
  remembered = 0;
  private a: Int32Array;
  private b: Int32Array;
  private c: Int32Array;
  private d: Int32Array;
  /** Next node with the same hash. */
  private link: Int32Array;
  /** The middle half after 2^(level−2) generations. */
  private far: Int32Array;
  /** The middle half after 2^nearJ generations, for shorter steps. */
  private near: Int32Array;
  private nearJ: Int8Array;
  private pop: Float64Array;
  private lev: Uint8Array;
  private table: Int32Array;
  private used = 1;
  private empties: number[] = [];
  private root: number;
  private deadline = Infinity;
  private ticks = 0;

  constructor(cells: Cells = [], readonly rule: LifeRule = LIFE, readonly maxNodes = 3_000_000) {
    if (rule.birth & 1) throw new Error('A rule that fills empty space needs a finite board');
    const n = Math.min(1 << 14, maxNodes);
    [this.a, this.b, this.c, this.d, this.link, this.far, this.near] = Array.from({ length: 7 }, () => new Int32Array(n));
    this.nearJ = new Int8Array(n).fill(-1);
    this.pop = new Float64Array(n);
    this.lev = new Uint8Array(n);
    this.table = new Int32Array(1 << 15);
    this.root = this.build(cells);
  }

  get population() {
    return this.pop[this.root];
  }
  /** Nodes in memory, and the space set aside for them. */
  get nodes() {
    return this.used - 1;
  }
  get bytes() {
    return this.a.length * BYTES_PER_NODE + this.table.length * 4;
  }

  private grow() {
    const n = Math.min(this.maxNodes, this.a.length * 2);
    if (n <= this.a.length) throw new Stop('full');
    const more = <T extends Int32Array | Int8Array | Uint8Array | Float64Array>(old: T, fill = 0): T => {
      const out = new (old.constructor as new (k: number) => T)(n);
      if (fill) out.fill(fill);
      out.set(old);
      return out;
    };
    this.a = more(this.a);
    this.b = more(this.b);
    this.c = more(this.c);
    this.d = more(this.d);
    this.link = more(this.link);
    this.far = more(this.far);
    this.near = more(this.near);
    this.nearJ = more(this.nearJ, -1);
    this.pop = more(this.pop);
    this.lev = more(this.lev);
    this.rehash(n * 2);
  }
  private rehash(size: number) {
    let bits = 1;
    while (bits < size) bits *= 2;
    this.table = new Int32Array(bits);
    for (let i = 1; i < this.used; i++) {
      const h = this.hash(this.lev[i], this.a[i], this.b[i], this.c[i], this.d[i]);
      this.link[i] = this.table[h];
      this.table[h] = i;
    }
  }
  private hash(level: number, a: number, b: number, c: number, d: number) {
    let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca77) ^ Math.imul(c, 0xc2b2ae3d) ^ Math.imul(d, 0x27d4eb2f) ^ level;
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 13;
    return h & (this.table.length - 1);
  }
  private find(level: number, a: number, b: number, c: number, d: number, pop: number): number {
    let h = this.hash(level, a, b, c, d);
    for (let i = this.table[h]; i; i = this.link[i]) if (this.a[i] === a && this.b[i] === b && this.c[i] === c && this.d[i] === d && this.lev[i] === level) return i;
    if (this.used >= this.a.length) {
      this.grow();
      h = this.hash(level, a, b, c, d);
    }
    const i = this.used++;
    this.a[i] = a;
    this.b[i] = b;
    this.c[i] = c;
    this.d[i] = d;
    this.lev[i] = level;
    this.pop[i] = pop;
    this.far[i] = 0;
    this.near[i] = 0;
    this.nearJ[i] = -1;
    this.link[i] = this.table[h];
    this.table[h] = i;
    return i;
  }
  private leaf(lo: number, hi: number): number {
    return this.find(3, lo, hi, 0, 0, bits(lo) + bits(hi));
  }
  private join(nw: number, ne: number, sw: number, se: number): number {
    const { pop } = this;
    return this.find(this.lev[nw] + 1, nw, ne, sw, se, pop[nw] + pop[ne] + pop[sw] + pop[se]);
  }
  private empty(level: number): number {
    for (let l = this.empties.length + 3; l <= level; l++) {
      const e = l === 3 ? this.leaf(0, 0) : this.join(this.empties[l - 4], this.empties[l - 4], this.empties[l - 4], this.empties[l - 4]);
      this.empties.push(e);
    }
    return this.empties[level - 3];
  }

  private build(cells: Cells): number {
    let reach = 8;
    for (const [x, y] of cells) reach = Math.max(reach, x + 1, -x, y + 1, -y);
    let level = 4;
    while (2 ** (level - 1) < reach) level++;
    if (level > MAX_LEVEL) throw new Error('This pattern is too wide');
    const make = (list: Cells, l: number, x0: number, y0: number): number => {
      if (!list.length) return this.empty(l);
      if (l === 3) {
        let lo = 0;
        let hi = 0;
        for (const [x, y] of list) {
          const j = y - y0;
          if (j < 4) lo |= 1 << (8 * j + x - x0);
          else hi |= 1 << (8 * (j - 4) + x - x0);
        }
        return this.leaf(lo, hi);
      }
      const h = 2 ** (l - 1);
      const part: [number, number][][] = [[], [], [], []];
      for (const [x, y] of list) part[(x >= x0 + h ? 1 : 0) + (y >= y0 + h ? 2 : 0)].push([x, y]);
      return this.join(make(part[0], l - 1, x0, y0), make(part[1], l - 1, x0 + h, y0), make(part[2], l - 1, x0, y0 + h), make(part[3], l - 1, x0 + h, y0 + h));
    };
    const h = 2 ** (level - 1);
    return make(cells, level, -h, -h);
  }

  /** The 8 × 8 middle of a square of 16 × 16 cells, `generations` later (0 to 4). */
  private base(n: number, generations: number): number {
    const r = ROWS;
    for (let k = 0; k < 4; k++) {
      const s = 8 * k;
      r[k] = ((this.a[this.a[n]] >>> s) & 255) | (((this.a[this.b[n]] >>> s) & 255) << 8);
      r[k + 4] = ((this.b[this.a[n]] >>> s) & 255) | (((this.b[this.b[n]] >>> s) & 255) << 8);
      r[k + 8] = ((this.a[this.c[n]] >>> s) & 255) | (((this.a[this.d[n]] >>> s) & 255) << 8);
      r[k + 12] = ((this.b[this.c[n]] >>> s) & 255) | (((this.b[this.d[n]] >>> s) & 255) << 8);
    }
    for (let g = 0; g < generations; g++) {
      let up = r[g];
      for (let j = g + 1; j < 15 - g; j++) {
        const mid = r[j];
        const down = r[j + 1];
        r[j] = step32(this.rule, mid, up << 1, up, up >>> 1, mid << 1, mid >>> 1, down << 1, down, down >>> 1) & 0xffff;
        up = mid;
      }
    }
    const cut = (j: number) => (r[j] >>> 4) & 255;
    return this.leaf(cut(4) | (cut(5) << 8) | (cut(6) << 16) | (cut(7) << 24), cut(8) | (cut(9) << 8) | (cut(10) << 16) | (cut(11) << 24));
  }
  /** The middle half of a square, now. */
  private middle(n: number): number {
    if (this.lev[n] === 4) return this.base(n, 0);
    const { a, b, c, d } = this;
    return this.join(d[a[n]], c[b[n]], b[c[n]], a[d[n]]);
  }
  /** The middle half of a square after 2^j generations, or after 2^(level−2) if that is sooner. */
  private ahead(n: number, j: number): number {
    const level = this.lev[n];
    if (this.pop[n] === 0) return this.empty(level - 1);
    const fast = j >= level - 2;
    const known = fast ? this.far[n] : this.nearJ[n] === j ? this.near[n] : 0;
    if (known) {
      this.remembered++;
      return known;
    }
    if ((++this.ticks & 1023) === 0 && now() > this.deadline) throw new Stop('more');
    let out: number;
    if (level === 4) out = this.base(n, fast ? 4 : 1 << j);
    else {
      const { a, b, c, d } = this;
      const [nw, ne, sw, se] = [a[n], b[n], c[n], d[n]];
      const parts = [
        nw,
        this.join(b[nw], a[ne], d[nw], c[ne]),
        ne,
        this.join(c[nw], d[nw], a[sw], b[sw]),
        this.join(d[nw], c[ne], b[sw], a[se]),
        this.join(c[ne], d[ne], a[se], b[se]),
        sw,
        this.join(b[sw], a[se], d[sw], c[se]),
        se,
      ];
      for (let i = 0; i < 9; i++) parts[i] = fast ? this.ahead(parts[i], j) : this.middle(parts[i]);
      const [p0, p1, p2, p3, p4, p5, p6, p7, p8] = parts;
      const q0 = this.ahead(this.join(p0, p1, p3, p4), j);
      const q1 = this.ahead(this.join(p1, p2, p4, p5), j);
      const q2 = this.ahead(this.join(p3, p4, p6, p7), j);
      const q3 = this.ahead(this.join(p4, p5, p7, p8), j);
      out = this.join(q0, q1, q2, q3);
    }
    this.worked++;
    if (fast) this.far[n] = out;
    else {
      this.near[n] = out;
      this.nearJ[n] = j;
    }
    return out;
  }
  private pad(n: number): number {
    const { a, b, c, d } = this;
    const e = this.empty(this.lev[n] - 1);
    return this.join(this.join(e, e, e, a[n]), this.join(e, e, b[n], e), this.join(e, c[n], e, e), this.join(d[n], e, e, e));
  }
  /** Whether everything alive is in the middle quarter of the square. */
  private central(n: number): boolean {
    if (this.lev[n] < 6) return this.pop[n] === 0;
    const { a, b, c, d, pop } = this;
    return pop[a[n]] === pop[d[d[a[n]]]] && pop[b[n]] === pop[c[c[b[n]]]] && pop[c[n]] === pop[b[b[c[n]]]] && pop[d[n]] === pop[a[a[d[n]]]];
  }

  /**
   * Moves on by 2^j generations, spending about `budget` milliseconds. If time runs out, everything found so far is
   * remembered and the generation is unchanged: call again with the same j to go on.
   */
  advance(j: number, budget = Infinity): Progress {
    if (j < 0 || j > MAX_JUMP || !Number.isInteger(j)) throw new Error('No such step');
    this.deadline = now() + budget;
    for (let attempt = 0; ; attempt++) {
      try {
        let n = this.root;
        while (this.lev[n] < j + 3 || !this.central(n)) {
          if (this.lev[n] >= MAX_LEVEL) return 'full';
          n = this.pad(n);
        }
        this.root = this.trim(this.ahead(n, j));
        this.generation += 2 ** j;
        return 'done';
      } catch (e) {
        if (!(e instanceof Stop)) throw e;
        if (e.why === 'more') return 'more';
        // Out of room: forget what the pattern no longer uses, and try once more.
        this.collect();
        if (attempt > 0 || this.used > 0.7 * this.maxNodes) return 'full';
      }
    }
  }
  /** Peels off empty borders. */
  private trim(n: number): number {
    for (;;) {
      // Read afresh each time: making a node can move the lists.
      const { a, b, c, d, pop } = this;
      if (this.lev[n] <= 4 || pop[a[n]] !== pop[d[a[n]]] || pop[b[n]] !== pop[c[b[n]]] || pop[c[n]] !== pop[b[c[n]]] || pop[d[n]] !== pop[a[d[n]]]) return n;
      n = this.join(d[a[n]], c[b[n]], b[c[n]], a[d[n]]);
    }
  }
  /** Forgets every node the present pattern does not use. */
  collect() {
    const map = new Int32Array(this.used);
    const order: number[] = [];
    const walk = (n: number) => {
      if (map[n]) return;
      if (this.lev[n] > 3) {
        walk(this.a[n]);
        walk(this.b[n]);
        walk(this.c[n]);
        walk(this.d[n]);
      }
      order.push(n);
      map[n] = order.length;
    };
    walk(this.root);
    const { a, b, c, d, lev, pop, far, near, nearJ } = this;
    const rows = order.map((n) => (lev[n] > 3 ? [map[a[n]], map[b[n]], map[c[n]], map[d[n]]] : [a[n], b[n], 0, 0]));
    const levels = order.map((n) => lev[n]);
    const pops = order.map((n) => pop[n]);
    const fars = order.map((n) => map[far[n]]);
    const nears = order.map((n) => map[near[n]]);
    const js = order.map((n) => nearJ[n]);
    rows.forEach((r, i) => {
      [a[i + 1], b[i + 1], c[i + 1], d[i + 1]] = r;
      lev[i + 1] = levels[i];
      pop[i + 1] = pops[i];
      far[i + 1] = fars[i];
      near[i + 1] = nears[i];
      nearJ[i + 1] = js[i];
    });
    this.used = order.length + 1;
    this.root = map[this.root];
    this.empties = [];
    this.rehash(this.table.length);
  }

  get(x: number, y: number): number {
    let n = this.root;
    let h = 2 ** (this.lev[n] - 1);
    if (x < -h || y < -h || x >= h || y >= h) return 0;
    let [u, v] = [x + h, y + h];
    while (this.lev[n] > 3) {
      const [right, low] = [u >= h, v >= h];
      n = low ? (right ? this.d[n] : this.c[n]) : right ? this.b[n] : this.a[n];
      if (right) u -= h;
      if (low) v -= h;
      h /= 2;
    }
    return v < 4 ? (this.a[n] >>> (8 * v + u)) & 1 : (this.b[n] >>> (8 * (v - 4) + u)) & 1;
  }
  set(x: number, y: number, alive: boolean) {
    const reach = Math.max(x + 1, -x, y + 1, -y);
    if (reach > 2 ** (MAX_LEVEL - 4)) return;
    const put = (n: number, u: number, v: number): number => {
      if (this.lev[n] === 3) {
        const lower = v >= 4;
        const bit = 1 << (8 * (v & 3) + u);
        const lo = lower ? this.a[n] : alive ? this.a[n] | bit : this.a[n] & ~bit;
        const hi = !lower ? this.b[n] : alive ? this.b[n] | bit : this.b[n] & ~bit;
        return this.leaf(lo, hi);
      }
      const h = 2 ** (this.lev[n] - 1);
      const kids = [this.a[n], this.b[n], this.c[n], this.d[n]];
      const i = (u >= h ? 1 : 0) + (v >= h ? 2 : 0);
      kids[i] = put(kids[i], u % h, v % h);
      return this.join(kids[0], kids[1], kids[2], kids[3]);
    };
    const go = () => {
      while (2 ** (this.lev[this.root] - 1) < reach) this.root = this.pad(this.root);
      const h = 2 ** (this.lev[this.root] - 1);
      this.root = put(this.root, x + h, y + h);
    };
    try {
      go();
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
      this.collect();
      go();
    }
  }
  bounds(): Bounds | null {
    if (!this.population) return null;
    // Walk down each side separately, taking only nodes that could reach the edge.
    const top = this.lev[this.root];
    const h = 2 ** (top - 1);
    const side = (vertical: boolean, last: boolean): number => {
      let row = new Set([this.root]);
      let at = 0;
      for (let l = top; l > 3; l--) {
        const half = 2 ** (l - 1);
        const near = new Set<number>();
        const far = new Set<number>();
        for (const n of row) {
          const kids = [this.a[n], this.b[n], this.c[n], this.d[n]];
          kids.forEach((k, i) => {
            if (!this.pop[k]) return;
            const second = vertical ? i >= 2 : (i & 1) === 1;
            (second === last ? near : far).add(k);
          });
        }
        const pick = near.size ? near : far;
        if ((pick === near) === last) at += half;
        row = pick;
      }
      let best = last ? -1 : 8;
      for (const n of row) {
        for (let v = 0; v < 8; v++) {
          const byte = ((v < 4 ? this.a[n] : this.b[n]) >>> (8 * (v & 3))) & 255;
          for (let u = 0; u < 8; u++) if ((byte >> u) & 1) best = last ? Math.max(best, vertical ? v : u) : Math.min(best, vertical ? v : u);
        }
      }
      return at + best - h;
    };
    return { x0: side(false, false), x1: side(false, true), y0: side(true, false), y1: side(true, true) };
  }
  private leaves(n: number, x: number, y: number, inside: (x: number, y: number, w: number) => boolean, each: (n: number, x: number, y: number, w: number) => boolean | void) {
    if (!this.pop[n]) return;
    const w = 2 ** this.lev[n];
    if (!inside(x, y, w)) return;
    if (each(n, x, y, w) || this.lev[n] === 3) return;
    const h = w / 2;
    this.leaves(this.a[n], x, y, inside, each);
    this.leaves(this.b[n], x + h, y, inside, each);
    this.leaves(this.c[n], x, y + h, inside, each);
    this.leaves(this.d[n], x + h, y + h, inside, each);
  }
  private eachBit(n: number, each: (u: number, v: number) => void) {
    for (let v = 0; v < 8; v++) {
      let byte = ((v < 4 ? this.a[n] : this.b[n]) >>> (8 * (v & 3))) & 255;
      for (; byte; byte &= byte - 1) each(31 - Math.clz32(byte & -byte), v);
    }
  }
  cells(limit = 1e6): [number, number][] {
    const out: [number, number][] = [];
    const h = 2 ** (this.lev[this.root] - 1);
    this.leaves(this.root, -h, -h, () => out.length < limit, (n, x, y) => {
      if (this.lev[n] === 3) this.eachBit(n, (u, v) => out.length < limit && out.push([x + u, y + v]));
    });
    return out;
  }
  view(out: Float32Array, width: number, height: number, x0: number, y0: number, size: number) {
    out.fill(0);
    const h = 2 ** (this.lev[this.root] - 1);
    const [x1, y1] = [x0 + width * size, y0 + height * size];
    const one = 1 / (size * size);
    const add = (x: number, y: number, n: number) => {
      const [u, v] = [Math.floor((x - x0) / size), Math.floor((y - y0) / size)];
      if (u >= 0 && v >= 0 && u < width && v < height) out[v * width + u] += n * one;
    };
    this.leaves(
      this.root, -h, -h,
      (x, y, w) => x < x1 && y < y1 && x + w > x0 && y + w > y0,
      (n, x, y, w) => {
        if (w <= size) {
          add(x, y, this.pop[n]);
          return true;
        }
        if (this.lev[n] === 3) this.eachBit(n, (u, v) => add(x + u, y + v, 1));
      },
    );
  }
  /** How many different squares of each size the pattern is made of, smallest first. */
  shape(): { size: number; different: number }[] {
    const levels = new Map<number, number>();
    const seen = new Set<number>();
    const walk = (n: number) => {
      if (seen.has(n)) return;
      seen.add(n);
      levels.set(this.lev[n], (levels.get(this.lev[n]) ?? 0) + 1);
      if (this.lev[n] > 3) for (const k of [this.a[n], this.b[n], this.c[n], this.d[n]]) walk(k);
    };
    walk(this.root);
    return [...levels].sort((p, q) => p[0] - q[0]).map(([l, different]) => ({ size: 2 ** l, different }));
  }
}

const ROWS = new Int32Array(16);
const now = () => (typeof performance === 'undefined' ? Date.now() : performance.now());
function bits(v: number) {
  let x = v - ((v >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

/** Moves on by any whole number of generations, as a sum of powers of two. For tests and short jumps. */
export function jump(life: Hashlife, generations: number): Progress {
  for (let j = 0, n = generations; n >= 1; j++, n = Math.floor(n / 2)) {
    if (n % 2 === 1) {
      const p = life.advance(j);
      if (p !== 'done') return p;
    }
  }
  return 'done';
}
