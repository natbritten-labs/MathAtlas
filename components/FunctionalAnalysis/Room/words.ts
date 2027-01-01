import type { Start } from './starts';

/** When each part of the opening begins, in seconds */
export const TIMES = { whole: 7.6, again: 15.4, half: 23.6, many: 32, one: 40.4, over: 47 };

const INVITE = 'Pull the silk up and let go, or drag a thing about beneath it.';
/** For a picture that does not move */
export const STILL = 'The silk is held by a frame and lies over hidden things. Of all the shapes it could take, exactly one has the least energy. This is the one.';
export const OPENING: [number, string][] = [
  [0.5, 'Functional analysis studies whole shapes at once, such as the shape of this sheet of silk as it settles over something hidden.'],
  [TIMES.whole, 'A frame holds its edge. In some places the silk touches the things beneath, and elsewhere it hangs free. Nobody tells it where.'],
  [TIMES.again, 'Crumple it and let it go. It settles into the same shape as before, which is drawn here as a faint second sheet.'],
  [TIMES.half, 'Take two sheets that stay above the things. The one halfway between them stays above too, and has less energy than their average.'],
  [TIMES.many, 'So let many sheets go at once, all different. Only one shape has the least energy, and every sheet sinks to that one.'],
  [TIMES.one, 'Each sheet is a function, one height over every place. Functional analysis treats a whole function as a single point, and uses distances to find the answer.'],
  [TIMES.over, INVITE],
];
export const REPLIES = [INVITE];
export const LABEL = 'A still life in the dark, lit from behind through a window. Thin pale silk, held along its edge by a bent hoop of dark wood, lies over things on a stone table: a vase, two balls, a cone and a shell. '
  + 'The things are seen through it, clear and deep in colour where it touches them, and softer where it hangs free in long curves. In one place the hoop is bent upwards, and an orange ball can be seen beneath. Past the hoop the spare silk falls in folds. '
  + 'Left and right arrow keys turn the view, and up and down tilt it. Enter pushes the silk up from below for a moment and lets it go. '
  + 'Buttons start the silk as a crumple, a wave or a dome, let many sheets go at once, show what touches, or lift the veil. Sliders set the height of the frame and the weight of the silk.';

/** Said when a button is pressed or something is touched */
export const SAID = {
  crumple: 'From a crumple. The faint second sheet marks where it will come to rest.',
  wave: 'From a wave. The faint second sheet marks where it will come to rest.',
  dome: 'From a high dome. The faint second sheet marks where it will come to rest.',
  many: 'Eight sheets, all different. Each sinks by the same rule, and all of them come to the same rest.',
  show: 'Coloured where the silk touches. There the things push it upwards, and everywhere else nothing holds it.',
  hide: 'The silk as it is, with the colours only faint.',
  lift: 'These are the things beneath. Drag them about, and then let the silk down again.',
  lower: 'The silk comes down, and finds where to touch by itself.',
  free: 'Here the silk hangs free. Its upward and downward bends balance, apart from what its weight needs.',
  pull: 'Held up from below at one place. Let go, and it returns to the same shape.',
  frame: 'The edge has moved, so the silk has a new shape of least energy, and again only one.',
  weight: 'Heavier silk sags more between the things, and touches more of them.',
} satisfies Record<Start, string> & Record<string, string>;
export const touching = (name: string) => `Here the silk touches the ${name}, which can push it up but never pull it down.`;
export const moved = (name: string) => `The ${name} has moved, and the places where the silk touches move with it.`;
export const energyWords = (above: number) => `Energy above the least: ${Math.max(0, above).toFixed(2)}`;
export const halfWords = (half: number, mean: number): [string, string] => [`Halfway: energy ${half.toFixed(2)}`, `average of the two: ${mean.toFixed(2)}`];
export const countWords = (touched: number, all: number) => `touching ${touched} of ${all} things`;

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'Silk is held along its edge by a frame, over things on a table. The sheet is described by one height over each place. Of all sheets that stay on or above the things and meet the frame, it takes the one with least energy.'],
  ['The energy', 'Half the square of the slope, added up over the whole sheet, plus the weight times the height. This is right for a taut sheet that is nearly level, and the lesson uses it for a rope. Here the slopes are steeper than that, so take it as a simple model. The figure below the picture is how far the energy is above the least possible.'],
  ['Why there is one answer', 'Halfway between two sheets that clear the things is another that clears them. By the parallelogram law its energy is below the average of the two, by a quarter of the energy of their difference, weight left out. So two different sheets cannot both have the least. That there is a least one at all also needs the space of sheets to have no holes.'],
  ['A sheet as a point', 'Two sheets are near each other here if their slopes are alike. Measured like that, the energy is the squared distance from the sheet that would hang in the frame with nothing beneath, up to a factor and a constant. So the silk is the nearest allowed point, like a shadow on a region without dents.'],
  ['How it comes to rest', 'The silk moves like a damped sheet: the tension and the weight pull it, and the air and the cloth itself slow it down, so energy is always being lost. It stays above the things at every step. Another rule would take another way, and end in the same place. When you choose a start, the silk is first carried there by hand.'],
  ['Touching', 'Where the silk touches is not put in by hand. It comes out of the calculation. There the thing beneath is seen clearly through the silk, and it grows softer and paler as the gap widens.'],
  ['What is left out', 'Real cloth also folds, slides sideways and has friction, so it can come to rest in many ways. This sheet only goes up and down. The folds that fall past the hoop, and the fine pleats near the things, are there for the eye and are not calculated. The many sheets at once are separate possible sheets, so they pass through one another.'],
  ['How it is calculated', 'The heights are worked out on a grid of some tens of thousands of places, and the many sheets on a coarser one. The lesson Casting Shadows has the proof, and a rope that hangs over hills.'],
];
