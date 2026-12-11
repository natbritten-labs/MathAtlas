/**
 * Kakeya sets over the prime fields 𝔽_q (q prime): points and lines of 𝔽_qⁿ, the size of a union of
 * lines, the bounds of Dvir (2008) and Bukh–Chao (2021), an exact branch-and-bound search for the
 * smallest Kakeya sets in the plane 𝔽_q², a local search for small Kakeya sets in 𝔽_q³ (an upper
 * bound only), and Dvir's polynomial argument run on a concrete set: Gaussian elimination mod q
 * finds a nonzero polynomial of degree ≤ q − 1 vanishing on the set.
 *
 * Only prime q are handled, so arithmetic is plain integer arithmetic mod q.
 *
 * Points of 𝔽_qⁿ are encoded as integers: (x₀, x₁, …) ↦ x₀ + q·x₁ + q²·x₂ + …
 * A direction is a nonzero vector scaled so that its first nonzero coordinate is 1; there are
 * (qⁿ − 1)/(q − 1) of them. The lines in direction d are {b + t·d : t ∈ 𝔽_q}, one for each base
 * point b whose coordinate at d's leading position is 0, so qⁿ⁻¹ parallel lines per direction.
 */

export const PRIMES = [2, 3, 5, 7, 11, 13] as const;

export function isPrime(q: number): boolean {
  if (!Number.isInteger(q) || q < 2) return false;
  for (let p = 2; p * p <= q; p++) if (q % p === 0) return false;
  return true;
}

/** x mod q in [0, q). */
const mod = (x: number, q: number): number => ((x % q) + q) % q;

/** The inverse of a nonzero x mod a prime q, by Fermat's little theorem. */
export function inv(x: number, q: number): number {
  const a = mod(x, q);
  if (a === 0) throw new Error('0 has no inverse');
  let result = 1;
  let base = a;
  let e = q - 2;
  while (e > 0) {
    if (e & 1) result = (result * base) % q;
    base = (base * base) % q;
    e >>= 1;
  }
  return result;
}

/** Binomial coefficient C(n, k) as a number (exact for the small values used here). */
export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= kk; i++) r = (r * (n - kk + i)) / i;
  return Math.round(r);
}

/** Dvir's lower bound, with the Alon–Tao sharpening: every Kakeya set in 𝔽_qⁿ has at least C(q + n − 1, n) points. */
export const dvirBound = (q: number, n: number): number => binomial(q + n - 1, n);

/** Bukh and Chao (2021): every Kakeya set in 𝔽_qⁿ has density at least 1/2ⁿ⁻¹, i.e. at least qⁿ/2ⁿ⁻¹ points. */
export const bukhChaoBound = (q: number, n: number): number => q ** n / 2 ** (n - 1);

/**
 * The elementary bound: two lines meet in at most one point, so the k-th line of a Kakeya set adds
 * at least q − (k − 1) new points. Summed over the first q lines this gives q(q + 1)/2.
 */
export const trivialLowerBound = (q: number): number => (q * (q + 1)) / 2;

/**
 * The exact minimum size of a Kakeya set in the plane 𝔽_q², from the literature: q(q + 1)/2 for
 * even q, and q(q + 1)/2 + (q − 1)/2 for odd q (conjectured by Faber in 2006; proved, with the
 * extremal sets characterised, by Blokhuis and Mazzocca, arXiv:0911.4370). The tests recompute it by exhaustive search for small q.
 */
export const planeMinimum = (q: number): number => (q % 2 === 0 ? (q * (q + 1)) / 2 : (q * (q + 1)) / 2 + (q - 1) / 2);

export function encode(coords: readonly number[], q: number): number {
  let idx = 0;
  for (let i = coords.length - 1; i >= 0; i--) idx = idx * q + coords[i];
  return idx;
}

