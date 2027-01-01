/** When each part of the opening begins, in seconds */
export const TIMES = { enough: 5.8, deltoid: 7, fan: 11.6, slide: 15.4, finer: 20.4, second: 27.8, zero: 32.8, full: 38, over: 45.4 };

export const INVITE = 'Drag the needle to turn it. Tap a blade to light it. The sliders cut the fans and slide their blades.';

export const OPENING: [number, string][] = [
  [0.4, 'In 1917 Sōichi Kakeya asked a question about a needle. What is the smallest area in which it can be turned right round?'],
  [TIMES.enough, 'A circle is enough. This curved triangle, a deltoid, has half the area, and Kakeya thought it might be the smallest.'],
  [TIMES.fan, 'Now take a fan of dyed silk. The needle fits along every blade.'],
  [TIMES.slide, 'Cut the blades apart and slide them, but never turn them. The needle still fits every one, and the silk covers less.'],
  [TIMES.finer, 'Cut it into 512 blades. Neighbours slide together first, then pairs of pairs, until they cover about a fifth of the fan’s area.'],
  [TIMES.second, 'One fan holds a quarter turn of directions. A second fan, laid across it, holds all the rest.'],
  [TIMES.zero, 'In 1928 Abram Besicovitch showed that there is no smallest area. A needle can be turned round in as little as you like.'],
  [TIMES.full, 'By another measure of size, dimension, such sets should be as large as the space around them. This is the Kakeya conjecture, proved in the plane in 1971 and in three dimensions in 2025.'],
  [TIMES.over, INVITE],
];

export const NOTE = 'Areas are for a needle of length 1.';

const two = (x: number) => x.toFixed(2);
export const covers = (area: number) => `The silk covers ${two(area)}`;
export const bladesAre = (count: number, area: number) => `${count} blades, ${Math.round(100 * area)}% of the open fan`;
export const pairIs = (count: number) => `Two fans of ${count} blades, for every direction`;
export const circleIs = (area: number) => `The circle covers ${two(area)}`;
export const deltoidIs = (area: number) => `The deltoid covers ${two(area)}`;
export const TURNING = 'Enough for the whole turn';

const leaning = (degrees: number) => {
  const d = Math.round(Math.abs(degrees));
  return d === 0 ? 'stands upright' : `leans ${d}° to the ${degrees < 0 ? 'right' : 'left'}`;
};
export const tellBlade = (which: number, count: number, second: boolean | null, degrees: number, moved: boolean) =>
  `Blade ${which} of ${count}${second === null ? '' : second ? ' in the second fan' : ' in the first fan'} ${leaning(degrees)}. ${moved ? 'The dashed line is where it started. It has moved, but it has not turned.' : 'Slide it, and its direction will stay the same.'}`;

export const END = 'This is as far as one fan goes. It holds a quarter turn of directions, and the second fan holds the rest.';
export const CIRCLE = 'The needle turns about its middle. The circle is as wide as the needle is long.';
export const DELTOID = 'Both ends of the needle stay on the edge, and its side always touches the curve. Kakeya thought this might be the smallest. It is not.';
export const ONE = 'One fan holds a quarter turn of directions. Drag the second slider to open it and close it.';
export const TWO = 'Two crossed fans hold a needle in every direction. With 512 blades each, they cover less than the deltoid.';

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'With 512 blades each, the two fans cover 0.37. The deltoid covers 0.39.',
  'Here the needle is lifted from blade to blade. To turn without lifting, it needs a few more slivers of space, and those can be made as thin as you like.',
  'Each colour of the silk belongs to its own range of directions.',
  'A computer-checked proof of the conjecture in every dimension was announced in October 2026. It still awaits referees.',
  'The area falls slowly. Each extra cut doubles the number of blades and saves a little less than the last.',
  'This arrangement is called a Perron tree. Oskar Perron simplified Besicovitch’s pattern in 1928, and Isaac Schoenberg simplified it again in 1962.',
  'In 1919 Besicovitch had already found a set with no area at all that holds a needle in every direction.',
  'The proof in three dimensions, by Hong Wang and Joshua Zahl, is 127 pages long. They posted it in February 2025.',
];
