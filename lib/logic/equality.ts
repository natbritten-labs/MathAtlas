/** Congruence closure (Nelson and Oppen 1980; Downey, Sethi and Tarjan 1980): everything that follows from a list of equations. */
import { type Term, showTerm } from './formula';

export interface Merge {
  a: number;
  b: number;
  /** Index of the given equation, or −1 when the two are the same function of equal things. */
  given: number;
}
export class Closure {
  readonly terms: Term[] = [];
  readonly merges: Merge[] = [];
  private readonly id = new Map<string, number>();
  private readonly up: number[] = [];
  private readonly kids: number[][] = [];

  constructor(all: readonly Term[], equations: readonly (readonly [Term, Term])[]) {
    all.forEach((t) => this.add(t));
    equations.forEach(([a, b]) => [a, b].forEach((t) => this.add(t)));
    equations.forEach(([a, b], i) => this.merge(this.add(a), this.add(b), i));
    for (let changed = true; changed; ) {
      changed = false;
      const seen = new Map<string, number>();
      for (let i = 0; i < this.terms.length; i++) {
        const t = this.terms[i];
        if (t.t !== 'fn' || !t.args.length) continue;
        const k = `${t.name}(${this.kids[i].map((j) => this.root(j)).join()})`;
        const other = seen.get(k);
        if (other === undefined) seen.set(k, i);
        else if (this.merge(other, i, -1)) changed = true;
      }
    }
  }
  private add(t: Term): number {
    const k = showTerm(t);
    const known = this.id.get(k);
    if (known !== undefined) return known;
    const kids = t.t === 'fn' ? t.args.map((a) => this.add(a)) : [];
    const i = this.terms.push(t) - 1;
    this.id.set(k, i);
    this.up.push(i);
    this.kids.push(kids);
    return i;
  }
  root(i: number): number {
    while (this.up[i] !== i) i = this.up[i];
    return i;
  }
  private merge(a: number, b: number, given: number): boolean {
    const [r, s] = [this.root(a), this.root(b)];
    if (r === s) return false;
    this.up[Math.max(r, s)] = Math.min(r, s);
    this.merges.push({ a, b, given });
    return true;
  }
  index(t: Term): number | undefined {
    return this.id.get(showTerm(t));
  }
  children(i: number): readonly number[] {
    return this.kids[i];
  }
  same(a: Term, b: Term): boolean {
    const [i, j] = [this.index(a), this.index(b)];
    return i !== undefined && j !== undefined && this.root(i) === this.root(j);
  }
  /** The merges that connect two equal terms, in the order they were made, with those they depend on. */
  why(a: number, b: number): Set<number> {
    const need = new Set<number>();
    const path = (x: number, y: number, before: number) => {
      if (x === y) return;
      const from = new Map<number, [number, number]>([[x, [-1, -1]]]);
      const queue = [x];
      for (let q = 0; q < queue.length; q++)
        for (let m = 0; m < before; m++) {
          const e = this.merges[m];
          const to = e.a === queue[q] ? e.b : e.b === queue[q] ? e.a : -1;
          if (to >= 0 && !from.has(to)) {
            from.set(to, [queue[q], m]);
            queue.push(to);
          }
        }
      for (let z = y; z !== x; ) {
        const step = from.get(z);
        if (!step) throw new Error('these are not known to be equal');
        const [w, m] = step;
        if (!need.has(m)) {
          need.add(m);
          const e = this.merges[m];
          if (e.given < 0) this.kids[e.a].forEach((k, i) => path(k, this.kids[e.b][i], m));
        }
        z = w;
      }
    };
    path(a, b, this.merges.length);
    return need;
  }
}
