/**
 * A clause-learning SAT solver that can be run flat out or watched one step at a time, after GRASP (Marques-Silva and
 * Sakallah, 1996) and Chaff (Moskewicz and others, 2001): two watched literals, learning at the first unique implication
 * point, activity-based branching with saved phases, and Luby restarts.
 *
 * Literal 2v says variable v is true and 2v + 1 says it is false.
 */
export type Lit = number;
export type Clause = readonly Lit[];
export const lit = (variable: number, positive = true): Lit => 2 * variable + (positive ? 0 : 1);
export const negate = (l: Lit): Lit => l ^ 1;

export type SatStatus = 'running' | 'sat' | 'unsat' | 'gave-up';
export type SolverEvent =
  | { kind: 'decide'; lit: Lit; level: number }
  /** One assignment was followed through, forcing these. */
  | { kind: 'propagate'; from: Lit; forced: readonly { lit: Lit; clause: number }[] }
  | { kind: 'conflict'; clause: number }
  | { kind: 'learn'; clause: number; lits: Clause; from: number; to: number; uip: Lit; skipped: number }
  | { kind: 'restart' }
  | { kind: 'sat' }
  | { kind: 'unsat' };

export interface SatOptions {
  /** Give up after this many conflicts. */
  maxConflicts?: number;
  /** Keep every learned clause so that the refutation can be checked separately. */
  log?: boolean;
  restarts?: boolean;
}

const luby = (i: number): number => {
  let k = 1;
  while ((1 << k) - 1 < i + 1) k++;
  return (1 << k) - 1 === i + 1 ? 1 << (k - 1) : luby(i - (1 << (k - 1)) + 1);
};

export class Solver {
  status: SatStatus = 'running';
  readonly clauses: Int32Array[] = [];
  /** Clauses from this index on were learned. */
  readonly given: number;
  /** 1 true, −1 false, 0 open, by literal. */
  readonly value: Int8Array;
  readonly reason: Int32Array;
  readonly level: Int32Array;
  readonly trail: Lit[] = [];
  readonly limits: number[] = [];
  readonly proof: Clause[] = [];
  decisions = 0;
  conflicts = 0;
  propagations = 0;
  restarts = 0;
  private readonly watches: number[][];
  private readonly lbd: number[] = [];
  private readonly activity: Float64Array;
  private readonly phase: Uint8Array;
  private readonly seen: Uint8Array;
  private readonly heap: number[] = [];
  private readonly place: Int32Array;
  private readonly deleted = new Set<number>();
  private head = 0;
  private bump = 1;
  private clash = -1;
  private restartAt = 100;
  private keepLimit = 3000;

  constructor(readonly variables: number, clauses: readonly Clause[], private readonly options: SatOptions = {}) {
    this.value = new Int8Array(2 * variables);
    this.reason = new Int32Array(variables).fill(-1);
    this.level = new Int32Array(variables);
    this.activity = new Float64Array(variables);
    this.phase = new Uint8Array(variables);
    this.seen = new Uint8Array(variables);
    this.place = new Int32Array(variables).fill(-1);
    this.watches = Array.from({ length: 2 * variables }, () => []);
    let refuted = false;
    for (const raw of clauses) {
      const c = [...new Set(raw)];
      if (c.some((l) => c.includes(l ^ 1))) continue;
      const id = this.clauses.push(Int32Array.from(c)) - 1;
      this.lbd.push(0);
      for (const l of c) this.activity[l >> 1] += 1e-3;
      if (c.length === 0) refuted = true;
      else if (c.length === 1) {
        if (this.value[c[0]] === -1) refuted = true;
        else if (this.value[c[0]] === 0) this.assign(c[0], id);
      } else this.watch(id);
    }
    this.given = this.clauses.length;
    for (let i = 0; i < variables; i++) this.insert(i);
    if (refuted) this.refute();
  }

  /** What the next step will do. */
  get next(): 'clash' | 'follow' | 'choice' | 'over' {
    return this.status !== 'running' ? 'over' : this.clash >= 0 ? 'clash' : this.head < this.trail.length ? 'follow' : 'choice';
  }

