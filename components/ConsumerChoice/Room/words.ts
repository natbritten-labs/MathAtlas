import { TASTES, type Taste } from '@/lib/consumer-choice/terraces';
import { GOODS } from '../shared/chart';

/** When each part of the opening begins, in seconds */
export const TIMES = { rise: 5.4, hill: 7, terrace: 13.5, purse: 19.5, walk: 26, best: 32.5, price: 38.5, over: 46 };

export const INVITE = 'Drag an end of the path to change a price, or its middle to change the money. Tap the ground to see any basket.';

export const OPENING: [number, string][] = [
  [0.5, 'This is about how people choose what to buy. Someone has $60 a month for coffee and books. What should they get?'],
  [TIMES.hill, 'Each place on this hill is one basket: more coffee to the right, more books to the left. Higher ground is a basket they like better.'],
  [TIMES.terrace, 'Along the edge of a terrace, every basket pleases them equally. Economists call that edge an indifference curve.'],
  [TIMES.purse, 'Coffee is $3 a cup and a book is $6. The straight path runs over every basket that costs $60. Economists call it the budget line.'],
  [TIMES.walk, 'The ground rises under the path, and at one place the edge of a terrace just touches it. The shaded ground beyond costs too much.'],
  [TIMES.best, 'That basket is the best they can do: 10 cups and 5 books. Everything they like better costs more than $60.'],
  [TIMES.price, 'When the price of coffee changes, the path swings and the best basket moves. Cups bought at each price make a demand curve.'],
  [TIMES.over, INVITE],
];

const count = (n: number, one: string, many: string) => `${Number.isInteger(n) ? n : n.toFixed(1)} ${n === 1 ? one : many}`;
export const dollars = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`);

const OTHER: Record<Taste, { one: string; many: string; each: string; button: string; about: string }> = {
  books: {
    one: 'book', many: 'books', each: 'a book', button: 'Books',
    about: 'With coffee and books, a little less of one can be made up for by more of the other. So the terraces curve.',
  },
  tea: {
    one: 'tea', many: 'teas', each: 'a tea', button: 'Tea',
    about: 'Here either drink will do and only the total counts, so the terraces are straight. This buyer takes whichever costs less.',
  },
  milk: {
    one: 'portion', many: 'portions', each: 'a milk', button: 'Milk',
    about: 'Here each cup needs one portion of milk. Extra coffee or extra milk alone adds nothing, so every terrace has a corner.',
  },
};
export const buttonOf = (taste: Taste) => OTHER[taste].button;
export const aboutTaste = (taste: Taste) => OTHER[taste].about;
export const axisOf = (taste: Taste) => GOODS[TASTES[taste].pref.kind].y.name.toLowerCase();

const round = (n: number) => Math.round(n * 10) / 10;
/** "10 cups and 5 books" */
export function basket(taste: Taste, cups: number, other: number): string {
  const { one, many } = OTHER[taste];
  return `${taste === 'tea' ? count(round(cups), 'coffee', 'coffees') : count(round(cups), 'cup', 'cups')} and ${count(round(other), one, many)}`;
}
export const prices = (taste: Taste, px: number, py: number, income: number) => `Coffee ${dollars(px)}, ${OTHER[taste].each} ${dollars(py)}, ${dollars(income)} to spend`;

/** While the hill takes its new shape there is no basket to name */
export const CHANGING = 'The hill is changing shape.';
export const RANK = 'Only the order of the terraces matters. Stretch the hill taller and every choice stays the same.';
export const ANY = 'any basket on the path';

export const BEST = 'This is the best basket they can pay for. Only here does the path touch the golden terrace.';

/** What a basket that has been tapped costs, and how it compares with the best one */
export function costs(cost: number, income: number): string {
  const gap = cost - income;
  if (Math.abs(gap) < 0.005) return `It costs exactly ${dollars(cost)}.`;
  return gap < 0 ? `It costs ${dollars(cost)} and leaves ${dollars(-gap)}.` : `It costs ${dollars(cost)}, which is ${dollars(gap)} too much.`;
}
export function compare(level: number, best: number, golden: boolean): string {
  if (Math.abs(level - best) < 1e-3) return 'They like it exactly as much as the best basket they can pay for.';
  if (level < best) return 'It lies on a lower terrace than the best basket they can pay for.';
  if (golden) return 'It lies on the golden terrace but further in from its edge, so they would like it a little better. They cannot pay for it.';
  return 'It lies on a higher terrace, so they would like it better. They cannot pay for it.';
}
