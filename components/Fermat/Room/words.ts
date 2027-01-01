import { FIRST, leaving, nearest, placeOf, rankOf, type Packing, type PairSearch, type Power } from '@/lib/fermat/blocks';

/** When each part of the opening begins, in seconds */
export const TIMES = { join: 2.2, cubes: 9.6, pour: 13.2, gap: 20.2, over: 26.6, grow: 31.4, back: 37.4, known: 42.2, rest: 47 };

const INVITE = 'Change the two sizes, or tap a block to see which cube it came from. Drag to turn the cube.';
export const OPENING: [number, string][] = [
  [0.4, 'Nine glass tiles make a square, and so do sixteen. Put together, they make one larger square. Nothing is missing and nothing is left.'],
  [TIMES.cubes, 'Now cubes. One is 6 by 6 by 6 blocks, and the other is 8 by 8 by 8. Can they be rebuilt as one larger cube?'],
  [TIMES.gap, 'Nearly. They have 728 blocks, and a cube of 9 by 9 by 9 needs 729. One block is missing.'],
  [TIMES.over, 'Try 9 and 10. They fill a cube of 12, and this time one block is left over.'],
  [TIMES.grow, 'Try 135 and 138. This cube has room for over five million blocks, and again one is missing.'],
  [TIMES.back, 'Around 1637 Pierre de Fermat wrote that two cubes never make a cube, and that it fails for every higher power too.'],
  [TIMES.known, 'He was right. The first proof was published in 1995, by Andrew Wiles with help from Richard Taylor.'],
  [TIMES.rest, INVITE],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'A cube of 6 and a cube of 8, rebuilt as a cube of 9. One block is missing. Two cubes never make a cube exactly.';
export const LABEL = 'An old glass workshop in low sun, with a tall window and a bench. On a low stone plinth, in a thin brass frame, stands a cube of 9 by 9 by 9 places for glass blocks. '
  + 'It is built from the 216 honey-coloured blocks of a cube of 6 and the 512 blue blocks of a cube of 8. One place, at the top corner that faces us, is empty, and white sunlight falls through it to the floor. '
  + 'The rest of the light comes through the glass in colour. Arrow keys turn the cube and tilt the view. Enter describes one block after another. '
  + 'Sliders set the sizes of the two cubes. Buttons change between squares and cubes, go to the nearest misses, take the cube apart, and search every pair up to a limit.';

const num = (v: number | bigint) => v.toLocaleString('en');
const some = (v: number) => (v === 1 ? 'One' : num(v));
const mark = (p: Power) => (p === 3 ? '³' : '²');
const shape = (p: Power) => (p === 3 ? 'cube' : 'square');
const unit = (p: Power, n: number) => `${p === 3 ? 'block' : 'tile'}${n === 1 ? '' : 's'}`;

export function figures(a: number, b: number, p: Power): [string, string] {
  const { c, diff } = nearest(a, b, p);
  const off = Number(diff), e = mark(p);
  return [
    `${a}${e} + ${b}${e} = ${c}${e}${off === 0 ? '' : ` ${off < 0 ? '−' : '+'} ${num(Math.abs(off))}`}`,
    `${num(a ** p)} + ${num(b ** p)} = ${num(a ** p + b ** p)}, and ${c}${e} = ${num(c ** p)}`,
  ];
}
export function verdict({ a, b, c, p, missing, spare }: Packing): string {
  const over = spare[0] + spare[1];
  if (!missing && !over) return `It fits. The ${unit(p, 2)} of ${a} and ${b} make a ${shape(p)} of ${c}, exactly.`;
  if (missing) return `The closest ${shape(p)} is ${c}. ${some(missing)} ${unit(p, missing)} ${missing === 1 ? 'is' : 'are'} missing.`;
  return `They fill a ${shape(p)} of ${c}. ${some(over)} ${unit(p, over)} ${over === 1 ? 'is' : 'are'} left over.`;
}
export const WORKING = 'Laying the blocks…';

const where = (n: number, p: Power, i: number) => {
  const { x, y, z } = placeOf(i, n, p === 3 ? n : 1);
  return p === 3 ? `layer ${y + 1}, row ${n - z}, place ${x + 1}` : `row ${y + 1}, place ${x + 1}`;
};
/** Layers count from the bottom, rows from the front, places from the left */
export function blockSay(k: Packing, i: number): string {
  const first = k.cells[i] === FIRST, n = first ? k.a : k.b;
  const from = leaving(rankOf(k.cells, i), n, k.p);
  const was = where(n, k.p, from.x + n * (from.z + (k.p === 3 ? n : 1) * from.y));
  return `${first ? 'Honey, so it came from' : 'Blue, so it came from'} the ${shape(k.p)} of ${n}: ${was}. Here it is in ${where(k.c, k.p, i)}.`;
}
export const sourceSay = (k: Packing, second: boolean) => { const n = second ? k.b : k.a; return `The ${shape(k.p)} of ${n}: ${k.p === 3 ? `${n} × ${n} × ${n}` : `${n} × ${n}`} = ${num(n ** k.p)} ${unit(k.p, n ** k.p)}.`; };
export const gapSay = (k: Packing) => (k.missing === 1 ? 'The empty place. Nothing colours the sunlight here, so it comes through white.' : `One of the ${num(k.missing)} empty places.`);
export const spareSay = (k: Packing) => { const s = k.spare[0] + k.spare[1]; return `${some(s)} ${unit(k.p, s)} left over. A ${shape(k.p)} of ${k.c} is already full.`; };
export const SCALE_SAY = 'A cube of 12 for comparison. Its blocks are as large as the blocks of the great cube, and the ladder is thirty blocks high.';

export function searchSay(s: PairSearch, N: number, p: Power): string {
  const tried = `${num(s.pairs)} pairs up to ${num(N)} tried in exact arithmetic.`;
  if (p === 2) return `${tried} ${num(s.hitCount)} make a square exactly.`;
  return `${tried} None fits. ${num(s.missCount)} miss by ${s.closest}. That proves nothing about larger numbers.`;
}
export const SEARCHING = 'Trying every pair…';
export const FAILED = 'This browser could not do the work in the background. Try smaller numbers.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'Every block is one unit. The honey-coloured ones come from the first cube and the blue ones from the second. No two blocks have quite the same tone. The picture is drawn from a list with one entry for each place, so you could count them. For 6 and 8 that is 216 honey, 512 blue and one empty.'],
  ['Which cube it tries', 'The one whose number of blocks is closest. If there are too few blocks, the last places stay empty. If there are too many, the rest lie on the floor, and when they are more than 400 only 400 are drawn.'],
  ['Where the colours go', 'Any arrangement would do. This one keeps blocks of one colour together along the direction of the sun, so that the light comes out golden or blue and not grey. In cubes of more than 40 the two colours are finely mixed, in rings around the top corner. Tiles are laid as a square inside a border.'],
  ['The light', 'Each ray of sunlight is followed in a straight line through the blocks, and every block it crosses takes away some of its colour. The colour deepens more slowly than it would in real glass. The lines at the edges, the bubbles, the shimmer on the floor and the faint colour on the wall are drawn on, and the empty place is made brighter than it would be. The blocks bend the view a little, and the sunlight not at all. Sunlight that would pass beside the cube is left out. So is most of the light in the air before it reaches the glass.'],
  ['Large cubes', 'The cube of 172 is drawn from its full list of 5,088,448 places, and you see as far into it as the glass allows. It grows out of the corner of the cube before it, and its blocks do not fly in. In cubes of more than 15 a sample of the blocks flies, and the others appear as it lands. The glass is paler in larger cubes, and darker in tiles, to let light through. The small cube on the floor is a cube of 12 with blocks of the same size, and the ladder is thirty blocks high. The bench keeps the size of its blocks, so it shrinks as the cube grows.'],
  ['Misses without end', 'For every whole number t from 1 up, the cubes of 9t³ − 1 and 9t⁴ − 3t add up to one less than the cube of 9t⁴. With t = 1 these are 8, 6 and 9. Multiplying out shows that it always holds, so cubes that miss by one never run out.'],
  ['The search', 'It compares whole numbers and takes no roots. Only pairs whose nearest cube is larger than both count as near misses. However far it goes, it has tried finitely many pairs, so it cannot prove the theorem.'],
  ['The theorem', 'For any power above 2, two powers of positive whole numbers never add up to a third. Fermat wrote it in a margin, probably in the late 1630s. Leonhard Euler printed a proof for cubes in 1770. Andrew Wiles announced a proof for all powers in 1993, and a gap was found in it. He and Richard Taylor found a way round it in 1994, and both papers appeared in 1995.'],
];
