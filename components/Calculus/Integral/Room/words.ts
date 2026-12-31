/** When each part of the opening begins, in seconds */
export const TIMES = { cut: 6.5, refine: 14, one: 22, all: 29.5, cones: 41, over: 52 };

const INVITE = 'Tap the stone at any height, or drag through it, to draw out the two slices at that height.';

export const OPENING: [number, string][] = [
  [0.8, 'A ball of pale stone. How much stone is in it? Its side curves everywhere, so there is no edge to measure.'],
  [TIMES.cut, 'Cut it into level slices and give each a straight side, set at the slice’s middle height. The volume of a slice is then its area times its thickness.'],
  [TIMES.refine, 'Thinner slices follow the ball more closely, and their volumes add up to nearly its own. An integral is the number that such sums close in on.'],
  [TIMES.one, 'Now carry one slice across. A hole opens in it, and its edge moves out to make up for the hole. Its area stays the same all the way.'],
  [TIMES.all, 'Now every slice crosses. The radius of its hole is its distance from the middle. Together they build a cylinder with a cone bored in from each end.'],
  [TIMES.cones, 'The missing cones are a third of the whole cylinder. The ball has as much stone as the rest, so it is two thirds of a cylinder that just holds it.'],
  [TIMES.over, INVITE],
];

export const REPLIES = [INVITE];

/** What a tap says, in turn. Each is said while the disc crosses to the ring and back. */
export const ABOUT_SLICES = [
  'The disc crosses over and fits its ring exactly. The two slices have the same area at every height.',
  'At height h, in a ball of radius r, the disc has area π(r² − h²). The ring has area πr² − πh², which is the same.',
  'Equal slices at every height mean equal volumes. This is called Cavalieri’s principle, after Bonaventura Cavalieri, who stated it in 1635.',
  'Archimedes proved that a ball is two thirds of its cylinder. Plutarch writes that he asked for the two shapes to be shown on his tomb.',
  'Cicero tells how he found that tomb, overgrown with bushes, by a small column with a sphere and a cylinder on it.',
];
