import type { Cloud } from '@/lib/tda/clouds';
import type { Pool } from '@/lib/tda/lilies';

/** When each part of the opening begins, in seconds */
export const TIMES = { grow: 7, chance: 13.5, great: 20.5, close: 28, record: 34.5, back: 38.5, over: 45 };

export const INVITE = 'Drag sideways to grow or shrink the pads. Tap a pool to hear about it, or open water to plant a bud.';

export const OPENING: [number, string][] = [
  [0.5, 'Measurements often come as a scatter of points. Here each point is a bud on a pond. What shape do they make together?'],
  [TIMES.grow, 'To find out, grow a lily pad round every bud, all at the same speed. Pads that touch join into a raft.'],
  [TIMES.chance, 'Where a raft closes into a ring, it holds a pool of open water. The first pools are tiny gaps left by chance, and they soon fill.'],
  [TIMES.great, 'Now five great pools open, one after another. The buds were lying along five rings that touch.'],
  [TIMES.close, 'Let the pads grow on, and the great pools close too. The largest closes last.'],
  [TIMES.record, 'Each pool leaves a bar that is as long as its life. Short bars are usually chance. Long ones are good evidence of a shape.'],
  [TIMES.back, 'This is persistent homology. Biologists use it to look for loops in measurements of single cells, such as the cycle of cell division.'],
  [TIMES.over, INVITE],
];

/** One unit of the garden is half a metre, so a radius of r makes a pad this many centimetres across */
export const across = (r: number) => Math.round(r * 100);
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export const counts = (rafts: number, pools: number) => `${many(rafts, 'raft')}, ${many(pools, 'pool')}`;
export const padsSay = (r: number) => `Pads ${across(r)} cm across`;

/** Pools that live longer than this, in units of the garden, get a flower and a coloured bar */
export const LONG = 0.28;
/** In 19 of 20 gardens of 96 buds scattered by chance, no pool lives longer than this */
const RARE = 0.58;

export function tellPool({ birth, death }: Pool, again: boolean): string {
  const span = death - birth;
  const life = span > RARE ? 'A long life like that is good evidence of a ring.' : span > LONG ? 'That is a middling life, and chance alone can sometimes do as well.' : 'A life that short is usually chance.';
  return `This pool opens at pads of ${across(birth)} cm and closes at ${across(death)} cm. ${life}${again ? ' Tap again to plant a bud here.' : ''}`;
}
export const tellRaft = (size: number, total: number) => (size === 1 ? 'This pad touches no other yet. It counts as a raft by itself.' : size === total ? `All ${total} pads have joined into one raft.` : `This raft is made of ${size} of the ${total} pads.`);
export const planted = (rafts: number, pools: number) => `A new bud, and everything is worked out afresh: ${counts(rafts, pools)}.`;
export const FULL = 'The pond is full. Choose a cloud to plant it again.';
export const MOVED = 'The bars are worked out again as the bud moves. A small move changes them only a little.';

const CLOUD_WORDS: Record<Cloud, [button: string, about: string]> = {
  rings: ['Five rings', 'Buds planted along five rings that touch, with a few strays. Look for five long bars.'],
  ring: ['One ring', 'Buds planted along one ring, with a few strays. Look for one long bar.'],
  eight: ['Eight', 'Buds planted along a figure of eight, which goes round two pools. Look for two long bars.'],
  spiral: ['Spiral', 'A spiral does not close, so it holds no pool of its own. Pools open only once its arms touch, and no bar stands far out from the rest.'],
  chance: ['Chance', 'Buds scattered by chance alone. Pools open here too, and a few last a while, but no bar stands far out from the rest.'],
};
export const buttonOf = (cloud: Cloud) => CLOUD_WORDS[cloud][0];
export const aboutCloud = (cloud: Cloud) => CLOUD_WORDS[cloud][1];
export const NOISE = 'Noise shakes the buds off the shape they were planted along. Watch which bars stay long.';
