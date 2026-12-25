/**
 * Searching for schemes modulo 2 by walking (Kauers and Moosbauer's flip graph, 2022).
 *
 * Modulo 2 a product is three sets of matrix entries, kept here as bit masks (a, b, c): the entries of A
 * that are added, the entries of B that are added, and the entries of C that receive the product. When two
 * products share a set, say a, then
 *     a⊗b⊗c + a⊗b′⊗c′ = a⊗(b+b′)⊗c + a⊗b′⊗(c+c′),
 * so the scheme can be changed without spoiling it. If a set becomes empty, that product disappears.
 */
import type { Scheme } from './scheme';

export interface BitScheme {
  m: number;
  n: number;
  p: number;
  /** Three masks for each product. */
  rows: [number, number, number][];
}

export function bitSchoolbook(m: number, n: number, p: number): BitScheme {
  const rows: [number, number, number][] = [];
  for (let i = 0; i < m; i++) for (let k = 0; k < p; k++) for (let j = 0; j < n; j++) rows.push([1 << (i * n + j), 1 << (j * p + k), 1 << (i * p + k)]);
  return { m, n, p, rows };
}

const bitsOf = (mask: number, size: number): number[] => Array.from({ length: size }, (_, i) => (mask >> i) & 1);

export function toScheme({ m, n, p, rows }: BitScheme): Scheme {
  return { m, n, p, u: rows.map((r) => bitsOf(r[0], m * n)), v: rows.map((r) => bitsOf(r[1], n * p)), w: rows.map((r) => bitsOf(r[2], m * p)), mod2: true };
}

/** A scheme reduced modulo 2, as masks. */
export function fromScheme(s: Scheme): BitScheme {
  const mask = (row: readonly number[]) => row.reduce((t, x, i) => t | ((Math.abs(x) % 2) << i), 0);
  return { m: s.m, n: s.n, p: s.p, rows: s.u.map((u, k): [number, number, number] => [mask(u), mask(s.v[k]), mask(s.w[k])]) };
}

/** An exact check modulo 2, by comparing the tensors entry by entry. */
export function bitCorrect({ m, n, p, rows }: BitScheme): boolean {
  for (let a = 0; a < m * n; a++)
    for (let b = 0; b < n * p; b++) {
      let c = 0;
      for (const r of rows) if ((r[0] >> a) & 1 && (r[1] >> b) & 1) c ^= r[2];
      const right = a % n === Math.floor(b / p) ? 1 << (Math.floor(a / n) * p + (b % p)) : 0;
      if (c !== right) return false;
    }
  return true;
}

export interface Flip {
  i: number;
  j: number;
  /** The factor the two products share: 0 for A, 1 for B, 2 for C. */
  shared: 0 | 1 | 2;
  /** Which of the other two factors is added into product i. */
  swap: boolean;
}

/** Pairs of products that share a factor. */
export function sharedPairs(rows: readonly (readonly number[])[]): { i: number; j: number; shared: 0 | 1 | 2 }[] {
  const out: { i: number; j: number; shared: 0 | 1 | 2 }[] = [];
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) for (const f of [0, 1, 2] as const) if (rows[i][f] === rows[j][f]) out.push({ i, j, shared: f });
  return out;
}

/** Make a flip. The answer has the same number of products, or fewer if one vanished. */
export function flip(s: BitScheme, { i, j, shared, swap }: Flip): BitScheme {
  const rows = s.rows.map((r): [number, number, number] => [...r]);
  if (i === j || rows[i][shared] !== rows[j][shared]) throw new Error('those products share nothing there');
  const x = ((shared + (swap ? 2 : 1)) % 3) as 0 | 1 | 2;
  const y = ((shared + (swap ? 1 : 2)) % 3) as 0 | 1 | 2;
  rows[i][x] ^= rows[j][x];
  rows[j][y] ^= rows[i][y];
  return { ...s, rows: rows.filter((r) => r[0] && r[1] && r[2]) };
}

/** The way out of a dead end: rewrite two products as three. */
export function split(s: BitScheme, i: number, j: number): BitScheme {
  const [a, b, c] = s.rows[i];
  const [a2, b2, c2] = s.rows[j];
  const made: [number, number, number][] = [[a, b ^ b2, c], [a, b2, c ^ c2], [a ^ a2, b2, c2]];
  return { ...s, rows: [...s.rows.filter((_, k) => k !== i && k !== j), ...made].filter((r) => r[0] && r[1] && r[2]) };
}

