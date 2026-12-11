/**
 * Cap sets in 𝔽₃ⁿ: sets with no three distinct points on a line. In 𝔽₃ⁿ three distinct points
 * x, y, z are collinear exactly when x + y + z = 0, so each pair x, y in a cap forbids one third
 * point, −x − y.
 *
 * Largest caps are found exactly by branch and bound for n ≤ 3, and searched for heuristically for
 * n = 4, 5 (any cap found is a lower bound for the maximum, never the maximum itself). Points are
 * encoded as integers in base 3.
 */

/** Published maximum cap sizes in 𝔽₃ⁿ for n = 1…6 (n = 6: Potechin 2008). The tests recompute n ≤ 3. */
export const KNOWN_MAX_CAPS: Readonly<Record<number, number>> = { 1: 2, 2: 4, 3: 9, 4: 20, 5: 45, 6: 112 };

export const MAX_EXACT_CAP_N = 3;

/** The third point on the line through x and y: −x − y, coordinatewise mod 3. */
export function third(x: number, y: number, n: number): number {
  let out = 0;
  let w = 1;
  let a = x;
  let b = y;
  for (let i = 0; i < n; i++) {
    const c = (6 - (a % 3) - (b % 3)) % 3;
    out += c * w;
    w *= 3;
    a = Math.floor(a / 3);
    b = Math.floor(b / 3);
  }
  return out;
}

export function digits(x: number, n: number): number[] {
  const out: number[] = [];
  let v = x;
  for (let i = 0; i < n; i++) {
    out.push(v % 3);
    v = Math.floor(v / 3);
  }
  return out;
}

/** True when no three distinct points of the set are collinear. */
export function isCap(points: readonly number[], n: number): boolean {
  const set = new Set(points);
  if (set.size !== points.length) return false;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) {
      const z = third(points[i], points[j], n);
      if (z !== points[i] && z !== points[j] && set.has(z)) return false;
    }
  return true;
}

/**
 * The Ellenberg–Gijswijt bound in the slice-rank form: a cap in 𝔽₃ⁿ has at most 3·Mₙ points, where
 * Mₙ counts monomials x₁^a₁⋯xₙ^aₙ with every aᵢ ∈ {0, 1, 2} and total degree ≤ 2n/3. It grows
 * like 2.756ⁿ, against 3ⁿ for the whole space.
 */
export function ellenbergGijswijtBound(n: number): number {
  // Count exponent vectors by total degree with a small dynamic programme.
  let ways = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(ways.length + 2).fill(0);
    ways.forEach((w, d) => {
      for (let a = 0; a <= 2; a++) next[d + a] += w;
    });
    ways = next;
  }
  const limit = Math.floor((2 * n) / 3 + 1e-9);
  let M = 0;
  for (let d = 0; d <= limit && d < ways.length; d++) M += ways[d];
  return 3 * M;
}

/**
 * Exact maximum cap in 𝔽₃ⁿ by depth-first search over points in increasing order, with
 * symmetry breaking (affine maps act transitively on pairs of points, so a largest cap may be taken
 * to contain 0 and 1) and the bound "current size + points still allowed". Resumable in slices.
 */
export class ExactCapSearch {
  readonly n: number;
  private readonly N: number;
  best: number[] = [];
  done = false;
  nodes = 0;
  private stack: { cap: number[]; forbidden: Uint8Array; next: number }[];

  constructor(n: number) {
    if (n < 1 || n > MAX_EXACT_CAP_N) throw new Error(`exact cap search needs 1 ≤ n ≤ ${MAX_EXACT_CAP_N}`);
    this.n = n;
    this.N = 3 ** n;
    const start = [0, 1];
    const forbidden = new Uint8Array(this.N);
    forbidden[0] = forbidden[1] = 1;
    forbidden[third(0, 1, n)] = 1;
    this.best = start.slice();
    this.stack = [{ cap: start, forbidden, next: 2 }];
  }

  get progress(): number {
    return this.done ? 1 : 0;
  }

  step(budgetMs = 12): boolean {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t0 = now();
    while (this.stack.length) {
      if (now() - t0 > budgetMs) return true;
      const top = this.stack[this.stack.length - 1];
      let p = top.next;
      while (p < this.N && top.forbidden[p]) p++;
      if (p >= this.N) {
        this.stack.pop();
        continue;
      }
      top.next = p + 1;
      // Bound: allowed points from p on.
      let allowed = 0;
      for (let r = p; r < this.N; r++) if (!top.forbidden[r]) allowed++;
      if (top.cap.length + allowed <= this.best.length) {
        this.stack.pop();
        continue;
      }
      this.nodes++;
      const cap = [...top.cap, p];
      const forbidden = top.forbidden.slice();
      forbidden[p] = 1;
      for (const c of top.cap) forbidden[third(c, p, this.n)] = 1;
      if (cap.length > this.best.length) this.best = cap.slice();
      this.stack.push({ cap, forbidden, next: p + 1 });
    }
    this.done = true;
    return false;
  }

  run(): this {
    while (this.step(1e9));
    return this;
  }
}

/**
 * Heuristic search for large caps: grow a cap greedily in random order, then repeatedly drop one or
 * two random points and regrow, keeping any result at least as large. Every cap it reports is a
 * genuine cap, so its size is a lower bound for the maximum.
 */
export class CapLocalSearch {
  readonly n: number;
  private readonly N: number;
  private random: () => number;
  /** blocked[z] = number of pairs in the cap whose third point is z. */
  private blocked: Int32Array;
  private inCap: Uint8Array;
  cap: number[] = [];
  best: number[] = [];
  rounds = 0;

  constructor(n: number, seed = 1) {
    this.n = n;
    this.N = 3 ** n;
    this.blocked = new Int32Array(this.N);
    this.inCap = new Uint8Array(this.N);
    let s = seed >>> 0 || 1;
    this.random = () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    };
    this.grow();
    this.best = this.cap.slice();
  }

  private add(p: number) {
    for (const c of this.cap) this.blocked[third(c, p, this.n)]++;
    this.cap.push(p);
    this.inCap[p] = 1;
  }

  private remove(p: number) {
    const i = this.cap.indexOf(p);
    if (i < 0) return;
    this.cap.splice(i, 1);
    this.inCap[p] = 0;
    for (const c of this.cap) this.blocked[third(c, p, this.n)]--;
  }

  private grow() {
    const order = [...Array(this.N).keys()];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const p of order) if (!this.inCap[p] && this.blocked[p] === 0) this.add(p);
  }

  private round() {
    const before = this.cap.slice();
    const drop = 1 + Math.floor(this.random() * Math.min(3, Math.max(1, this.cap.length)));
    for (let k = 0; k < drop && this.cap.length; k++) this.remove(this.cap[Math.floor(this.random() * this.cap.length)]);
    this.grow();
    if (this.cap.length < before.length) {
      // Revert.
      for (const p of this.cap.slice()) this.remove(p);
      for (const p of before) this.add(p);
    }
    if (this.cap.length > this.best.length) this.best = this.cap.slice();
    this.rounds++;
  }

  step(budgetMs = 12): void {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t0 = now();
    while (now() - t0 < budgetMs) this.round();
  }
}
