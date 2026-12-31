/**
 * The travelling salesman problem on marks in the plane: closed routes that visit every mark once,
 * and the moves that shorten them. Coordinates are whole numbers (centimetres on the ice), so that
 * asking whether two stretches cross has an exact answer.
 */

/** How many marks each mark keeps in its list of near ones */
const NEAR = 8;
/** A move has to win more than rounding could */
const LEAST = 1e-7;

type Point = readonly [number, number];
const side = (a: Point, b: Point, c: Point) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const between = (a: Point, b: Point, c: Point) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);

/** Whether the stretches ab and cd have any point in common. Exact for whole coordinates below 2²⁴. */
export function meet(a: Point, b: Point, c: Point, d: Point) {
  const [p, q, r, s] = [side(a, b, c), side(a, b, d), side(c, d, a), side(c, d, b)];
  if (p * q < 0 && r * s < 0) return true;
  return (p === 0 && between(a, b, c)) || (q === 0 && between(a, b, d)) || (r === 0 && between(c, d, a)) || (s === 0 && between(c, d, b));
}

/** Go to the nearest mark not yet visited, until none is left. Returns the marks in the order of the visit. */
export function nearestFirst(x: ArrayLike<number>, y: ArrayLike<number>, n = x.length, start = 0): Int32Array {
  const order = new Int32Array(n);
  const left = Int32Array.from({ length: n }, (_, i) => i);
  let here = start;
  let count = n;
  left[start] = left[--count];
  order[0] = start;
  for (let k = 1; k < n; k++) {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < count; i++) {
      const [dx, dy] = [x[left[i]] - x[here], y[left[i]] - y[here]];
      const d = dx * dx + dy * dy;
      if (d < least) { least = d; best = i; }
    }
    here = left[best];
    left[best] = left[--count];
    order[k] = here;
  }
  return order;
}

/** The number of decimal digits of (n − 1)!/2, which is how many different closed routes n marks have */
export function digitsOfRoutes(n: number) {
  let log = -Math.log10(2);
  for (let k = 2; k < n; k++) log += Math.log10(k);
  return Math.floor(log) + 1;
}

/** Two stretches ab and cd of a route that have a point in common */
export type Tangle = [number, number, number, number];

/** The stretches ab and cd have gone, and ac and bd have come in their place */
export type Swap = (a: number, b: number, c: number, d: number) => void;

/** A closed route. It is a true one at every moment: the only things that can happen to it are a swap, a new mark, and a mark that moves. */
export class Route {
  x: Float64Array;
  y: Float64Array;
  n: number;
  length = 0;
  /** Called after every swap */
  onSwap: Swap | null = null;
  private order: Int32Array;
  private place: Int32Array;
  private near: Int32Array;
  /** Marks around which something has changed since they were last looked at */
  private queue: number[] = [];
  private queued: Uint8Array;
  private knots: Tangle[] = [];

  constructor(x: ArrayLike<number>, y: ArrayLike<number>, order: ArrayLike<number>, room = order.length) {
    this.n = order.length;
    this.x = new Float64Array(room);
    this.y = new Float64Array(room);
    this.x.set(Array.from({ length: this.n }, (_, i) => x[i]));
    this.y.set(Array.from({ length: this.n }, (_, i) => y[i]));
    this.order = new Int32Array(room);
    this.order.set(order);
    this.place = new Int32Array(room);
    for (let i = 0; i < this.n; i++) this.place[order[i]] = i;
    this.near = new Int32Array(room * NEAR);
    this.queued = new Uint8Array(room);
    this.lookAround();
    this.length = this.measure();
  }

  next(a: number) { const p = this.place[a] + 1; return this.order[p === this.n ? 0 : p]; }
  prev(a: number) { const p = this.place[a]; return this.order[p === 0 ? this.n - 1 : p - 1]; }
  /** The marks in the order of the visit, from `start` */
  visit(start = this.order[0]) { return Array.from({ length: this.n }, (_, i) => this.order[(this.place[start] + i) % this.n]); }
  d(a: number, b: number) { const [dx, dy] = [this.x[a] - this.x[b], this.y[a] - this.y[b]]; return Math.sqrt(dx * dx + dy * dy); }
  at(a: number): [number, number] { return [this.x[a], this.y[a]]; }
  /** The length worked out afresh */
  measure() {
    let sum = 0;
    for (let i = 0; i < this.n; i++) sum += this.d(this.order[i], this.order[(i + 1) % this.n]);
    return sum;
  }

