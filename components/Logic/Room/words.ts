import type { Strategy } from '@/lib/logic/hydra';

/** When each part of the opening begins, in seconds */
export const TIMES = { cut: 6.8, more: 13.6, lost: 19.8, turn: 26, rain: 33.6, last: 38.6, still: 39.2, proof: 45, over: 51 };

/** The whole game of the opening. The test plays it again and counts. */
export const GAME = { start: 10, top: 255, most: 301, cuts: 1969 };

const whole = (n: number) => n.toLocaleString('en');
const plural = (n: number, one: string, many = `${one}s`) => `${whole(n)} ${n === 1 ? one : many}`;

export const INVITE = 'Tap a head to cut it off. Choose how many copies grow, or let the hydra be fought for you.';
/** For a picture that does not move */
export const STILL = 'Cut off a head of this hydra, and the neck below it grows copies. Still, whoever fights it always wins in the end. Tap a head.';

export const STORY: [number, string][] = [
  [0.4, 'Logic asks what can be proved, and from which rules. This old garden keeps a hard question: can you ever beat a hydra?'],
  [TIMES.cut, 'Cut off a head. If its neck was joined to another neck, that lower neck grows a copy of itself, with everything still left on it.'],
  [TIMES.more, 'The more heads you cut, the bushier it gets. It began with 10 heads.'],
  [TIMES.lost, `After ${GAME.top} cuts it has ${GAME.most}. It looks lost. And yet no cut has ever made the hydra taller.`],
  [TIMES.turn, 'Keep cutting. The tall necks go first, then the middle ones, and then only low blossoms are left.'],
  [TIMES.still, `It took ${whole(GAME.cuts)} cuts. Every hydra dies in the end, whichever heads you cut and however many copies grow.`],
  [TIMES.proof, 'That has been proved. But the usual axioms of arithmetic are too weak to prove it, as Laurie Kirby and Jeff Paris showed in 1982.'],
  [TIMES.over, INVITE],
];

export const headsOf = (n: number, drawn: number) => (drawn < n ? `${whole(n)} heads, ${whole(drawn)} of them drawn` : plural(n, 'head'));
export const cutsOf = (n: number) => plural(n, 'cut');

export function afterCut(deep: number, copies: number, before: number, now: number): string {
  if (!now) return 'That was the last head.';
  if (deep === 1) return `That neck stood on the ground, so nothing grows back. ${plural(now, 'head')} left.`;
  const grew = `The neck below grew ${copies === 1 ? 'a copy' : `${whole(copies)} copies`} of what was left on it.`;
  if (now > before) return `${grew} ${whole(before)} heads have become ${whole(now)}, but the infinite number below went down.`;
  return `${grew} There are ${now === before ? 'as many heads as before' : 'fewer heads than before'}, and the infinite number below went down.`;
}
export const dead = (cuts: number) => `The hydra is dead after ${plural(cuts, 'cut')}. Whatever you had done, you could not have lost. Tap the basin to grow it again.`;
export const tooBig = (most: number) => `That cut would give it more than ${whole(most)} necks, more than this page can keep. You would still win in the end.`;
export const copied = (n: number) => (n ? `From now on, the neck below grows ${n === 1 ? 'one copy' : `${n} copies`} after each cut.` : 'Now it grows one copy after the first cut, two after the second, and so on. You still win in the end.');
export const PLAYS: Record<Strategy, [string, string]> = {
  nearest: ['Lowest', 'The lowest head is cut each time.'],
  furthest: ['Highest', 'The highest head is cut each time.'],
  greedy: ['Hardest blow', 'Each cut is the one that brings the infinite number down the most.'],
};
export const PAUSED = 'The fight rests. Tap a head to go on by hand.';
export const BACK = 'The last cut is taken back.';
export const NO_BACK = 'There is no cut to take back.';
export const grown = (name: string, n: number) => `${name}: a new hydra with ${plural(n, 'head')}.`;
export const MISSED = 'Tap one of the flower heads to cut it off. Drag beside them to look round.';

export const ABOUT = [
  'Why does the hydra always lose? Give it an infinite number. Each neck counts as a power of ω, the first number after 0, 1, 2 and all the rest, and what grows on the neck is the exponent.',
  'A cut replaces one power by a number of smaller ones, so the total goes down. Numbers of this kind, the ordinals below ε₀, can never go down for ever.',
  'That last step is the one beyond Peano’s axioms, the usual ones for arithmetic. For each single hydra, they can prove that a given way of fighting ends. They cannot prove it for all hydras at once.',
  'Ordinary fights soon need more heads than anyone could draw. The one in the opening was looked for because all of it fits: one copy after each cut, and never more than 301 heads.',
];
