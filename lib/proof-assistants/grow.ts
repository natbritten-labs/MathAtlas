/** Types grown from constructors: the members that can be built in a few rounds. */
export interface Member {
  /** Which constructor made it. */
  c: number;
  parts: Member[];
  height: number;
}
export interface Recipe {
  /** Constructors that need nothing, that need one smaller member, and that need two. */
  plain: number;
  one: number;
  two: number;
}
const NAMES = { plain: ['a', 'b'], one: ['f', 'g'], two: ['join'] };
/** Constructors in order, with the number of smaller members each needs. */
export const makers = (r: Recipe): { name: string; needs: number }[] => [
  ...NAMES.plain.slice(0, r.plain).map((name) => ({ name, needs: 0 })),
  ...NAMES.one.slice(0, r.one).map((name) => ({ name, needs: 1 })),
  ...NAMES.two.slice(0, r.two).map((name) => ({ name, needs: 2 })),
];
export const sourceOf = (r: Recipe): string => `inductive T : Type${makers(r).map((m) => `\n  | ${m.name} : ${'T → '.repeat(m.needs)}T`).join('')}`;
/** How many members can be built in at most `rounds` rounds, for each number of rounds from 0. */
export function counts(r: Recipe, rounds: number): number[] {
  const out = [0];
  for (let i = 0; i < rounds; i++) out.push(r.plain + r.one * out[i] + r.two * out[i] ** 2);
  return out;
}
/** The first few members, smallest first. */
export function members(r: Recipe, rounds: number, limit: number): Member[] {
  let all: Member[] = [];
  const ms = makers(r);
  for (let round = 1; round <= rounds; round++) {
    const fresh: Member[] = [];
    const add = (m: Member) => m.height === round && fresh.length + all.length < limit && fresh.push(m);
    ms.forEach((m, c) => {
      if (m.needs === 0) add({ c, parts: [], height: 1 });
      else if (m.needs === 1) all.forEach((x) => add({ c, parts: [x], height: x.height + 1 }));
      else all.forEach((x) => all.forEach((y) => add({ c, parts: [x, y], height: Math.max(x.height, y.height) + 1 })));
    });
    all = [...all, ...fresh];
  }
  return all;
}
export const written = (m: Member, names: readonly string[]): string => (m.parts.length ? `${names[m.c]}(${m.parts.map((p) => written(p, names)).join(', ')})` : names[m.c]);
