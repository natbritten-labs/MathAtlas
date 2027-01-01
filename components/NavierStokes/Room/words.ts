/** When each part of the opening begins, in seconds */
const TIMES = { ring: 6.4, second: 12, disc: 19.6, rings: 24.8, small: 31, question: 36.6, claims: 43.6 };
/** When it is your turn */
export const OVER = 51;

export const INVITE = 'Drag across the water to shoot a ring of dye, or tap to send one there. Choose another meeting below.';
export const OPENING: [number, string][] = [
  [0.5, 'The Navier–Stokes equations describe how water, air and other fluids move. Navier wrote them down in 1822, and Stokes in 1845.'],
  [TIMES.ring, 'This is a vortex ring. The water turns round and round a circle, and that turning carries the whole ring forward.'],
  [TIMES.second, 'A second ring comes from the other side, and they meet head on.'],
  [TIMES.disc, 'Together they spread into a thin disc. Small waves on its rim begin to grow.'],
  [TIMES.rings, 'The rim pinches and breaks into a crown of small rings, each one half crimson and half blue.'],
  [TIMES.small, 'Large motion turns into small motion, and then smaller, until friction wears it away.'],
  [TIMES.question, 'Could a smooth flow run away to infinite speed instead? In two dimensions, never. In three, that has been a million-dollar question since 2000.'],
  [TIMES.claims, 'Two proofs announced in 2026 say that it can, one with an outside push and one without. By 24 December neither had been refereed.'],
  [OVER, INVITE],
];

export const LABEL = 'Crimson and blue dye in a tank of bright water. Two rings of dye meet head on, spread into a wide thin disc and break into a crown of small rings, each half crimson and half blue. '
  + 'Arrow keys turn the tank, and Enter shoots a ring of dye into it. Buttons below the picture choose how the rings meet, how thick the water is and how fast time runs, and begin again.';

export const MEETINGS = ['Head on', 'Leapfrog', 'Offset', 'Crossing', 'Three'] as const;
export type Meeting = (typeof MEETINGS)[number];
export const THICKNESS = ['thin', 'medium', 'thick'] as const;
export const PACE = ['frozen', 'slow', 'medium', 'fast'] as const;

export const SAID: Record<Meeting, string> = {
  'Head on': 'Two equal rings, head on. T. T. Lim and T. B. Nickels photographed this crown of small rings in a water tank in 1992.',
  Leapfrog: 'The ring behind shrinks and speeds up, and slips through the one in front. Then they change parts.',
  Offset: 'These two rings meet off centre. Where their edges touch, their spins cancel, and the rings join up.',
  Crossing: 'Two rings meet at a right angle. Where they touch, they break and join again, and crimson and blue end up in the same ring.',
  Three: 'Three rings meet in the middle, each one aimed at the others.',
};
export const HEAD_ON_THICK = 'Two equal rings, head on, in thick water. Friction wipes out the waves on the rim, so the rings only widen and fade.';
export const WATER_SAID = {
  thin: 'Thin water. Friction takes longer to stop the smallest motions.',
  medium: 'Water of medium thickness.',
  thick: 'Thick water, more like syrup. Friction wipes out the small waves before they can grow.',
} as const;
export const TURN = 'Now a drag turns the tank.';