  /** One visible move: follow one assignment through, handle a clash, or make a choice. */
  step(choice?: Lit): SolverEvent {
    if (this.status !== 'running') return { kind: this.status === 'sat' ? 'sat' : 'unsat' };
    if (this.clash >= 0) {
      this.conflicts++;
      if (!this.limits.length) {
        this.refute();
        return { kind: 'unsat' };
      }
      const e = this.learn(this.clash);
      this.clash = -1;
      return e;
    }
    if (this.head < this.trail.length) {
      const from = this.trail[this.head];
      const before = this.trail.length;
      this.clash = this.follow();
      if (this.clash >= 0) return { kind: 'conflict', clause: this.clash };
      return { kind: 'propagate', from, forced: this.trail.slice(before).map((l) => ({ lit: l, clause: this.reason[l >> 1] })) };
    }
    if (choice === undefined && this.options.restarts !== false && this.conflicts >= this.restartAt) {
      this.restart();
      return { kind: 'restart' };
    }
    const l = choice !== undefined && this.value[choice] === 0 ? choice : this.pick();
    if (l < 0) {
      this.status = 'sat';
      return { kind: 'sat' };
    }
    this.decisions++;
    this.limits.push(this.trail.length);
    this.assign(l, -1);
    return { kind: 'decide', lit: l, level: this.limits.length };
  }

  /** Work until an answer, the budget, or this many more conflicts. */
  run(slice = Infinity): SatStatus {
    const stop = this.conflicts + slice;
    while (this.status === 'running') {
      while (this.clash < 0 && this.head < this.trail.length) this.clash = this.follow();
      if (this.clash >= 0) {
        this.step();
        if (this.status !== 'running') break;
        if (this.conflicts >= (this.options.maxConflicts ?? Infinity)) this.status = 'gave-up';
        else if (this.conflicts >= stop) break;
      } else this.step();
    }
    return this.status;
  }

  /** The satisfying assignment, checked against every given clause. */
  model(): boolean[] {
    if (this.status !== 'sat') throw new Error('there is no model to read');
    const m = Array.from({ length: this.variables }, (_, i) => this.value[2 * i] === 1);
    if (!satisfies(m, this.clauses.slice(0, this.given))) throw new Error('the solver returned an assignment that breaks a clause');
    return m;
  }

  /** The reader takes back every choice from this level on. */
  undo(level: number): void {
    if (this.status === 'unsat') return;
    this.clash = -1;
    this.status = 'running';
    this.cancel(Math.max(0, level));
  }

  private refute() {
    this.status = 'unsat';
    if (this.options.log) this.proof.push([]);
  }

  private restart() {
    this.restarts++;
    this.restartAt = this.conflicts + 100 * luby(this.restarts);
    this.cancel(0);
    if (this.clauses.length - this.given - this.deleted.size > this.keepLimit) this.reduce();
  }

  private watch(id: number) {
    this.watches[this.clauses[id][0]].push(id);
    this.watches[this.clauses[id][1]].push(id);
  }

  private assign(l: Lit, reason: number) {
    this.value[l] = 1;
    this.value[l ^ 1] = -1;
    const x = l >> 1;
    this.reason[x] = reason;
    this.level[x] = this.limits.length;
    this.phase[x] = l & 1 ? 0 : 1;
    this.trail.push(l);
  }

  /** Follow the next assignment on the trail. Returns a clause that has become false, or −1. */
  private follow(): number {
    const { value, clauses, watches } = this;
    const falsified = this.trail[this.head++] ^ 1;
    this.propagations++;
    const list = watches[falsified];
    let kept = 0;
    for (let i = 0; i < list.length; i++) {
      const id = list[i];
      if (this.deleted.size && this.deleted.has(id)) continue;
      const c = clauses[id];
      if (c[0] === falsified) {
        c[0] = c[1];
        c[1] = falsified;
      }
      if (value[c[0]] === 1) {
        list[kept++] = id;
        continue;
      }
      let moved = false;
      for (let j = 2; j < c.length; j++)
        if (value[c[j]] !== -1) {
          c[1] = c[j];
          c[j] = falsified;
          watches[c[1]].push(id);
          moved = true;
          break;
        }
      if (moved) continue;
      list[kept++] = id;
      if (value[c[0]] === -1) {
        for (i++; i < list.length; i++) list[kept++] = list[i];
        list.length = kept;
        return id;
      }
      this.assign(c[0], id);
    }
    list.length = kept;
    return -1;
  }