/** A random walk that can be run a slice at a time. */
export class FlipWalk {
  readonly m: number;
  readonly n: number;
  readonly p: number;
  best: BitScheme;
  steps = 0;
  /** Steps since the number of products last fell below the best so far. */
  since = 0;
  restarts = 0;
  private f: [Int32Array, Int32Array, Int32Array];
  private r = 0;
  private pairs: number[] = [];

  constructor(start: BitScheme, private rand: () => number, private patience = 50_000) {
    this.m = start.m;
    this.n = start.n;
    this.p = start.p;
    this.best = start;
    const room = start.rows.length + 8;
    this.f = [new Int32Array(room), new Int32Array(room), new Int32Array(room)];
    this.load(start);
  }

  get rank(): number {
    return this.r;
  }

  current(): BitScheme {
    return { m: this.m, n: this.n, p: this.p, rows: Array.from({ length: this.r }, (_, i): [number, number, number] => [this.f[0][i], this.f[1][i], this.f[2][i]]) };
  }

  private load(s: BitScheme) {
    this.r = s.rows.length;
    s.rows.forEach((row, i) => row.forEach((x, k) => (this.f[k][i] = x)));
    this.rebuild();
  }

  // A pair is packed as shared + 3·(i + 256·j).
  private rebuild() {
    this.pairs = [];
    for (let k = 0; k < 3; k++) for (let j = 1; j < this.r; j++) for (let i = 0; i < j; i++) if (this.f[k][i] === this.f[k][j]) this.pairs.push(k + 3 * (i + 256 * j));
  }

  private changed(row: number, k: number) {
    const ps = this.pairs;
    for (let q = ps.length - 1; q >= 0; q--) {
      const code = ps[q];
      if (code % 3 !== k) continue;
      const ij = (code - k) / 3;
      if (ij % 256 === row || ij >> 8 === row) {
        ps[q] = ps[ps.length - 1];
        ps.pop();
      }
    }
    const f = this.f[k];
    for (let i = 0; i < this.r; i++) if (i !== row && f[i] === f[row]) ps.push(k + 3 * (i < row ? i + 256 * row : row + 256 * i));
  }

  private drop() {
    let kept = 0;
    for (let i = 0; i < this.r; i++)
      if (this.f[0][i] && this.f[1][i] && this.f[2][i]) {
        for (let k = 0; k < 3; k++) this.f[k][kept] = this.f[k][i];
        kept++;
      }
    this.r = kept;
    this.rebuild();
    if (kept < this.best.rows.length) {
      this.best = this.current();
      this.since = 0;
    }
  }

  /** Take up to `count` steps. */
  run(count: number): void {
    for (let t = 0; t < count; t++) {
      this.steps++;
      this.since++;
      if (!this.pairs.length || this.since % this.patience === 0) {
        // Stuck, or no luck for a long time: go up by one product, but never far above the best.
        if (this.r <= this.best.rows.length + 1 && this.r > 1) {
          const i = Math.floor(this.rand() * this.r);
          const j = (i + 1 + Math.floor(this.rand() * (this.r - 1))) % this.r;
          this.load(split(this.current(), i, j));
        } else {
          this.load(this.best);
          this.restarts++;
        }
        continue;
      }
      const code = this.pairs[Math.floor(this.rand() * this.pairs.length)];
      const k = code % 3;
      const ij = (code - k) / 3;
      const turn = Math.floor(this.rand() * 4);
      const i = turn & 1 ? ij % 256 : ij >> 8;
      const j = turn & 1 ? ij >> 8 : ij % 256;
      const x = (k + (turn & 2 ? 2 : 1)) % 3;
      const y = (k + (turn & 2 ? 1 : 2)) % 3;
      this.f[x][i] ^= this.f[x][j];
      this.f[y][j] ^= this.f[y][i];
      if (!this.f[x][i] || !this.f[y][j]) this.drop();
      else {
        this.changed(i, x);
        this.changed(j, y);
      }
    }
  }
}