export function decode(idx: number, q: number, n: number): number[] {
  const out: number[] = [];
  let v = idx;
  for (let i = 0; i < n; i++) {
    out.push(v % q);
    v = Math.floor(v / q);
  }
  return out;
}

/** All directions of 𝔽_qⁿ, each with first nonzero coordinate 1. */
export function directions(q: number, n: number): number[][] {
  const out: number[][] = [];
  // Leading position k: coordinates before k are 0, coordinate k is 1, the rest are free.
  for (let k = n - 1; k >= 0; k--) {
    const free = n - 1 - k;
    for (let m = 0; m < q ** free; m++) {
      const d = new Array(n).fill(0);
      d[k] = 1;
      let v = m;
      for (let j = k + 1; j < n; j++) {
        d[j] = v % q;
        v = Math.floor(v / q);
      }
      out.push(d);
    }
  }
  return out;
}

export const directionCount = (q: number, n: number): number => (q ** n - 1) / (q - 1);

const leading = (d: readonly number[]): number => d.findIndex((c) => c !== 0);

/** The q points of the line {b + t·d}. */
function linePoints(base: readonly number[], d: readonly number[], q: number): number[] {
  const pts: number[] = [];
  for (let t = 0; t < q; t++) pts.push(encode(base.map((b, i) => mod(b + t * d[i], q)), q));
  return pts;
}

/** The qⁿ⁻¹ parallel lines in direction d, each as a list of point indices. */
export function linesInDirection(d: readonly number[], q: number): number[][] {
  const n = d.length;
  const k = leading(d);
  const lines: number[][] = [];
  for (let m = 0; m < q ** (n - 1); m++) {
    const base = new Array(n).fill(0);
    let v = m;
    for (let j = 0; j < n; j++) {
      if (j === k) continue;
      base[j] = v % q;
      v = Math.floor(v / q);
    }
    lines.push(linePoints(base, d, q));
  }
  return lines;
}

/** The index (among linesInDirection(d)) of the line in direction d through point p. */
export function lineThrough(p: number, d: readonly number[], q: number): number {
  const n = d.length;
  const k = leading(d);
  const x = decode(p, q, n);
  // Move back along d to the base point with coordinate k equal to 0.
  const t = x[k];
  const base = x.map((c, i) => mod(c - t * d[i], q));
  let m = 0;
  let w = 1;
  for (let j = 0; j < n; j++) {
    if (j === k) continue;
    m += base[j] * w;
    w *= q;
  }
  return m;
}

/** Size of the union of a list of lines (point-index arrays). */
export function unionSize(lines: readonly (readonly number[])[]): number {
  const seen = new Set<number>();
  for (const l of lines) for (const p of l) seen.add(p);
  return seen.size;
}

/** True when the point set contains a full line in every direction. */
export function isKakeya(points: ReadonlySet<number>, q: number, n: number): boolean {
  return directions(q, n).every((d) => linesInDirection(d, q).some((l) => l.every((p) => points.has(p))));
}

/** For one direction, the indices of the lines entirely contained in the point set. */
export function fullLines(points: ReadonlySet<number>, d: readonly number[], q: number): number[] {
  const out: number[] = [];
  linesInDirection(d, q).forEach((l, i) => {
    if (l.every((p) => points.has(p))) out.push(i);
  });
  return out;
}

/**
 * Greedy completion: for every direction with no chosen line, pick the line that adds the fewest new
 * points to the current union (ties to the lowest index). `chosen[i]` is a line index or −1.
 */