  private learn(clash: number): SolverEvent {
    const { seen, level, trail, reason } = this;
    const here = this.limits.length;
    const out: Lit[] = [0];
    const touched: number[] = [];
    let open = 0;
    let at = trail.length - 1;
    let id = clash;
    let uip = -1;
    for (;;) {
      for (const l of this.clauses[id]) {
        const x = l >> 1;
        if (l === uip || seen[x] || level[x] === 0) continue;
        seen[x] = 1;
        touched.push(x);
        this.raise(x);
        if (level[x] === here) open++;
        else out.push(l);
      }
      while (!seen[trail[at] >> 1]) at--;
      uip = trail[at--];
      open--;
      if (open <= 0) break;
      id = reason[uip >> 1];
    }
    out[0] = uip ^ 1;
    // A literal whose reason lies inside the clause adds nothing.
    const short = out.filter((l, i) => {
      const r = reason[l >> 1];
      return i === 0 || r < 0 || !this.clauses[r].every((m) => m >> 1 === l >> 1 || seen[m >> 1] || level[m >> 1] === 0);
    });
    for (const x of touched) seen[x] = 0;
    let back = 0;
    for (let i = 1; i < short.length; i++)
      if (level[short[i] >> 1] > back) {
        back = level[short[i] >> 1];
        [short[1], short[i]] = [short[i], short[1]];
      }
    const levels = new Set(short.map((l) => level[l >> 1])).size;
    if (this.options.log) this.proof.push([...short]);
    this.cancel(back);
    const added = this.clauses.push(Int32Array.from(short)) - 1;
    this.lbd[added] = levels;
    if (short.length > 1) this.watch(added);
    this.assign(short[0], added);
    this.bump /= 0.95;
    if (this.bump > 1e100) {
      for (let x = 0; x < this.variables; x++) this.activity[x] *= 1e-100;
      this.bump *= 1e-100;
    }
    return { kind: 'learn', clause: added, lits: short, from: here, to: back, uip, skipped: here - back - 1 };
  }

  private cancel(to: number) {
    if (this.limits.length <= to) return;
    const start = this.limits[to];
    for (let i = this.trail.length - 1; i >= start; i--) {
      const l = this.trail[i];
      this.value[l] = 0;
      this.value[l ^ 1] = 0;
      this.reason[l >> 1] = -1;
      if (this.place[l >> 1] < 0) this.insert(l >> 1);
    }
    this.trail.length = start;
    this.limits.length = to;
    this.head = Math.min(this.head, start);
  }

  /** Forget half of the learned clauses, those spanning the most levels first. Called with nothing decided. */
  private reduce() {
    const locked = new Set(this.trail.map((l) => this.reason[l >> 1]));
    const ids: number[] = [];
    for (let i = this.given; i < this.clauses.length; i++) if (!this.deleted.has(i) && this.lbd[i] > 2 && !locked.has(i)) ids.push(i);
    ids.sort((a, b) => this.lbd[b] - this.lbd[a] || this.clauses[b].length - this.clauses[a].length);
    for (const id of ids.slice(0, ids.length >> 1)) this.deleted.add(id);
    for (const w of this.watches) {
      let kept = 0;
      for (const id of w) if (!this.deleted.has(id)) w[kept++] = id;
      w.length = kept;
    }
    this.keepLimit += 500;
  }

  private raise(x: number) {
    this.activity[x] += this.bump;
    if (this.place[x] >= 0) this.up(this.place[x]);
  }

  private pick(): Lit {
    while (this.heap.length) {
      const x = this.heap[0];
      const last = this.heap.pop()!;
      this.place[x] = -1;
      if (this.heap.length) {
        this.heap[0] = last;
        this.place[last] = 0;
        this.down(0);
      }
      if (this.value[2 * x] === 0) return 2 * x + (this.phase[x] ? 0 : 1);
    }
    return -1;
  }

