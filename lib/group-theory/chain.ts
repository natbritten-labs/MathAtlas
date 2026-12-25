/**
 * The Schreier–Sims method: the order of a permutation group, and a test for membership, without
 * listing the group. It keeps a stabiliser chain. At level k are the permutations of the group that
 * leave every base point before the k-th alone, and for each place the k-th base point can reach, one
 * permutation that takes it there. The order is the product of the numbers of reachable places.
 *
 * This is Donald Knuth's arrangement of the method ("Efficient representation of perm groups",
 * Combinatorica 11, 1991), after Charles Sims (1970), with permutations composed left to right.
 */
import { compose, identity, inverse, isIdentity, type Perm } from './perm';

interface Level {
  point: number;
  /** For each reachable place, a permutation of this level that takes the base point there. */
  reach: Map<number, number[]>;
  /** The inverses of those, for sifting. */
  back: Map<number, number[]>;
  gens: number[][];
}

export class StabiliserChain {
  readonly levels: Level[] = [];
  constructor(readonly degree: number, gens: readonly Perm[] = [], base: readonly number[] = []) {
    const rest = identity(degree).filter((i) => !base.includes(i));
    for (const point of [...base, ...rest]) {
      const e = identity(degree);
      this.levels.push({ point, reach: new Map([[point, e]]), back: new Map([[point, e]]), gens: [] });
    }
    for (const g of gens) this.add(g);
  }

  /** What is left of p after dividing out one coset representative per level, and the level where it got stuck. */
  sift(p: Perm, from = 0): { rest: number[]; level: number } {
    let rest = [...p];
    for (let k = from; k < this.levels.length; k++) {
      const { point, back } = this.levels[k];
      const at = rest[point];
      if (at === point) continue;
      const undo = back.get(at);
      if (!undo) return { rest, level: k };
      rest = compose(rest, undo);
    }
    return { rest, level: this.levels.length };
  }

  has(p: Perm): boolean {
    if (p.length !== this.degree) return false;
    return isIdentity(this.sift(p).rest);
  }

  /** Enlarge the group so that it contains p. Returns whether anything changed. */
  add(p: Perm): boolean {
    if (this.has(p)) return false;
    this.extend(0, [...p]);
    return true;
  }

  private hasFrom(k: number, p: Perm) {
    return isIdentity(this.sift(p, k).rest);
  }

  /** Add a generator to the group at level k. */
  private extend(k: number, p: number[]) {
    const level = this.levels[k];
    // A generator that leaves this base point alone belongs further down as well.
    level.gens.push(p);
    for (const g of [...level.reach.values()]) this.place(k, compose(g, p));
  }

  /** p is in the group at level k: record where it takes the base point, or pass what is left down. */
  private place(k: number, first: number[]) {
    const level = this.levels[k];
    const queue = [first];
    while (queue.length) {
      const p = queue.pop()!;
      const at = p[level.point];
      const undo = level.back.get(at);
      if (!undo) {
        level.reach.set(at, p);
        level.back.set(at, inverse(p));
        for (const g of level.gens) queue.push(compose(p, g));
        continue;
      }
      const rest = compose(p, undo);
      if (k + 1 < this.levels.length && !this.hasFrom(k + 1, rest)) this.extend(k + 1, rest);
    }
  }

  /** The numbers whose product is the order: how many places each base point can reach. */
  get orbits(): { point: number; size: number }[] {
    return this.levels.map((l) => ({ point: l.point, size: l.reach.size })).filter((l) => l.size > 1);
  }

  get order(): bigint {
    return this.levels.reduce((n, l) => n * BigInt(l.reach.size), BigInt(1));
  }

  /** An element chosen with equal chances: one representative per level, multiplied together. */
  random(random: () => number): number[] {
    let p = identity(this.degree);
    for (let k = this.levels.length - 1; k >= 0; k--) {
      const reach = [...this.levels[k].reach.values()];
      p = compose(p, reach[Math.min(reach.length - 1, Math.floor(random() * reach.length))]);
    }
    return p;
  }
}

/** The places a point can be sent to, by breadth-first search. */
export function orbit(point: number, gens: readonly Perm[]): number[] {
  const seen = new Set([point]);
  for (const at of seen) for (const g of gens) seen.add(g[at]);
  return [...seen];
}
