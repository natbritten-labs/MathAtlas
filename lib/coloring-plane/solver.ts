import { isProper } from './graph';

/**
 * A clause-learning SAT solver for graph coloring, after GRASP and Chaff: two watched literals, first-UIP
 * learning, activity-based branching with phase saving, and Luby restarts.
 *
 * It runs in slices, so that a page or a worker can stop it. Its three answers are never mixed up:
 * a coloring (which is checked against the graph before it is returned), a proof that there is none, or
 * neither, when the budget ran out.
 */
export interface ColoringProblem {
  n: number;
  edges: readonly (readonly [number, number])[];
  k: number;
  /** Vertices whose color is fixed in advance, as [vertex, color]. */
  fixed?: readonly (readonly [number, number])[];
  /** Sets of vertices that may not all share one color. */
  notAllEqual?: readonly (readonly number[])[];
}

export type SolverStatus = 'running' | 'colorable' | 'impossible' | 'gave-up';

export interface SolverReport {
  status: SolverStatus;
  colors: number[] | null;
  decisions: number;
  conflicts: number;
  propagations: number;
  learned: number;
  restarts: number;
}

/** Literals are 2v for "v is true" and 2v + 1 for "v is false". Variable vertex·k + color says the vertex has the color. */
const literal = (vertex: number, color: number, k: number, positive: boolean): number => 2 * (vertex * k + color) + (positive ? 0 : 1);

/**
 * The question as clauses: each vertex has some color, the ends of an edge do not share one. A vertex given two
 * colors by the clauses can drop either, so nothing need forbid that.
 */
export function clausesOf(p: ColoringProblem): number[][] {
  const { n, k } = p;
  const out: number[][] = [];
  for (let v = 0; v < n; v++) out.push(Array.from({ length: k }, (_, c) => literal(v, c, k, true)));
  for (const [a, b] of p.edges) for (let c = 0; c < k; c++) out.push([literal(a, c, k, false), literal(b, c, k, false)]);
  for (const set of p.notAllEqual ?? []) for (let c = 0; c < k; c++) out.push(set.map((v) => literal(v, c, k, false)));
  const given = new Map<number, number>();
  for (const [v, c] of p.fixed ?? []) {
    // A color that does not exist, or a second color for the same vertex, can never be met: the empty clause says so.
    out.push(c < 0 || c >= k || (given.get(v) ?? c) !== c ? [] : [literal(v, c, k, true)]);
    given.set(v, c);
  }
  return out;
}

/** Does this coloring meet every demand of the question? Checked without the clauses. */
export const answers = (p: ColoringProblem, colors: readonly number[]): boolean =>
  isProper(p, colors, p.k) &&
  (p.fixed ?? []).every(([v, c]) => colors[v] === c) &&
  (p.notAllEqual ?? []).every((set) => set.some((v) => colors[v] !== colors[set[0]]));

/**
 * Colors are interchangeable, so the corners of one triangle (or the ends of an edge) may be given colors 0, 1, 2
 * at no cost. Returns those extra fixed colors, choosing a clique around busy vertices.
 */
export function symmetryBreak(p: ColoringProblem): [number, number][] {
  if (p.fixed?.length || !p.n) return [];
  const adj = Array.from({ length: p.n }, () => new Set<number>());
  for (const [a, b] of p.edges) {
    adj[a].add(b);
    adj[b].add(a);
  }
  let best: number[] = [0];
  const weight = (c: number[]) => c.reduce((s, v) => s + adj[v].size, 0);
  const better = (c: number[]) => c.length > best.length || (c.length === best.length && weight(c) > weight(best));
  for (const [a, b] of p.edges) {
    if (better([a, b])) best = [a, b];
    for (const c of adj[a]) if (adj[b].has(c) && better([a, b, c])) best = [a, b, c];
  }
  return best.slice(0, p.k).map((v, c) => [v, c]);
}

const luby = (i: number): number => {
  let k = 1;
  while ((1 << k) - 1 < i + 1) k++;
  return (1 << k) - 1 === i + 1 ? 1 << (k - 1) : luby(i - (1 << (k - 1)) + 1);
};

export interface SolverOptions {
  /** Give up after this many conflicts. */
  maxConflicts?: number;
  /** Keep every learned clause, in order, as a proof that can be checked separately. */
  logProof?: boolean;
}

export class ColoringSolver {
  /** Learned clauses in the order found, ending with the empty clause if there is no coloring. */
  readonly proof: number[][] = [];
  private readonly vars: number;
  private readonly clauses: Int32Array[] = [];
  private readonly lbd: number[] = [];
  private readonly watches: number[][];
  /** 1 true, −1 false, 0 open, by literal. */
  private readonly value: Int8Array;
  private readonly reason: Int32Array;
  private readonly level: Int32Array;
  private readonly trail: number[] = [];
  private readonly limits: number[] = [];
  private head = 0;
  private readonly activity: Float64Array;
  private bump = 1;
  private readonly phase: Uint8Array;
  private readonly seen: Uint8Array;
  private readonly heap: number[] = [];
  private readonly place: Int32Array;
  private readonly first: number;
  private keepLimit = 4000;
  private restartAt: number;
  private status: SolverStatus = 'running';
  private colors: number[] | null = null;
  private decisions = 0;
  private conflicts = 0;
  private propagations = 0;
  private learned = 0;
  private restarts = 0;