export function greedyComplete(chosen: readonly number[], q: number, n: number): number[] {
  const dirs = directions(q, n);
  const lines = dirs.map((d) => linesInDirection(d, q));
  const inSet = new Uint8Array(q ** n);
  const out = chosen.slice();
  out.forEach((c, i) => {
    if (c >= 0) for (const p of lines[i][c]) inSet[p] = 1;
  });
  for (let i = 0; i < dirs.length; i++) {
    if (out[i] >= 0) continue;
    let best = 0;
    let bestNew = Infinity;
    lines[i].forEach((l, j) => {
      let fresh = 0;
      for (const p of l) if (!inSet[p]) fresh++;
      if (fresh < bestNew) {
        bestNew = fresh;
        best = j;
      }
    });
    out[i] = best;
    for (const p of lines[i][best]) inSet[p] = 1;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// The smallest Kakeya sets in 𝔽_q², by branch and bound.

/** The largest q for which the exact plane search is offered. */
const MAX_EXACT_Q = 7;

/**
 * Exact search for a smallest Kakeya set in 𝔽_q². One line is chosen in each of the q + 1
 * directions. Symmetry breaking: a translation moves the vertical and horizontal lines to x = 0
 * and y = 0; the scaling (x, y) ↦ (λx, λy) then fixes both and turns the slope-1 line y = x + c into
 * y = x + λc, so c ∈ {0, 1} suffices. The remaining q − 2 slopes are searched depth first, pruning
 * whenever the current union plus the fewest new points some unchosen direction must still add
 * cannot beat the best set found. The work is split into independent prefixes so that it can run in
 * small time slices.
 */
export class PlaneKakeyaSearch {
  readonly q: number;
  /** Lines for directions in search order: vertical, slope 0, slope 1, …, slope q − 1. */
  private readonly lines: number[][][];
  private readonly prefixes: number[][];
  private next = 0;
  private readonly count: Uint8Array;
  private size = 0;
  private readonly choice: number[];
  best: number;
  bestChoice: number[] = [];
  /** Nodes visited, for the record. */
  nodes = 0;

  constructor(q: number) {
    if (!isPrime(q) || q > MAX_EXACT_Q) throw new Error(`exact search needs a prime q ≤ ${MAX_EXACT_Q}`);
    this.q = q;
    const vertical = [0, 1];
    const slopes = Array.from({ length: q }, (_, m) => [1, m]);
    this.lines = [vertical, ...slopes].map((d) => linesInDirection(d, q));
    this.count = new Uint8Array(q * q);
    this.choice = new Array(q + 1).fill(-1);
    this.best = q * q + 1;
    // Fixed: vertical line x = 0 (index 0), horizontal y = 0 (index 0). Slope 1: c ∈ {0, 1}.
    // Prefixes: the slope-1 intercept, and the slope-2 line if there is one.
    this.prefixes = [];
    for (const c of [0, 1]) {
      if (q >= 3) for (let j = 0; j < q; j++) this.prefixes.push([0, 0, this.slopeLine(1, c), j]);
      else this.prefixes.push([0, 0, this.slopeLine(1, c)]);
    }
  }

  /** Index of the line y = m·x + c among the slope-m lines. */
  private slopeLine(m: number, c: number): number {
    return lineThrough(encode([0, c], this.q), [1, m], this.q);
  }

  get done(): boolean {
    return this.next >= this.prefixes.length;
  }

  get progress(): number {
    return this.next / this.prefixes.length;
  }

  private add(dir: number, j: number) {
    for (const p of this.lines[dir][j]) if (this.count[p]++ === 0) this.size++;
    this.choice[dir] = j;
  }

  private remove(dir: number, j: number) {
    for (const p of this.lines[dir][j]) if (--this.count[p] === 0) this.size--;
    this.choice[dir] = -1;
  }

  /** Fewest new points some unchosen direction from `from` on must still add. */
  private bound(from: number): number {
    let worst = 0;
    for (let d = from; d < this.lines.length; d++) {
      let least = Infinity;
      for (const l of this.lines[d]) {
        let fresh = 0;
        for (const p of l) if (!this.count[p]) fresh++;
        if (fresh < least) least = fresh;
        if (least <= worst) break;
      }
      if (least > worst) worst = least;
    }
    return worst;
  }

  private dfs(dir: number) {
    this.nodes++;
    if (dir === this.lines.length) {
      if (this.size < this.best) {
        this.best = this.size;
        this.bestChoice = this.choice.slice();
      }
      return;
    }
    if (this.size + this.bound(dir) >= this.best) return;
    // Try lines that add the fewest new points first, to find good sets early.
    const order = this.lines[dir]
      .map((l, j) => [l.reduce((s, p) => s + (this.count[p] ? 0 : 1), 0), j])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [fresh, j] of order) {
      if (this.size + fresh >= this.best) break;
      this.add(dir, j);
      this.dfs(dir + 1);
      this.remove(dir, j);
    }
  }

  /** Run for about `budgetMs` milliseconds; returns true while work remains. */
  step(budgetMs = 12): boolean {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    while (!this.done) {
      const prefix = this.prefixes[this.next++];
      prefix.forEach((j, dir) => this.add(dir, j));
      this.dfs(prefix.length);
      for (let dir = prefix.length - 1; dir >= 0; dir--) this.remove(dir, prefix[dir]);
      if (now() - t0 > budgetMs) break;
    }
    return !this.done;
  }

  /** Run to completion (for tests). */
  run(): this {
    while (this.step(1e9));
    return this;
  }

  /** The best set found, as point indices. */
  bestPoints(): number[] {
    const set = new Set<number>();
    this.bestChoice.forEach((j, dir) => {
      if (j >= 0) for (const p of this.lines[dir][j]) set.add(p);
    });
    return [...set].sort((a, b) => a - b);
  }
}

// ---------------------------------------------------------------------------------------------
// Small Kakeya sets in 𝔽_q³ by local search (upper bounds only).

/**
 * Coordinate descent with random restarts: start from a random line in every direction, then keep
 * moving one direction at a time to the line that makes the union smallest, until no single move
 * helps; restart from a fresh random choice. Any set it finds is a genuine Kakeya set, so its size is
 * an upper bound for the minimum, never the minimum itself.
 */
export class LocalKakeyaSearch {
  readonly q: number;
  readonly n: number;
  private readonly lines: number[][][];
  private readonly count: Uint16Array;
  private size = 0;
  private choice: number[];
  private random: () => number;
  best = Infinity;
  bestChoice: number[] = [];
  restarts = 0;
  moves = 0;

  constructor(q: number, n = 3, seed = 1) {
    this.q = q;
    this.n = n;
    this.lines = directions(q, n).map((d) => linesInDirection(d, q));
    this.count = new Uint16Array(q ** n);
    this.choice = new Array(this.lines.length).fill(-1);
    let s = seed >>> 0 || 1;
    this.random = () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    };
    this.restart();
  }

  private set(dir: number, j: number) {
    const old = this.choice[dir];
    if (old >= 0) for (const p of this.lines[dir][old]) if (--this.count[p] === 0) this.size--;
    for (const p of this.lines[dir][j]) if (this.count[p]++ === 0) this.size++;
    this.choice[dir] = j;
  }

  private restart() {
    this.count.fill(0);
    this.size = 0;
    this.choice = new Array(this.lines.length).fill(-1);
    for (let d = 0; d < this.lines.length; d++) this.set(d, Math.floor(this.random() * this.lines[d].length));
    this.restarts++;
    this.record();
  }

  private record() {
    if (this.size < this.best) {
      this.best = this.size;
      this.bestChoice = this.choice.slice();
    }
  }

  /** One full sweep over the directions in random order; returns true if anything improved. */
  private sweep(): boolean {
    let improved = false;
    const order = this.lines.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const d of order) {
      const cur = this.choice[d];
      // Points of the current line that only it covers would be lost.
      let curFresh = 0;
      for (const p of this.lines[d][cur]) if (this.count[p] === 1) curFresh++;
      let bestJ = cur;
      let bestFresh = curFresh;
      const onCurrent = new Set(this.lines[d][cur]);
      this.lines[d].forEach((l, j) => {
        if (j === cur) return;
        let fresh = 0;
        for (const p of l) if (this.count[p] - (onCurrent.has(p) ? 1 : 0) === 0) fresh++;
        if (fresh < bestFresh || (fresh === bestFresh && this.random() < 0.3)) {
          if (fresh < bestFresh) improved = true;
          bestFresh = fresh;
          bestJ = j;
        }
      });
      if (bestJ !== cur) {
        this.set(d, bestJ);
        this.moves++;
      }
    }
    this.record();
    return improved;
  }

  step(budgetMs = 12): void {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t0 = now();
    while (now() - t0 < budgetMs) {
      let stale = 0;
      while (stale < 3 && now() - t0 < budgetMs) stale = this.sweep() ? 0 : stale + 1;
      if (stale >= 3) this.restart();
    }
  }

  /** The best set found, as point indices. */
  bestPoints(): number[] {
    const set = new Set<number>();
    this.bestChoice.forEach((j, d) => {
      for (const p of this.lines[d][j]) set.add(p);
    });
    return [...set].sort((a, b) => a - b);
  }
}

