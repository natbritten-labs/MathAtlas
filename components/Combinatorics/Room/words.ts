import { macMahon, type Room } from '@/lib/combinatorics/boxes';

/** When each part of the opening begins, in seconds */
export const TIMES = { twenty: 6.2, six: 13.2, turn: 20, pour: 27, sun: 34.5, circle: 37.6, leave: 41.4, over: 47 };

export const INVITE = 'Tap to lift a block out or put one in. Drag to turn the mountain. On the diagonal it goes flat.';

export const OPENING: [number, string][] = [
  [0.4, 'Here are blocks of marble, stacked in a corner. No block may have a gap behind it or below it. How many ways are there to do it?'],
  [TIMES.twenty + 0.2, 'In a box two by two by two there are twenty. Here they all are, and the first is the empty one.'],
  [TIMES.six, 'In a box six by six by six there are 1,478,619,421,136. Nobody could list them, but Percy MacMahon found a formula that counts them exactly.'],
  [TIMES.turn, 'Seen exactly along the diagonal, the depth disappears. Every stack is also a flat pattern of diamond tiles that lie in three directions.'],
  [TIMES.pour, 'Now a box of 60 by 60 by 60. Blocks come and go at random, until every possible stack is equally likely to be the one you see.'],
  [TIMES.sun, 'The corners end up smooth, and nearly all the disorder stays inside a circle, although no rule says anything about circles.'],
  [TIMES.leave, 'In larger and larger boxes, the edge of the disorder comes closer and closer to a true circle. It is called the arctic circle.'],
  [TIMES.over, INVITE],
];

const commas = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, ',');
export const sizeOf = ({ a, b, c }: Room) => `Box ${a} by ${b} by ${c}`;
/** MacMahon’s count, or how long it is if it is too long to read */
export function countOf(room: Room): string {
  // Some of these numbers take a moment
  const key = sizeOf(room);
  if (!counts.has(key)) counts.set(key, describe(room));
  return counts.get(key)!;
}
const counts = new Map<string, string>();
function describe(room: Room): string {
  const digits = macMahon(room).toString();
  return digits.length <= 16 ? `${commas(digits)} different stacks` : `The number of stacks has ${commas(`${digits.length}`)} digits`;
}
export const blocksOf = (n: number) => (n === 1 ? '1 block' : `${commas(`${n}`)} blocks`);
const roundOf = (room: Room) => (room.a === room.b && room.b === room.c ? 'circle' : 'ellipse');

export const LIFTED = 'One block out. This is another of the possible stacks, and a random draw is exactly as likely to give it as the last one.';
export const ADDED = 'One block in. This is another of the possible stacks, and a random draw is exactly as likely to give it as the last one.';
export const HELD = 'This block has to stay. Another one stands on it or in front of it.';
export const GAP = 'No block can go here yet. It would have a gap behind it or below it.';
export const OUTSIDE = 'That is outside the box. Tap one of the steps to lift a block out or put one in.';
export const FULL_HERE = 'The stack already reaches the edge of the box here.';
export const EMPTY = 'The empty box is one of the stacks too. Tap the corner at the back to put in the first block.';
export const FULL = 'The full box is also one of the stacks. Only the block at its front corner can come out.';
export const DRAWING = 'Blocks come and go at random until every stack is equally likely.';
export const FLAT = 'This is the exact diagonal. The depth is gone, and the same stack is now a pattern of flat tiles.';
export const circled = (room: Room, outside: number, aligned: number) => {
  const shape = roundOf(room);
  if (!outside) return `This ${shape} touches all six sides. In a box this small, no tile lies wholly outside it.`;
  const share = aligned === outside ? 'all' : `${Math.floor((100 * aligned) / outside)}% of`;
  return `The ${shape} touches all six sides of the hexagon. Outside it, ${share} the tiles lie the way their corner does.`;
};
export const circledByHand = (room: Room) => `The ${roundOf(room)} touches all six sides of the hexagon. In a large random stack, nearly all the disorder is inside it.`;
export const sized = (room: Room) => (room.a === room.b && room.b === room.c
  ? 'A new box, and a random stack to fill it. The larger the box, the clearer the circle.'
  : 'A lower box gives a wider hexagon, and the circle becomes an ellipse.');