  constructor(readonly problem: ColoringProblem, private readonly options: SolverOptions = {}) {
    this.vars = problem.n * problem.k;
    this.watches = Array.from({ length: 2 * this.vars }, () => []);
    this.value = new Int8Array(2 * this.vars);
    this.reason = new Int32Array(this.vars).fill(-1);
    this.level = new Int32Array(this.vars);
    this.activity = new Float64Array(this.vars);
    this.phase = new Uint8Array(this.vars);
    this.seen = new Uint8Array(this.vars);
    this.place = new Int32Array(this.vars).fill(-1);
    this.restartAt = 100;
    for (const c of clausesOf(problem)) if (!this.addClause(c)) this.refuted();
    this.first = this.clauses.length;
    for (const c of this.clauses) for (const l of c) this.activity[l >> 1] += 1e-3;
    for (let v = 0; v < this.vars; v++) this.insert(v);
    if (this.status === 'running' && this.propagate() >= 0) this.refuted();
  }

  report(): SolverReport {
    const { status, colors, decisions, conflicts, propagations, learned, restarts } = this;
    return { status, colors, decisions, conflicts, propagations, learned, restarts };
  }

  /** Work until an answer, the budget, or `slice` more conflicts. */
  run(slice = Infinity): SolverReport {
    const stop = this.conflicts + slice;
    while (this.status === 'running') {
      const clash = this.propagate();
      if (clash >= 0) {
        this.conflicts++;
        if (!this.limits.length) {
          this.refuted();
          break;
        }
        this.learn(clash);
        if (this.conflicts >= (this.options.maxConflicts ?? Infinity)) this.status = 'gave-up';
        else if (this.conflicts >= stop) break;
        continue;
      }
      if (this.conflicts >= this.restartAt) {
        this.restarts++;
        this.restartAt = this.conflicts + 100 * luby(this.restarts);
        this.cancel(0);
        if (this.clauses.length - this.first > this.keepLimit) this.reduce();
        continue;
      }
      const v = this.pick();
      if (v < 0) this.finish();
      else {
        this.decisions++;
        this.limits.push(this.trail.length);
        this.assign(2 * v + (this.phase[v] ? 0 : 1), -1);
      }
    }
    return this.report();
  }

  private refuted() {
    if (this.status === 'impossible') return;
    this.status = 'impossible';
    if (this.options.logProof) this.proof.push([]);
  }

  /** Read off a coloring and check it against the problem before believing it. */
  private finish() {
    const { n, k, fixed } = this.problem;
    const colors = Array.from({ length: n }, (_, v) => {
      for (const [w, c] of fixed ?? []) if (w === v) return c;
      for (let c = 0; c < k; c++) if (this.value[2 * (v * k + c)] === 1) return c;
      return -1;
    });
    if (!answers(this.problem, colors)) throw new Error('the solver produced a coloring that breaks the rule');
    this.colors = colors;
    this.status = 'colorable';
  }

  private addClause(lits: readonly number[]): boolean {
    if (lits.length === 0) return false;
    if (lits.length === 1) {
      if (this.value[lits[0]] === -1) return false;
      if (this.value[lits[0]] === 0) this.assign(lits[0], -1);
      return true;
    }
    this.attach(Int32Array.from(lits));
    return true;
  }

  private attach(c: Int32Array): number {
    const id = this.clauses.push(c) - 1;
    this.watches[c[0]].push(id);
    this.watches[c[1]].push(id);
    return id;
  }

  private assign(lit: number, reason: number) {
    this.value[lit] = 1;
    this.value[lit ^ 1] = -1;
    const v = lit >> 1;
    this.reason[v] = reason;
    this.level[v] = this.limits.length;
    this.phase[v] = lit & 1 ? 0 : 1;
    this.trail.push(lit);
  }

