import { seams } from '@/lib/pnp/moths';

/** When each part of the opening begins, in seconds */
export const TIMES = { join: 3.4, wall: 7.2, sweep: 8.9, loose: 13, search: 16.4, solved: 26, question: 33.5, prize: 40, over: 46.5 };

export const SIZES = [3, 4, 6, 8, 10];

const INVITE = 'Tap a tile to turn it, or drag it onto another to swap them. Make every moth whole.';
const INVITE_TOUCH = 'Tap a tile to turn it. Slide one sideways to pick it up and swap it. Make every moth whole.';
export const invite = (touch: boolean) => (touch ? INVITE_TOUCH : INVITE);

/** For a picture that does not move, which opens on a finished board */
export const FINISHED = 'This board is solved: the halves on every pair of touching edges make one moth. Tap a moth for its name, or choose New puzzle.';

export const OPENING: [number, string][] = [
  [0.8, 'This is a tile puzzle. The edges carry halves of moths, and two tiles fit when their halves make one whole moth.'],
  [TIMES.wall + 0.3, 'This board of 64 tiles is finished. To check it, look once at each of the 112 places where tiles meet.'],
  [TIMES.loose + 0.2, 'Now 16 loose tiles. There are about 90 thousand billion billion ways to lay them out. A computer looks for one that works.'],
  [TIMES.search + 3.8, 'It lays a tile that fits, then another. When nothing fits, it takes the last one back and tries again.'],
  [TIMES.solved + 0.4, 'Solved: every moth is whole. With 64 tiles, the same method typically needs about 180,000 tries.'],
  [TIMES.question, 'Whenever answers are quick to check, is there always a quick way to find them? Nobody knows.'],
  [TIMES.prize, 'That is P versus NP, one of the Millennium Problems. The Clay Institute offers a million dollars for a proof either way.'],
  [TIMES.over, INVITE],
];

const many = (n: number | bigint) => n.toLocaleString('en');
const tries = (n: number) => (n === 1 ? '1 try' : `${many(n)} tries`);
const joins = (n: number) => seams(n).length;
export const looking = (n: number) => `Tries so far: ${many(n)}`;
export const checking = (seen: number, n: number) => `Checked ${seen} of ${joins(n)} seams`;
export const wholeOf = (whole: number, n: number) => `${whole} of ${joins(n)} moths whole`;
export const verdict = (whole: number, n: number) => (whole === joins(n)
  ? `Solved. All ${joins(n)} seams were checked, once each, and every moth is whole.`
  : `Checked: ${whole} of the ${joins(n)} seams ${whole === 1 ? 'is' : 'are'} right, so this board is not solved yet.`);
export const found = (count: number, n: number) => `The search solved it after ${tries(count)}. Checking its answer takes ${joins(n)} looks.`;
export const stopped = (count: number) => `Stopped after ${tries(count)}, without an answer. The tiles are yours again.`;
export const yours = (n: number) => `You solved it. All ${joins(n)} moths are whole.`;
export const STILL = 'Still searching. In our own runs with 100 tiles, no puzzle was solved within 500 million tries.';
export const starting = (n: number, ways: bigint) => (n <= 4
  ? `${n * n} tiles, ${joins(n)} seams to check, and ${many(ways)} ways to lay them out.`
  : `${n * n} tiles, ${joins(n)} seams to check. The number of ways to lay them out has ${many(ways).replace(/,/g, '').length} digits.`);
/** The middle count of tries over 5,001, 5,001, 1,001 and 501 puzzles of each size. Of 41 with 10 a side, none was done after 500 million. */
const TYPICAL: Record<number, string> = {
  3: 'about 80', 4: 'about 300', 6: 'about 3,800', 8: 'about 180,000', 10: 'more than 500 million',
};

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'The search goes along the rows from the top left. A try is one tile, held up in one turn, at the next empty place.',
  `With this method a board 4 tiles wide typically takes ${TYPICAL[4]} tries, one 6 wide ${TYPICAL[6]}, and one 8 wide ${TYPICAL[8]}.`,
  'A cleverer method may need far fewer tries. The question is whether one exists that stays quick as the boards grow.',
  'Puzzles of this kind are NP-complete. A quick method for all of them, at every size, would give one for every problem with quickly checked answers.',
  'Erik and Martin Demaine proved that in 2007. It is about how the work grows with the size, so it says nothing about any one board.',
  'P stands for problems with a quick method. NP stands for those where a proposed answer is quick to check. Here quick means that the time grows like a power of the size.',
  'The moths are drawn from real species, and simplified. Tap one that is whole to read its name.',
];
