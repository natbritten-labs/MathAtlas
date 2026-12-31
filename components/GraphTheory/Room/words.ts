import { BRIDGES, LANDS } from '@/lib/graph-theory/konigsberg';

/** Seconds into the opening at which things happen */
export const CUE = { set: 0.9, back: 6.6, stuck: 15.2, again: 20.4, rise: 28, count: 36.5, walk: 44, city: 53 } as const;

export const INVITE = 'Tap a bridge to cross it, or tap the water to build an eighth. Drag to turn the city.';
export const OPENING: [number, string][] = [
  [0.6, 'A winter night in the old city of Königsberg. Somebody with a lantern sets off across a bridge.'],
  [CUE.back + 0.4, 'The river splits round an island here, and seven bridges join the land. Can one walk cross every bridge exactly once?'],
  [CUE.stuck, 'Six bridges are lit, and now the walk is stuck. The bridges here are used up, and one elsewhere is still dark.'],
  [CUE.again, 'Another start and another way round. Six bridges again, and stuck again.'],
  [CUE.rise, 'In 1735 Leonhard Euler explained why. Forget the houses and streets: four pieces of land and seven bridges are all that count.'],
  [CUE.count, 'Count the bridges at each piece of land: five, three, three and three. All four numbers are odd.'],
  [CUE.walk, 'Passing through uses two bridges, one in and one out. So every odd place must be an end of the walk, and a walk has only two ends.'],
  [CUE.city, INVITE],
];

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const big = (s: string) => s[0].toUpperCase() + s.slice(1);
const and = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
/** What a bridge is called. Number seven is the one the visitor built. */
const called = (k: number) => (k < BRIDGES.length ? `the ${BRIDGES[k].name} Bridge` : 'the new bridge');

export const stuckAt = (land: number, here: number, dark: number[], hopeless: boolean) =>
  `Stuck. All ${NUMBERS[here]} bridges of ${LANDS[land]} are used, and ${and(dark.map(called))} ${dark.length > 1 ? 'are' : 'is'} still dark. ${hopeless ? 'Every other walk gets stuck too.' : 'There is a way, though. Try another.'}`;
export const crossing = (k: number, to: number, number: number) =>
  `${big(called(k))}, to ${LANDS[to]}, which has ${NUMBERS[number]} bridges${number % 2 ? ', an odd number' : ''}.`;
export const wrongBank = (k: number, ends: readonly number[], at: number) => `${big(called(k))} joins ${LANDS[ends[0]]} and ${LANDS[ends[1]]}. The lantern is on ${LANDS[at]}.`;
export const usedUp = (k: number) => `${big(called(k))} has been crossed already. Each may be crossed only once.`;
export const noWay = (at: number, to: number) => `No dark bridge leads from ${LANDS[at]} straight to ${LANDS[to]}.`;
export const beginning = (land: number, number: number) => `The walk begins on ${LANDS[land]}, which has ${NUMBERS[number]} bridges. Tap one of them.`;
export const built = (ends: readonly number[], odd: number[]) =>
  `Now ${LANDS[ends[0]]} and ${LANDS[ends[1]]} are even. Only ${LANDS[odd[0]]} and ${LANDS[odd[1]]} are odd, so start on one and end on the other.`;
export const showing = 'Watch the lantern. It crosses every one of the eight bridges, and none of them twice.';
export const lost = 'Eight bridges can be crossed in one walk, but no longer from here. Carry on, or start again.';
export const done = (start: number, end: number) => `Every bridge crossed exactly once, from ${LANDS[start]} to ${LANDS[end]}: the two places with an odd number.`;
export const seven = 'Back to the seven bridges Euler knew. All four pieces of land have an odd number.';
export const graph = 'Each light is one piece of land, and each thread is one bridge. The numbers count the bridges.';
export const crossedSoFar = (n: number, all: number) => `${n} of ${all} bridges crossed`;
