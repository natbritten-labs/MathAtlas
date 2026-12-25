/** Work that can take longer than a frame, written so that a worker or the page itself can do it. */
import { describe, groupsOfOrder } from './catalogue';
import { faults, fromPieces, toPieces, type Pieces } from './cube';
import { solve } from './cube-solver';
import {
  allSubgroups, centre, classes, derived, derivedSeries, exponent, isAbelian, isSimple, normalSubgroups, type FiniteGroup,
} from './finite';
import { readGroup } from './parse-group';
import { compose, identity, inverse, type Perm } from './perm';
import { solveBoard, type Board } from './shuffles';

const whole = (): Pieces => ({ cp: identity(8), co: new Array<number>(8).fill(0), ep: identity(12), eo: new Array<number>(12).fill(0) });
/** The smallest damage with the same faults: a corner twisted, an edge flipped, two edges exchanged. */
export function remainder(q: Pieces): Perm {
  const f = faults(q);
  const r = whole();
  r.co[0] = f.corners;
  r.eo[2] = f.edges;
  if (f.parity) [r.ep[0], r.ep[1]] = [1, 0];
  return fromPieces(r);
}
/** Turns that bring a cube as near to solved as turns can, leaving only the remainder. */
export const asFarAsItGoes = (p: Perm, budget: number) => solve(compose(inverse(remainder(toPieces(p)!)), p), budget);

/** Everything worth knowing about one group, worked out from its table. */
export function profileOf(G: FiniteGroup) {
  const cs = classes(G);
  const steps = derivedSeries(G).map((H) => H.length);
  return {
    abelian: isAbelian(G),
    centre: centre(G).length,
    classes: cs.length,
    derived: derived(G).length,
    exponent: exponent(G),
    simple: isSimple(G),
    solvable: steps.at(-1) === 1,
    steps,
    normal: normalSubgroups(G).length,
    subgroups: G.n <= 120 ? allSubgroups(G).length : null,
    name: G.n <= 200 ? describe(G) : null,
  };
}

export type Profile = ReturnType<typeof profileOf>;

/** Each kind of work, with what it is given. */
export const TASKS = {
  /** Solve a cube, or bring one that was put together wrongly as near as turns can. */
  cube: (p: Perm) => {
    const start = performance.now();
    const s = asFarAsItGoes(p, 600_000);
    return s && { ...s, seconds: (performance.now() - start) / 1000 };
  },
  tiles: (b: Board) => solveBoard(b),
  order: (n: number) => {
    const groups = groupsOfOrder(n);
    return { groups, names: groups.map(describe) };
  },
  profile: (text: string) => {
    const r = readGroup(text);
    return 'group' in r ? profileOf(r.group) : null;
  },
} as const;
export type TaskName = keyof typeof TASKS;
export type Given<K extends TaskName> = Parameters<(typeof TASKS)[K]>[0];
export type Result<K extends TaskName> = ReturnType<(typeof TASKS)[K]>;
export const perform = <K extends TaskName>(kind: K, given: Given<K>) => (TASKS[kind] as (g: Given<K>) => Result<K>)(given);