  private flip(i: number, j: number) {
    const { order, place, n } = this;
    let count = j - i;
    if (count < 0) count += n;
    count++;
    // Turning round one part of a closed route or the other gives the same route, so turn the shorter
    if (count * 2 > n) { [i, j] = [j + 1 === n ? 0 : j + 1, i === 0 ? n - 1 : i - 1]; count = n - count; }
    for (let k = count >> 1; k > 0; k--) {
      const [a, b] = [order[i], order[j]];
      order[i] = b; place[b] = i;
      order[j] = a; place[a] = j;
      if (++i === n) i = 0;
      if (--j < 0) j = n - 1;
    }
  }

  /** Take out the stretches ab and cd and put in ac and bd. The four have to lie on the route as a, b, …, c, d, in one direction or the other. */
  swap(a: number, b: number, c: number, d: number) {
    if (b === c || a === d) return; // the same route again
    this.length += this.d(a, c) + this.d(b, d) - this.d(a, b) - this.d(c, d);
    if (this.next(a) === b) this.flip(this.place[b], this.place[c]);
    else this.flip(this.place[c], this.place[b]);
    this.onSwap?.(a, b, c, d);
  }

  // ---- crossings

  /** The marks a where the stretch from a to the next mark crosses or touches the stretch pq */
  crossing(p: number, q: number): number[] {
    const [P, Q] = [this.at(p), this.at(q)];
    const [left, right, low, high] = [Math.min(P[0], Q[0]), Math.max(P[0], Q[0]), Math.min(P[1], Q[1]), Math.max(P[1], Q[1])];
    const found: number[] = [];
    let a = this.order[this.n - 1];
    for (let i = 0; i < this.n; i++) {
      const b = this.order[i];
      if (a !== p && a !== q && b !== p && b !== q
        && Math.max(this.x[a], this.x[b]) >= left && Math.min(this.x[a], this.x[b]) <= right
        && Math.max(this.y[a], this.y[b]) >= low && Math.min(this.y[a], this.y[b]) <= high
        && meet(P, Q, this.at(a), this.at(b))) found.push(a);
      a = b;
    }
    return found;
  }

  /** Every place where the route crosses or touches itself, as the four ends of the two stretches */
  tangles(): Tangle[] {
    const { x, y, n } = this;
    const from = this.visit();
    const left = from.map((a) => Math.min(x[a], x[this.next(a)]));
    const byLeft = from.map((_, i) => i).sort((i, j) => left[i] - left[j]);
    const found: Tangle[] = [];
    for (let i = 0; i < n; i++) {
      const a = from[byLeft[i]];
      const b = this.next(a);
      const right = Math.max(x[a], x[b]);
      const [low, high] = [Math.min(y[a], y[b]), Math.max(y[a], y[b])];
      for (let j = i + 1; j < n && left[byLeft[j]] <= right; j++) {
        const c = from[byLeft[j]];
        const d = this.next(c);
        if (a === c || a === d || b === c || b === d || Math.max(y[c], y[d]) < low || Math.min(y[c], y[d]) > high) continue;
        if (meet(this.at(a), this.at(b), this.at(c), this.at(d))) found.push([a, b, c, d]);
      }
    }
    return found;
  }

  /** Line up crossings to be undone by `untie`, which takes the last one first */
  lineUp(tangles: Tangle[]) { this.knots = tangles; }

