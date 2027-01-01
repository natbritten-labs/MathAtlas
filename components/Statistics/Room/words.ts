import type { Estimate } from '@/lib/statistics/flamingos';

/** When each part of the opening begins, in seconds */
export const TIMES = { rise: 4.8, choose: 11.4, sum: 16.8, again: 21.6, many: 24.6, bell: 30, range: 35.8, over: 44 };

export const INVITE = 'Tap the lake to choose squares yourself, or tap a flying bird to see its sample. Drag to turn the view.';

export const OPENING: [number, string][] = [
  [0.6, 'Lesser flamingos are feeding in a shallow salt lake, like those of East Africa.'],
  [TIMES.over, INVITE],
];

/** A whole number with commas */
export const whole = (x: number) => Math.round(x).toLocaleString('en-GB');
/** To the nearest hundred, which is as fine as an estimate deserves */
export const rough = (x: number) => whole(Math.max(0, Math.round(x / 100) * 100));
/** Birds per square. Multiplied by 1,000 it is the estimate. */
const each = (mean: number) => `${+mean.toFixed(2)}`;

/** The lines of the opening after the first, for the two samples that are shown */
export function story(first: Estimate, second: Estimate, last: Estimate, truth: number): [number, string][] {
  const n = first.squares.length;
  return [
    [TIMES.rise, 'There are far too many to count one by one. Biologists estimate real flocks from photographs taken from the air.'],
    [TIMES.choose, `Cut the lake into 1,000 equal squares, choose ${n} by chance, and count only the birds in those.`],
    [TIMES.sum, `They hold ${each(first.mean)} birds each on average. Multiply by 1,000 squares, and the estimate is ${whole(first.total)} birds.`],
    [TIMES.again, `Another ${n} squares give ${whole(second.total)}. Now choose again and again. Each estimate sends up one bird, which flies to its place on the scale.`],
    [TIMES.bell, `We made this lake, so we know the true count: ${whole(truth)}. The estimates gather around it in the shape of a bell.`],
    [TIMES.range, `In real life you get one estimate. The differences between its squares give a range, here ${rough(last.lo)} to ${rough(last.hi)}. About 95 in 100 such ranges catch the true count.`],
  ];
}

const caught = (e: Estimate, truth: number) => e.lo <= truth && truth <= e.hi;

export function chosen(e: Estimate, truth: number): string {
  return `${e.squares.length} squares chosen by chance hold ${each(e.mean)} birds each on average, so the estimate is ${whole(e.total)}. `
    + `Its range is ${rough(e.lo)} to ${rough(e.hi)}, which ${caught(e, truth) ? 'catches' : 'misses'} the true count.`;
}

export const HUNDRED = 'A hundred new samples send up a hundred birds, drawn far larger than life. Most estimates land near the true count, and only a few far away.';

export function tellBird(e: Estimate, truth: number): string {
  return `This bird stands for one sample, the ${e.squares.length} squares now lit. They hold ${each(e.mean)} birds each on average, which makes ${whole(e.total)}. `
    + `Its range, ${rough(e.lo)} to ${rough(e.hi)}, ${caught(e, truth) ? 'catches' : 'misses'} the true count.`;
}

/** What happens to the spread when each sample has n squares. `ratio` is the spread against that with `least` squares. */
export function sized(n: number, least: number, ratio: number): string {
  if (n === least) return `Each sample now counts ${n} squares. With so few, the estimates spread widely.`;
  const much = { 2: 'twice', 4: 'four times', 8: 'eight times' }[n / least] ?? `${n / least} times`;
  const wide = Math.abs(ratio - 0.5) < 0.03 ? 'about half as widely' : Math.abs(ratio - 1 / 3) < 0.03 ? 'about a third as widely' : `about ${Math.round(ratio * 10) * 10}% as widely`;
  return `Each sample now counts ${n} squares, ${much} as many as ${least}. The estimates spread ${wide}.`;
}

/** What the visitor's own squares say */
export function handpicked(e: Estimate, truth: number): string {
  const n = e.squares.length;
  const says = n === 1
    ? `This square holds ${each(e.mean)} birds. If all 1,000 were like it, there would be ${whole(e.total)}.`
    : `Your ${n} squares hold ${each(e.mean)} birds each on average, which makes ${whole(e.total)}.`;
  const ratio = e.total / truth;
  if (ratio > 1.25) return `${says} That is too high, because the crowd is thicker there than in most places.`;
  if (ratio < 0.75) return `${says} That is too low, because there are fewer birds there than in most places.`;
  return `${says} That is not far from the true count, but nothing about a choice by eye tells you so.`;
}

export const CLEARED = 'Tap the lake to choose a square. Try only squares where the crowd is thick, or only squares near the shore.';