// ---------------------------------------------------------------------------------------------
// Dvir's argument in 𝔽_q²: polynomials mod q.

/** A polynomial in x, y over 𝔽_q: a map from monomial "i,j" (for xⁱyʲ) to a nonzero coefficient. */
export type Poly2 = Map<string, number>;

/** Monomials xⁱyʲ with i + j ≤ deg, ordered by total degree then by decreasing power of x. */
function monomials(deg: number): [number, number][] {
  const out: [number, number][] = [];
  for (let d = 0; d <= deg; d++) for (let i = d; i >= 0; i--) out.push([i, d - i]);
  return out;
}

export const monomialCount = (deg: number): number => ((deg + 1) * (deg + 2)) / 2;

const powMod = (b: number, e: number, q: number): number => {
  let r = 1 % q;
  for (let i = 0; i < e; i++) r = (r * b) % q;
  return r;
};

/**
 * A basis of the null space of a matrix mod a prime q, by Gaussian elimination to reduced row
 * echelon form. Returns the rank and one basis vector per free column.
 */
export function nullspaceMod(matrix: readonly (readonly number[])[], cols: number, q: number): { rank: number; basis: number[][] } {
  const A = matrix.map((r) => r.map((v) => mod(v, q)));
  const pivots: number[] = [];
  let row = 0;
  for (let c = 0; c < cols && row < A.length; c++) {
    let p = row;
    while (p < A.length && A[p][c] === 0) p++;
    if (p === A.length) continue;
    [A[row], A[p]] = [A[p], A[row]];
    const iv = inv(A[row][c], q);
    for (let k = 0; k < cols; k++) A[row][k] = (A[row][k] * iv) % q;
    for (let r = 0; r < A.length; r++) {
      if (r === row || A[r][c] === 0) continue;
      const f = A[r][c];
      for (let k = 0; k < cols; k++) A[r][k] = mod(A[r][k] - f * A[row][k], q);
    }
    pivots.push(c);
    row++;
  }
  const free = [];
  for (let c = 0; c < cols; c++) if (!pivots.includes(c)) free.push(c);
  const basis = free.map((f) => {
    const v = new Array(cols).fill(0);
    v[f] = 1;
    pivots.forEach((c, r) => (v[c] = mod(-A[r][f], q)));
    return v;
  });
  return { rank: pivots.length, basis };
}