  /** Undo one crossing. False when none is left in the line. */
  untie(): boolean {
    for (let knot = this.knots.pop(); knot; knot = this.knots.pop()) {
      const [a, b] = [knot[0], knot[1]];
      let [c, d] = [knot[2], knot[3]];
      const [on, back] = [this.next(a) === b, this.prev(a) === b];
      if ((!on && !back) || (this.next(c) !== d && this.prev(c) !== d) || !meet(this.at(a), this.at(b), this.at(c), this.at(d))) continue;
      if ((this.next(c) === d) !== on) [c, d] = [d, c];
      // Always shorter when the two really cross. Stretches that only touch, along one line, may gain nothing.
      if (this.d(a, c) + this.d(b, d) > this.d(a, b) + this.d(c, d) - LEAST) continue;
      this.swap(a, b, c, d);
      this.wake([a, b, c, d]);
      for (const [p, q] of [[a, c], [b, d]]) for (const r of this.crossing(p, q)) this.knots.push([p, q, r, this.next(r)]);
      return true;
    }
    return false;
  }

  /** One step towards a tidy route: first the crossings, then whatever else makes it shorter. False when it is done. */
  tidy(): boolean {
    if (this.untie() || this.improve()) return true;
    this.lineUp(this.tangles());
    return this.untie();
  }

  // ---- marks that come and move

  /** Put a new mark into the route where it costs least. Returns it, with the two marks it now stands between. */
  insert(x: number, y: number): { mark: number; from: number; to: number } {
    const m = this.n;
    this.x[m] = Math.round(x);
    this.y[m] = Math.round(y);
    let least = Infinity;
    let after = 0;
    for (let i = 0; i < m; i++) {
      const [a, b] = [this.order[i], this.order[i + 1 === m ? 0 : i + 1]];
      const more = this.d(a, m) + this.d(m, b) - this.d(a, b);
      if (more < least) { least = more; after = i; }
    }
    const from = this.order[after];
    const to = this.next(from);
    this.order.copyWithin(after + 2, after + 1, m);
    this.order[after + 1] = m;
    this.n = m + 1;
    for (let i = after + 1; i <= m; i++) this.place[this.order[i]] = i;
    this.length += least;
    this.lookAround([m]);
    // The marks near the new one may want it in their lists too
    this.lookAround(Array.from(this.near.subarray(m * NEAR, m * NEAR + NEAR)).filter((a) => a >= 0));
    this.wake([m, from, to]);
    return { mark: m, from, to };
  }

  /** Marks have been pushed elsewhere: the order of the visit stays, and the length changes */
  moved(marks: number[]) {
    this.length = this.measure();
    this.lookAround(marks);
    this.wake(marks);
  }

  // ---- making it shorter

