/** When each part of the opening begins, in seconds */
export const TIMES = { pull: 2.2, ring: 6, catch: 7.3, ask: 10.6, picture: 17, flow: 22.2, neck: 27.6, round: 34.6, proof: 37.6, over: 45 };
/** Seconds from the start of the flow to the last cut */
export const CUTTING = 11.8;

export const INVITE = 'Press a neck into the glass, or pull out a bulb, and let go. The flow decides how many spheres it becomes.';

export const OPENING: [number, string][] = [
  [0.4, 'This is hot glass with a loop of thread round it. Pull the loop, and it slips off and closes to a point.'],
  [TIMES.ring, 'On a ring a loop can be caught. This one goes through the hole, so it can never close.'],
  [TIMES.ask, 'In 1904 Henri Poincaré asked about finite three-dimensional spaces with no edge. If every loop in one can close, must it be a sphere?'],
  [TIMES.picture, 'Nobody can see a three-dimensional sphere from outside. This glass is a picture of one, badly out of shape.'],
  [TIMES.flow, 'In 1982 Richard Hamilton let such spaces change by their own curvature. The most tightly curved places glow brightest.'],
  [TIMES.neck, 'A thin neck gets thinner, faster and faster. Just before it breaks, it is cut, and both ends are capped.'],
  [TIMES.round, 'Then every part turns into a perfect sphere.'],
  [TIMES.proof, 'In 2002 and 2003 Grigori Perelman proved that the answer is yes. If every loop can close, the space was a sphere all along.'],
  [TIMES.over, INVITE],
];

export const NOTE = 'Drawn at a steady size. The true ones shrink away.';

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const count = (n: number) => NUMBERS[n] ?? String(n);

export const pieces = (n: number, cuts: number) => `${count(n)} ${n === 1 ? 'piece' : 'pieces'}, ${cuts === 0 ? 'no' : count(cuts).toLowerCase()} ${cuts === 1 ? 'cut' : 'cuts'}`;
/** Across a neck the space curves like a sphere of the neck’s radius */
export const neckIs = (radius: number) => `Thinnest neck: radius ${radius.toFixed(2)}, curvature ${Math.round(1 / radius ** 2)}`;
export const roundIs = (share: number) => `Roundness ${Math.floor(100 * share)}%`;
export const SHAPING = 'Let go, and the flow begins. A neck has to be thin enough, or it fills out again.';
export const NEW = 'A new piece. The flow begins in a moment.';

export function ended(spheres: number): string {
  return spheres === 1
    ? 'No neck pinched this time. The whole piece became one sphere.'
    : `${count(spheres)} spheres, from ${count(spheres - 1).toLowerCase()} ${spheres === 2 ? 'cut' : 'cuts'}. There is always one more sphere than there were cuts. Joined up again, they make one sphere, out of shape.`;
}

export const LOOPS = 'The loop on the glass slips off and closes to a point. The one through the ring is as short as it can be, and still caught.';
export const RING = 'A loop through the hole of a ring can slide about, but it never closes. So a ring is not a sphere, however you bend it.';
export const PAUSED = 'Stopped. Tap beside the glass to carry on, or drag to look round.';

export const tellHot = 'The glow shows curvature. A neck is tightly curved round its waist, so it glows most, and the flow changes it fastest.';
export const tellBall = (share: number, when: number, rank: number) =>
  `${rank === 0 ? 'The largest sphere' : 'This sphere'} holds ${share < 0.01 ? 'under 1' : Math.round(100 * share)}% of the glass in this picture. In the true flow it shrinks away at time ${when.toFixed(3)}.`;

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'Each round slice of the glass stands for a whole sphere of the real space. That is why the picture has one dimension too few.',
  'The equation is Ricci flow. It smooths curvature a little as heat evens out, but in three dimensions a thin neck can run away.',
  'Real molten glass is moved by its surface tension. This glass only borrows its looks.',
  'In 1997 Hamilton was the first to cut and cap, on some four-dimensional spaces. Perelman made it work for every finite three-dimensional one.',
  'Every space here has round slices, so its necks are easy to cut. The general proof has to deal with far wilder shapes.',
  'Several teams of mathematicians checked the proof in detail. In 2010 Perelman was offered a million dollars for it, and said no.',
];