export function evalPoly2(P: Poly2, x: number, y: number, q: number): number {
  let s = 0;
  for (const [key, c] of P) {
    const [i, j] = key.split(',').map(Number);
    s = (s + c * powMod(x, i, q) * powMod(y, j, q)) % q;
  }
  return s;
}

function degree(P: Poly2): number {
  let d = -1;
  for (const key of P.keys()) {
    const [i, j] = key.split(',').map(Number);
    d = Math.max(d, i + j);
  }
  return d;
}

/** The homogeneous part of top degree. */
export function topPart(P: Poly2): Poly2 {
  const d = degree(P);
  const out: Poly2 = new Map();
  for (const [key, c] of P) {
    const [i, j] = key.split(',').map(Number);
    if (i + j === d) out.set(key, c);
  }
  return out;
}

export interface VanishingResult {
  /** The polynomial found, or null if none of degree ≤ maxDegree vanishes on S. */
  poly: Poly2 | null;
  /** Its degree (−1 when none). */
  degree: number;
  /** Unknowns (monomials of degree ≤ that degree) and equations (points) in the final system. */
  unknowns: number;
  equations: number;
  /** Rank of the final system. */
  rank: number;
}

/**
 * The lowest-degree nonzero polynomial over 𝔽_q vanishing on the points S ⊆ 𝔽_q², trying degrees
 * 0, 1, …, maxDegree in turn (default q − 1). For each degree, the system has one equation per
 * point and one unknown per monomial; it has a nonzero solution whenever there are more unknowns
 * than equations. With degree < q in each variable, a nonzero coefficient vector is a nonzero
 * function on 𝔽_q², so "vanishes on S" is meaningful.
 */