  /** Lists of near marks, for all marks or for some */
  lookAround(marks?: Iterable<number>) {
    const { x, y, n, near } = this;
    const step = 3 * Math.max(1, Math.sqrt(((Math.max(...x.subarray(0, n)) - Math.min(...x.subarray(0, n)) + 1) * (Math.max(...y.subarray(0, n)) - Math.min(...y.subarray(0, n)) + 1)) / n) / 3);
    const cells = new Map<number, number[]>();
    const cell = (cx: number, cy: number) => cx * 65536 + cy;
    for (let i = 0; i < n; i++) {
      const key = cell(Math.floor(x[i] / step), Math.floor(y[i] / step));
      const list = cells.get(key);
      if (list) list.push(i); else cells.set(key, [i]);
    }
    const want = Math.min(NEAR, n - 1);
    for (const a of marks ?? Array.from({ length: n }, (_, i) => i)) {
      const [cx, cy] = [Math.floor(x[a] / step), Math.floor(y[a] / step)];
      const found: [number, number][] = [];
      // Rings of cells, until nothing outside them can be nearer than what has been found
      for (let r = 0; r < 4096; r++) {
        for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : 2 * r) {
          for (const b of cells.get(cell(cx + i, cy + j)) ?? []) if (b !== a) found.push([this.d(a, b), b]);
        }
        if (found.length >= want) {
          found.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
          if (found[want - 1][0] <= r * step) break;
        }
      }
      for (let k = 0; k < NEAR; k++) near[a * NEAR + k] = k < want ? found[k][1] : -1;
    }
  }

  wake(marks: Iterable<number>) {
    for (const a of marks) if (!this.queued[a]) { this.queued[a] = 1; this.queue.push(a); }
  }
  wakeAll(random: () => number) {
    const all = Array.from({ length: this.n }, (_, i) => i);
    for (let i = this.n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    this.wake(all);
  }

  /** Make one move that shortens the route, near a mark in the queue. False when no such move is left. */
  improve(): boolean {
    while (this.queue.length) {
      const a = this.queue[this.queue.length - 1];
      if (this.shorten(a)) return true;
      this.queue.pop();
      this.queued[a] = 0;
    }
    return false;
  }

  private shorten(a: number): boolean {
    const { near, n } = this;
    if (n < 5) return false;
    // Two stretches for two others
    for (let way = 0; way < 2; way++) {
      const b = way ? this.prev(a) : this.next(a);
      const old = this.d(a, b);
      for (let k = 0; k < NEAR; k++) {
        const c = near[a * NEAR + k];
        if (c < 0) break;
        const win = old - this.d(a, c);
        if (win <= LEAST) break;
        const d = way ? this.prev(c) : this.next(c);
        if (c === b || d === a) continue;
        if (win + this.d(c, d) - this.d(b, d) > LEAST) {
          this.swap(a, b, c, d);
          this.wake([a, b, c, d]);
          return true;
        }
      }
    }
    // One, two or three marks in a row go somewhere else on the route
    for (let way = 0; way < 2; way++) {
      let end = a;
      for (let count = 1; count <= 3 && count < n - 3; count++) {
        const [p, q] = way ? [this.next(a), this.prev(end)] : [this.prev(a), this.next(end)];
        const freed = this.d(p, a) + this.d(end, q) - this.d(p, q);
        for (let k = 0; k < NEAR; k++) {
          const c = near[a * NEAR + k];
          if (c < 0) break;
          const win = freed - this.d(a, c);
          if (win <= LEAST) break;
          let inside = false;
          for (let m = a, i = 0; i < count; i++, m = way ? this.prev(m) : this.next(m)) inside ||= m === c;
          if (inside) continue;
          for (const e of [this.next(c), this.prev(c)]) {
            if (e === a || e === end || (c === p && e === q) || (c === q && e === p)) continue;
            if (win + this.d(c, e) - this.d(end, e) <= LEAST) continue;
            this.carry(p, a, end, q, c, e);
            this.wake([p, q, a, end, c, e]);
            return true;
          }
        }
        end = q;
      }
    }
    return false;
  }

  /** The marks from s to t, now between p and q, go in between c and e, with s next to c. Two or three swaps do it. */
  private carry(p: number, s: number, t: number, q: number, c: number, e: number) {
    const onwards = (this.next(p) === s) === (this.next(c) === e);
    if (onwards) {
      // p s…t q … c e: turn round as far as c, then put the rest back
      this.swap(p, s, c, e);
      this.swap(p, c, q, t);
      this.swap(c, t, s, e);
    } else {
      // p s…t q … e c
      this.swap(p, s, e, c);
      this.swap(p, e, q, t);
    }
  }

  /** Try a small shake somewhere, tidy up around it, and keep the result only if it is shorter. */
  shake(random: () => number): boolean {
    const { n } = this;
    if (n < 12) return false;
    const before = this.length;
    const log: number[] = [];
    const outer = this.onSwap;
    this.onSwap = (a, b, c, d) => { log.push(a, b, c, d); };
    // Two neighbouring runs of marks change places
    const most = Math.min(50, (n - 4) >> 1);
    const [i, l, m] = [Math.floor(random() * n), 1 + Math.floor(random() * most), 1 + Math.floor(random() * most)];
    const at = (k: number) => this.order[(i + k) % n];
    const [p, a, b, c, d, q] = [at(0), at(1), at(l), at(l + 1), at(l + m), at(l + m + 1)];
    this.swap(p, a, d, q);
    this.swap(p, d, c, b);
    this.swap(d, b, a, q);
    this.wake([p, a, b, c, d, q]);
    while (this.improve());
    this.onSwap = outer;
    if (this.length < before - LEAST) {
      if (outer) for (let k = 0; k < log.length; k += 4) outer(log[k], log[k + 1], log[k + 2], log[k + 3]);
      return true;
    }
    // A swap undone: ac and bd go, ab and cd come back
    this.onSwap = null;
    for (let k = log.length - 4; k >= 0; k -= 4) this.swap(log[k], log[k + 2], log[k + 1], log[k + 3]);
    this.onSwap = outer;
    this.length = before;
    return false;
  }
}
