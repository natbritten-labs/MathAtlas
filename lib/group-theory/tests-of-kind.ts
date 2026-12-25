/** Questions whose answers do not depend on how a group's elements are named. Different answers mean different groups; equal answers settle nothing. */
import { allSubgroups, centre, classes, derived, isAbelian, orders, times, type FiniteGroup } from './finite';

export interface Question {
  id: string;
  ask: string;
  answer: (G: FiniteGroup) => string;
}
const tally = (xs: readonly number[]) => {
  const m = new Map<number, number>();
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m].sort((a, b) => a[0] - b[0]);
};
export const QUESTIONS: readonly Question[] = [
  { id: 'abelian', ask: 'Does everything commute?', answer: (G) => (isAbelian(G) ? 'yes' : 'no') },
  { id: 'orders', ask: 'Elements of each order?', answer: (G) => tally(orders(G)).map(([o, k]) => `${k} of order ${o}`).join(', ') },
  { id: 'centre', ask: 'Size of the centre?', answer: (G) => String(centre(G).length) },
  { id: 'classes', ask: 'Sizes of the classes?', answer: (G) => tally(classes(G).map((c) => c.length)).map(([s, k]) => `${k} × ${s}`).join(', ') },
  { id: 'squares', ask: 'How many squares?', answer: (G) => String(new Set(Array.from({ length: G.n }, (_, a) => times(G, a, a))).size) },
  { id: 'commutators', ask: 'Size of the commutator subgroup?', answer: (G) => String(derived(G).length) },
  { id: 'subgroups', ask: 'How many subgroups?', answer: (G) => String(allSubgroups(G).length) },
];

/** Sort groups into piles that give the same answers to every question asked. */
export function piles(groups: readonly FiniteGroup[], asked: readonly string[]): { answers: string[]; members: number[] }[] {
  const out = new Map<string, { answers: string[]; members: number[] }>();
  const use = QUESTIONS.filter((q) => asked.includes(q.id));
  groups.forEach((G, i) => {
    const answers = use.map((q) => q.answer(G));
    const key = answers.join('|');
    const p = out.get(key);
    if (p) p.members.push(i);
    else out.set(key, { answers, members: [i] });
  });
  return [...out.values()];
}