export function vanishingPolynomial(S: readonly number[], q: number, maxDegree = q - 1): VanishingResult {
  let last: VanishingResult = { poly: null, degree: -1, unknowns: 0, equations: S.length, rank: 0 };
  for (let d = 0; d <= maxDegree; d++) {
    const mons = monomials(d);
    const rows = S.map((p) => {
      const [x, y] = decode(p, q, 2);
      return mons.map(([i, j]) => (powMod(x, i, q) * powMod(y, j, q)) % q);
    });
    const { rank, basis } = nullspaceMod(rows, mons.length, q);
    last = { poly: null, degree: -1, unknowns: mons.length, equations: S.length, rank };
    if (!basis.length) continue;
    // Prefer a basis vector of full degree d (one exists: lower degrees had no solution).
    const vec = basis.find((v) => v.some((c, k) => c !== 0 && mons[k][0] + mons[k][1] === d)) ?? basis[0];
    const P: Poly2 = new Map();
    vec.forEach((c, k) => {
      if (c) P.set(`${mons[k][0]},${mons[k][1]}`, c);
    });
    return { poly: P, degree: degree(P), unknowns: mons.length, equations: S.length, rank };
  }
  return last;
}

/**
 * The directions (as [1, m] or [0, 1]) at which the homogeneous polynomial H vanishes. If S
 * contained a full line in direction v, P restricted to that line would be a polynomial in t of
 * degree ≤ deg P < q with q zeros, hence zero; its tᵈ coefficient is H(v), so H(v) = 0.
 */
export function vanishingDirections(H: Poly2, q: number): number[][] {
  return directions(q, 2).filter((d) => evalPoly2(H, d[0], d[1], q) === 0);
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) =>
  String(k)
    .split('')
    .map((c) => SUPERSCRIPTS[Number(c)])
    .join('');

/** "3x²y + 2x + 4", highest degree first. */
export function formatPoly2(P: Poly2 | null): string {
  if (!P || P.size === 0) return '0';
  const terms = [...P.entries()]
    .map(([key, c]) => {
      const [i, j] = key.split(',').map(Number);
      return { i, j, c };
    })
    .sort((a, b) => b.i + b.j - (a.i + a.j) || b.i - a.i);
  return terms
    .map(({ i, j, c }) => {
      const mono = `${i ? `x${i > 1 ? sup(i) : ''}` : ''}${j ? `y${j > 1 ? sup(j) : ''}` : ''}`;
      if (!mono) return String(c);
      return `${c === 1 ? '' : c}${mono}`;
    })
    .join(' + ');
}

/** "slope m" or "vertical" for a plane direction. */
export function directionName(d: readonly number[]): string {
  return d[0] === 0 ? 'vertical' : `slope ${d[1]}`;
}
