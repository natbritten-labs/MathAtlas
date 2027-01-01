import type { Coat } from '@/lib/pdes/skin';

/** When each part of the opening begins, in seconds */
export const TIMES = { heat: 7.5, two: 14.5, great: 21.5, turing: 29, honest: 35, kin: 41.5, over: 46 };

export const INVITE = 'Draw on the skin and watch the pattern heal. Drag beside the animal to look round.';

export const OPENING: [number, string][] = [
  [0.5, 'A partial differential equation is a law about neighbours. It says how each point changes, by looking only at the points beside it.'],
  [TIMES.heat, 'Heat follows such a law. Warm one spot of this skin, and the warmth spreads and fades. Spreading alone evens everything out.'],
  [TIMES.two, 'Now put two substances on the skin. One makes more of itself. The other holds it back, and spreads much faster.'],
  [TIMES.great, 'The smallest unevenness grows. Nobody draws anything, yet a pattern comes up all over the animal and fits itself to its body.'],
  [TIMES.turing, 'Alan Turing worked out in 1952 that two spreading substances can do this.'],
  [TIMES.honest, 'Zebrafish stripes do form by such rules, though between cells that touch. A real chameleon’s colours have causes of their own.'],
  [TIMES.kin, 'Laws about neighbours also describe waves, flames and the pulse in a nerve.'],
  [TIMES.over, INVITE],
];

export type Law = 'pattern' | 'heat' | 'wave';
export const LAWS: [Law, button: string, formula: string, about: string][] = [
  ['heat', 'Heat', 'uₜ = Δu', 'Heat: each point moves towards the average of the points beside it. Draw on the skin to warm it.'],
  ['wave', 'Wave', 'uₜₜ = c²Δu', 'Wave: each point speeds up towards the average of the points beside it, and swings past. Tap the skin to send out ripples.'],
  ['pattern', 'Pattern', '', 'Pattern: two substances react and spread. Draw on the skin to wipe them, or tap to add a drop.'],
];
export const COAT_WORDS: Record<Coat, [button: string, about: string]> = {
  spots: ['Spots', 'With less of the second substance, the bands break up into spots. Where the tail is thin, a spot meets itself and becomes a ring.'],
  both: ['Both', 'Between the two, spots and short bands live side by side.'],
  stripes: ['Stripes', 'With more of the second substance, the spots join into stripes.'],
  labyrinth: ['Labyrinth', 'Plain skin, and still more of the second substance. Slowly, bands come up that bend, fork and join.'],
};
export const SIZE = 'This changes how far both substances spread, and with it how far apart the crests stand. The law stays the same.';
export const AGAIN = 'Plain skin again, with a faint unevenness that is new each time. The pattern will not come out quite the same.';
export const WIPED = 'Wiped back to the even mixture. The pattern grows in again from the edges, and need not come back as it was.';
export const DROPPED = 'A drop of the first substance. The pattern makes room for it, or takes it back.';
export const WARMED = 'The warm spot spreads and fades. The total warmth stays the same, and only its share at each point shrinks.';
export const SPLASH = 'The ripple runs over the whole body and meets itself on the far side. Here it is made to die down slowly.';

/** One unit of the animal is six centimetres, which makes it about 19 centimetres from snout to hip: a grown panther chameleon */
export const CM = 6;
export const foretold = (cm: number) => `Foretold: crests ${cm.toFixed(1)} cm apart`;
export const measured = (cm: number | null) => (cm === null ? 'Growing' : `measured: ${cm.toFixed(1)}`);
