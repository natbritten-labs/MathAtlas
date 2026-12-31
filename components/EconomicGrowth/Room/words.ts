import { compound, doublingTime } from '@/lib/economic-growth/compound';
import { reachIn, type Tree } from '@/lib/economic-growth/rings';

/** When each part of the opening begins, in seconds */
export const TIMES = { rings: 8, slow: 15.5, pour: 21.5, slab: 29.5, hall: 37, over: 46 };

/** From left to right in the hall, and how each name goes into a sentence */
export const COUNTRIES = [
  { code: 'JPN', name: 'Japan' }, { code: 'CHN', name: 'China' }, { code: 'GBR', name: 'Britain' },
  { code: 'IND', name: 'India' }, { code: 'KOR', name: 'South Korea' }, { code: 'USA', name: 'United States' },
] as const;
/** Where the opening is set */
export const BRITAIN = 2;

export const INVITE = 'Slide across the wood to read a year. Drag inwards to go back in time. Tap another tree to go to it.';

export const OPENING: [number, string][] = [
  [0.8, 'A country as a tree: the wider its wood, the higher the average income. Yearly figures for England begin here, in 1252.'],
  [TIMES.rings, 'A year with a new highest income adds a ring. When income falls, no wood grows, and a dark line of resin marks the wait.'],
  [TIMES.slow, 'Early incomes are careful estimates. By them, 500 years of growth up to 1752 only about doubled the reach of the wood.'],
  [TIMES.pour, 'After 1800 the wood pours out. At 2 per cent a year, about Britain’s pace from 1950 to 2000, income doubles in some 35 years.'],
  [TIMES.slab, 'The dark heart is all the wood grown by 1800: a twelfth of the way to the bark, and less than a hundredth of the area.'],
  [TIMES.hall, 'Six countries at one scale, in the same colours of time. The wood poured out in different years, and not equally far.'],
  [TIMES.over, INVITE],
];

/** The series follows England, then Great Britain, then the United Kingdom */
export const placeIn = (index: number, year: number) => {
  if (index !== BRITAIN) return COUNTRIES[index].name;
  return year < 1700 ? 'England' : year < 1870 ? 'Great Britain' : 'United Kingdom';
};

/** Three figures are as many as an estimate deserves */
export const dollars = (income: number) => `$${Number(income.toPrecision(income < 2000 ? 2 : 3)).toLocaleString('en-GB')}`;

/** When a tree first reached half as far as it does in a year, or null if its heart was already larger */
export function halfway(tree: Tree, year: number): number | null {
  const half = reachIn(tree, year) / 2;
  if (half <= tree.heart) return null;
  return tree.rings.find((r) => r.outer >= half)!.year;
}

const the = (index: number) => (index === 5 ? 'the United States' : COUNTRIES[index].name);

export function tellTree(index: number, tree: Tree): string {
  const name = the(index);
  return `${name[0].toUpperCase()}${name.slice(1)}, with estimates from ${tree.start}. Since ${halfway(tree, tree.end)} the wood has about doubled its reach.`;
}

export function tellRing(tree: Tree, ring: number): string {
  if (ring < 0) return `The heart: income in ${tree.start}, where these estimates begin. Every ring outside it is a new high.`;
  const { year, estimate } = tree.rings[ring];
  const half = halfway(tree, year);
  const gap = estimate ? '' : ' This ring is fainter because the year lies between two estimates.';
  return half === null
    ? `By ${year} income was still less than double that of ${tree.start}, where these estimates begin.${gap}`
    : `In ${year} income was twice as high as in about ${half}, ${year - half} years before.${gap}`;
}

export function tellPause(tree: Tree, pause: number): string {
  const { from, to, since, depth } = tree.pauses[pause];
  const years = from === to ? `In ${from}` : `From ${from} to ${to}`;
  const fall = depth < 0.005 ? '' : `, and at worst was ${Math.max(1, Math.round(100 * depth))} per cent below it`;
  return `${years} income did not pass its high of ${since}${fall}. No new wood, only resin.`;
}

export const RATES = [0.01, 0.02, 0.03];
export function tellAhead(rate: number): string {
  return `Arithmetic, not a forecast. At ${Math.round(100 * rate)} per cent a year income doubles in about ${Math.round(doublingTime(rate))} years. The pale rings are 50 years, ending at ${compound(1, rate, 50).toFixed(1)} times the income of 2022.`;
}