  /** Follow every forced value. Returns the index of a clause that has become false, or −1. */
  private propagate(): number {
    const { value, clauses, watches } = this;
    while (this.head < this.trail.length) {
      const falsified = this.trail[this.head++] ^ 1;
      this.propagations++;
      const list = watches[falsified];
      let kept = 0;
      for (let i = 0; i < list.length; i++) {
        const id = list[i];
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
          this.head = this.trail.length;
          return id;
        }
        this.assign(c[0], id);
      }
      list.length = kept;
    }
    return -1;
  }

  /** Learn from a clash: resolve back to the first unique implication point, jump back, and assert it. */
  private learn(clash: number) {
    const { seen, level, trail, reason } = this;
    const here = this.limits.length;
    const out: number[] = [0];
    const touched: number[] = [];
    let open = 0;
    let at = trail.length - 1;
    let id = clash;
    let uip = -1;
    for (;;) {
      for (const l of this.clauses[id]) {
        const v = l >> 1;
        if (l === uip || seen[v] || level[v] === 0) continue;
        seen[v] = 1;
        touched.push(v);
        this.raise(v);
        if (level[v] === here) open++;
        else out.push(l);
      }
      while (!seen[trail[at] >> 1]) at--;
      uip = trail[at--];
      open--;
      if (open === 0) break;
      id = reason[uip >> 1];
    }
    out[0] = uip ^ 1;
    // A literal whose reason lies inside the clause adds nothing.
    const short = out.filter((l, i) => {
      const r = reason[l >> 1];
      return i === 0 || r < 0 || !this.clauses[r].every((m) => m >> 1 === l >> 1 || seen[m >> 1] || level[m >> 1] === 0);
    });
    for (const v of touched) seen[v] = 0;

    let back = 0;
    for (let i = 1; i < short.length; i++)
      if (level[short[i] >> 1] > back) {
        back = level[short[i] >> 1];
        [short[1], short[i]] = [short[i], short[1]];
      }
    const levels = new Set(short.map((l) => level[l >> 1])).size;
    if (this.options.logProof) this.proof.push([...short]);
    this.learned++;
    this.cancel(back);
    if (short.length === 1) this.assign(short[0], -1);
    else {
      const added = this.attach(Int32Array.from(short));
      this.lbd[added] = levels;
      this.assign(short[0], added);
    }
    this.bump /= 0.95;
    if (this.bump > 1e100) {
      for (let v = 0; v < this.vars; v++) this.activity[v] *= 1e-100;
      this.bump *= 1e-100;
    }
  }

  private cancel(to: number) {
    if (this.limits.length <= to) return;
    const start = this.limits[to];
    for (let i = this.trail.length - 1; i >= start; i--) {
      const lit = this.trail[i];
      this.value[lit] = 0;
      this.value[lit ^ 1] = 0;
      this.reason[lit >> 1] = -1;
      if (this.place[lit >> 1] < 0) this.insert(lit >> 1);
    }
    this.trail.length = start;
    this.limits.length = to;
    this.head = start;
  }

  /** Forget the learned clauses that span the most levels. Only called with nothing decided. */
  private reduce() {
    const ids = Array.from({ length: this.clauses.length - this.first }, (_, i) => this.first + i);
    const locked = new Set(this.trail.map((l) => this.reason[l >> 1]));
    ids.sort((a, b) => this.lbd[a] - this.lbd[b] || this.clauses[a].length - this.clauses[b].length);
    const keep = ids.filter((id, i) => i < ids.length / 2 || this.lbd[id] <= 2 || locked.has(id)).sort((a, b) => a - b);
    const clauses = keep.map((id) => this.clauses[id]);
    const lbd = keep.map((id) => this.lbd[id]);
    // At level zero nothing is ever undone, so the reasons there are no longer needed.
    for (const l of this.trail) this.reason[l >> 1] = -1;
    this.clauses.length = this.first;
    this.lbd.length = this.first;
    for (const w of this.watches) w.length = 0;
    for (let id = 0; id < this.first; id++) {
      this.watches[this.clauses[id][0]].push(id);
      this.watches[this.clauses[id][1]].push(id);
    }
    clauses.forEach((c, i) => {
      this.lbd[this.attach(c)] = lbd[i];
    });
    // Watches were rebuilt without regard to what is already false, so look at everything again.
    this.head = 0;
    this.keepLimit += 500;
  }

  private raise(v: number) {
    this.activity[v] += this.bump;
    if (this.place[v] >= 0) this.up(this.place[v]);
  }

  private pick(): number {
    while (this.heap.length) {
      const v = this.heap[0];
      const last = this.heap.pop()!;
      this.place[v] = -1;
      if (this.heap.length) {
        this.heap[0] = last;
        this.place[last] = 0;
        this.down(0);
      }
      if (this.value[2 * v] === 0) return v;
    }
    return -1;
  }

  private insert(v: number) {
    this.place[v] = this.heap.push(v) - 1;
    this.up(this.place[v]);
  }

  private up(i: number) {
    const { heap, place, activity } = this;
    const v = heap[i];
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (activity[heap[parent]] >= activity[v]) break;
      heap[i] = heap[parent];
      place[heap[i]] = i;
      i = parent;
    }
    heap[i] = v;
    place[v] = i;
  }

  private down(i: number) {
    const { heap, place, activity } = this;
    const v = heap[i];
    for (;;) {
      let child = 2 * i + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && activity[heap[child + 1]] > activity[heap[child]]) child++;
      if (activity[heap[child]] <= activity[v]) break;
      heap[i] = heap[child];
      place[heap[i]] = i;
      i = child;
    }
    heap[i] = v;
    place[v] = i;
  }
}

/** Solve in one go, with the free symmetry broken. For small graphs and tests; pages use the worker. */
export function solveColoring(p: ColoringProblem, options: SolverOptions = {}): SolverReport {
  const fixed = p.fixed?.length || p.notAllEqual?.length ? p.fixed : symmetryBreak(p);
  return new ColoringSolver({ ...p, fixed }, options).run();
}
