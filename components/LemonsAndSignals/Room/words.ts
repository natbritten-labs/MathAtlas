import { ALL_ALIKE, ALL_SORTED, choice, cutoff, STRENGTHS } from '@/lib/lemons-and-signals/flock';
import type { Zone } from '@/lib/lemons-and-signals/train';

/** When each part of the opening begins, in seconds */
export const TIMES = { bird: 6.2, rise: 12, idea: 18.2, doubt: 24.4, flock: 29.8, cheap: 36.6, people: 46.4, over: 53.2 };

export const INVITE = 'Drag to move the light across the feathers. Tap an eye to see where its colour comes from.';
export const INVITE_FLOCK = 'Tap a bird for his hidden strength. Use the slider to change what a train costs.';

export const OPENING: [number, string][] = [
  [0.6, 'How can you prove something that nobody can see, such as how strong you are?'],
  [TIMES.bird, 'This is a peacock. Every year he grows a train of about two hundred long feathers.'],
  [TIMES.rise, 'He raises it to court, and rattles the feathers so that they shimmer.'],
  [TIMES.idea, 'One explanation is the cost. A strong bird can afford to grow and carry such a train. A weak one would pay too much.'],
  [TIMES.doubt, 'Then a large train is a sign to be believed. Biologists still argue about how well this fits real peacocks.'],
  [TIMES.flock, 'Here is the idea as a model: seven birds, weakest to strongest, each with the train that suits him best. No two are the same.'],
  [TIMES.cheap, 'Now trains get cheaper. In the end even the weakest grows a full one. All look alike, and a train tells you nothing.'],
  [TIMES.people, 'In 1973 Michael Spence showed that a degree can work as such a sign to employers. He shared the 2001 Nobel prize in economics.'],
  [TIMES.over, INVITE],
];

const two = (x: number) => x.toFixed(2);

export function tellBird(i: number, cost: number): string {
  const c = choice(STRENGTHS[i], cost);
  const own = `This bird’s strength is ${two(STRENGTHS[i])}.`;
  if (c.alike) {
    const others = cost <= ALL_ALIKE ? 'Every bird has the same train' : 'The strongest birds have the same train';
    return `${own} His full train costs him ${two(c.cost)}. ${others}, so an onlooker can only guess the average, ${two(c.seen)}.`;
  }
  if (c.train < 1e-9) return `${own} He is the weakest and grows no train, because even a small one would cost him more than it gained. An onlooker can tell.`;
  return `${own} His train costs him ${two(c.cost)}. No weaker bird would gain by copying it, so an onlooker sees a strength of ${two(c.seen)}.`;
}

export function tellCost(cost: number): string {
  if (cost >= ALL_SORTED) return 'At this cost no two birds have the same train, so each train shows its owner’s strength. The shorter ones are drawn longer than in the model.';
  if (cost <= ALL_ALIKE) return 'At this cost even the weakest gains by growing a full train. All look alike, and a train tells you nothing.';
  return `At this cost every bird stronger than ${two(cutoff(cost))} grows a full train. Those look alike, and only the weaker birds can still be told apart.`;
}

export function summary(cost: number): string {
  const alike = STRENGTHS.filter((s) => choice(s, cost).alike).length;
  if (alike === STRENGTHS.length) return 'All seven look alike, so the trains tell nothing';
  if (alike === 1) return `Any bird above ${two(cutoff(cost))} would look like the strongest`;
  return alike ? `${alike} of the 7 birds look alike` : 'All seven can be told apart';
}

const HUES: [number, string][] = [[450, 'violet-blue'], [482, 'blue'], [500, 'blue-green'], [560, 'green'], [580, 'yellow-green'], [600, 'orange-yellow'], [900, 'orange']];
const hue = (nm: number) => HUES.find(([to]) => nm < to)![1];

export function tellZone(zone: Zone | null, spacing: number, nm: number): string {
  const name = zone ? zone.name[0].toUpperCase() + zone.name.slice(1) : 'Loose barbs';
  return `${name}. The colour comes from rows of tiny rods inside the feather. In this model they are ${spacing} nm apart and send back ${hue(nm)} light, near ${Math.round(nm / 5) * 5} nm.`;
}

export const FOLDED = 'Folded, the train trails behind him. He raises it by lifting the short tail beneath it.';
export const TELL_BODY = 'The long feathers grow from his back. His real tail is short and brown, and stands behind them to hold them up.';
