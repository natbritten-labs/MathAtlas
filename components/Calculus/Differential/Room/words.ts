import type { LevelKind } from '@/lib/calculus/coaster';

/** When each part of the opening begins, in seconds */
export const TIMES = { near: 6.8, lamp: 12.2, ride: 18.2, name: 25.8, top: 32.4, shelf: 38.6, over: 45.2 };

export const INVITE = 'Drag the car along the track, tap a place to go there, or pull a hill up or down.';
/** On a phone, a finger that moves up or down scrolls the page */
export const INVITE_SMALL = 'Drag sideways to move the car, or tap a place on the track. Raise and Lower change the nearest hill.';
/** For a picture that does not move */
export const STILL = 'The beam shows how steep the track is at the car. Below, each pink lamp hangs as high as the track is steep above it. Tap a place on the track.';

export const number = (v: number, digits = 2) => {
  const s = Math.abs(v).toFixed(digits);
  return `${v < 0 && Number(s) !== 0 ? '−' : ''}${s}`;
};
/** A slope as a walk: so much up or down for each metre along */
export function walk(slope: number): string {
  const cm = Math.round(Math.abs(slope) * 100);
  if (cm === 0) return 'level';
  const much = cm < 100 ? `${cm} cm` : `${(cm / 100).toFixed(2)} m`;
  return `${much} ${slope > 0 ? 'up' : 'down'} for each metre along`;
}

/** What the rail between two places gains, and over how much ground */
export function measured(rise: number, run: number): string {
  const [unit, by, digits] = run < 1 ? ['cm', 100, run < 0.1 ? 3 : 1] as const : ['m', 1, 2] as const;
  return `Between the two places: ${number(Math.abs(rise) * by, digits)} ${unit} ${rise < 0 ? 'down' : 'up'}, divided by ${number(run * by, digits)} ${unit} along.`;
}

export const opening = (slope: number): [number, string][] => [
  [0.5, 'A roller coaster by the sea. Its track bends all the way along. So how steep is it exactly here, at the car?'],
  [TIMES.near, 'Look closer at that one place. The nearer we look, the less the track bends, until it looks like a straight line.'],
  [TIMES.lamp, `A straight line has one steepness, and the headlamp shines along it. Here it goes up ${Math.round(slope * 100)} centimetres for each metre along the ground. That is the slope.`],
  [TIMES.ride, 'Now ride. The beam always points exactly the way the track is going.'],
  [TIMES.name, 'Under each place a pink lamp shows the slope there: above the level wire where the track climbs, below it where the track falls. This new curve is called the derivative.'],
  [TIMES.top, 'At the top of a hill the beam is level, and the pink line is at zero. Looking for zeros is how calculus finds the highest and lowest places.'],
  [TIMES.shelf, 'But level is not always a top or a bottom. Here is a shelf: the track falls, is level at one point, and falls again.'],
  [TIMES.over, INVITE],
];

export const LEVEL: Record<LevelKind, string> = {
  top: 'A top. The beam is level and the slope is zero. The track climbs before this place and falls after it, so nowhere close by is higher.',
  bottom: 'A bottom. The beam is level and the slope is zero. The track falls before this place and climbs after it, so nowhere close by is lower.',
  shelf: 'A shelf. The beam is level and the slope is zero, but the track goes the same way before and after. So this is neither a top nor a bottom.',
};

/** The short remarks behind the About button */
export const ABOUT = 'The track is drawn with equal scales, so the beam is as steep as it looks. The pink line has its own scale upwards, and so has the amber one. The ride is shown slower than the speed in the figures.';

/** What tapping a place says */
export const placed = (slope: number) => (Math.abs(slope) < 0.005
  ? 'Here the track is level, and the pink lamp is at zero.'
  : `Here the track goes ${walk(slope)}. The pink lamp below hangs ${slope > 0 ? 'above' : 'under'} the level wire by the same number.`);

export const DRAWN = 'As the car moves, the beam turns with the track, and the large pink lamp below shows the slope at the same place.';
export const RIDING = 'The car rides round and round. Watch the beam, and the pink lamp under the car.';
export const ABOARD = 'You are riding with the car. On the crest the beam swings level, out over the water, and then down.';
export const ASHORE = 'Back on the sand. The track and the pink lamps stand one above the other.';
export const TWO = 'A straight rail through two places is easy to measure: height gained, divided by distance along. Now slide the two places together.';
export const MET = (slope: number) => `The slope of the rail has settled at ${number(slope, 3)}, and the rail lies along the beam. That settled number is what calculus calls the limit.`;
export const SECOND = 'The amber lamps show the slope of the pink line. Above the level wire the track bends upward like a bowl, and below it the track bends over like a hill.';
export const SECOND_OFF = 'Only the slope is shown now, in pink.';
export const PULLED = 'You changed the track, and the pink lamps moved with it. They still cross the level wire at every top and bottom.';
export const FAR = 'The car is on its way back, behind the graph. Nothing is measured there.';