  private insert(x: number) {
    this.place[x] = this.heap.push(x) - 1;
    this.up(this.place[x]);
  }

  private up(i: number) {
    const { heap, place, activity } = this;
    const x = heap[i];
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (activity[heap[parent]] >= activity[x]) break;
      heap[i] = heap[parent];
      place[heap[i]] = i;
      i = parent;
    }
    heap[i] = x;
    place[x] = i;
  }

  private down(i: number) {
    const { heap, place, activity } = this;
    const x = heap[i];
    for (;;) {
      let child = 2 * i + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && activity[heap[child + 1]] > activity[heap[child]]) child++;
      if (activity[heap[child]] <= activity[x]) break;
      heap[i] = heap[child];
      place[heap[i]] = i;
      i = child;
    }
    heap[i] = x;
    place[x] = i;
  }
}

export const satisfies = (model: readonly boolean[], clauses: Iterable<ArrayLike<Lit>>): boolean => {
  for (const c of clauses) {
    let ok = false;
    for (let i = 0; i < c.length && !ok; i++) ok = model[c[i] >> 1] === !(c[i] & 1);
    if (!ok) return false;
  }
  return true;
};

export interface SatAnswer {
  status: 'sat' | 'unsat' | 'gave-up';
  model: boolean[] | null;
  conflicts: number;
  decisions: number;
  propagations: number;
}
export function solve(variables: number, clauses: readonly Clause[], options: SatOptions = {}): SatAnswer {
  const s = new Solver(variables, clauses, options);
  const status = s.run() as SatAnswer['status'];
  return { status, model: status === 'sat' ? s.model() : null, conflicts: s.conflicts, decisions: s.decisions, propagations: s.propagations };
}

/**
 * Check a refutation without trusting the solver. Each line must follow from the clauses before it by unit propagation
 * alone, and the last must be empty. Returns the index of the first bad line, or −1 when the proof is good.
 */
export function checkRefutation(variables: number, clauses: readonly Clause[], proof: readonly Clause[]): number {
  const known: Clause[] = [...clauses];
  for (let i = 0; i < proof.length; i++) {
    const val = new Int8Array(2 * variables);
    const set = (l: Lit) => {
      val[l] = 1;
      val[l ^ 1] = -1;
    };
    for (const l of proof[i]) set(l ^ 1);
    let clash = false;
    for (let changed = true; changed && !clash; ) {
      changed = false;
      for (const c of known) {
        let open = -1;
        let n = 0;
        let sat = false;
        for (const l of c) {
          if (val[l] === 1) {
            sat = true;
            break;
          }
          if (val[l] === 0 && open !== l) {
            open = l;
            n++;
          }
        }
        if (sat || n > 1) continue;
        if (n === 0) {
          clash = true;
          break;
        }
        set(open);
        changed = true;
      }
    }
    if (!clash) return i;
    if (proof[i].length === 0) return -1;
    known.push(proof[i]);
  }
  return proof.length;
}

/** A list of clauses under construction, with named or numbered variables. */
export class ClauseList {
  count = 0;
  readonly clauses: Lit[][] = [];
  private readonly names = new Map<string, number>();
  fresh(): Lit {
    return 2 * this.count++;
  }
  named(name: string): Lit {
    let x = this.names.get(name);
    if (x === undefined) this.names.set(name, (x = this.fresh()));
    return x;
  }
  has(name: string): boolean {
    return this.names.has(name);
  }
  add(...lits: Lit[]): void {
    this.clauses.push(lits);
  }
  /** At most one of these: pairs for short lists, a chain of helpers for long ones. */
  atMostOne(ls: readonly Lit[]): void {
    if (ls.length <= 6) {
      for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) this.add(ls[i] ^ 1, ls[j] ^ 1);
      return;
    }
    const link = this.fresh();
    this.atMostOne([...ls.slice(0, 5), link]);
    this.atMostOne([link ^ 1, ...ls.slice(5)]);
  }
  exactlyOne(ls: readonly Lit[]): void {
    this.add(...ls);
    this.atMostOne(ls);
  }
  solve(options: SatOptions = {}): SatAnswer {
    return solve(this.count, this.clauses, options);
  }
}
