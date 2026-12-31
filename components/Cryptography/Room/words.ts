import type { Name } from './pictures';

/** Seconds into the opening at which things happen */
export const CUE = { back: 6.4, second: 14.2, close: 19, line: 21.6, out: 28.2, home: 31.6, swap: 34, hand: 47 } as const;
export const INVITE = 'Drag to slide the front screen out of line. Tap the wall to look at one dot, or choose another picture.';
export const OPENING: [number, string][] = [
  [0.4, 'This is a sheet of brass with the sun behind it. Coin tosses decided where the holes go.'],
  [CUE.back + 0.6, 'The whole screen has thousands of holes, and they throw thousands of spots of light. There is no picture in them to find.'],
  [CUE.second, 'A second screen slides in front. By itself it looks just as random as the first.'],
  [CUE.line + 0.4, 'When the two line up, light gets through only where both have a hole. On the wall, a bird appears.'],
  [CUE.out, 'Move one screen by the width of two holes and the bird is gone. Move it back, and it returns.'],
  [CUE.swap + 0.4, 'Now only the second screen is exchanged. The first has not moved, and together they show the moon.'],
  [CUE.swap + 7, 'The first screen could have hidden any picture at all. Whoever has just one of the two has learnt nothing about it.'],
  [CUE.hand, INVITE],
];

const THINGS: Record<Name, string> = { bird: 'a bird', moon: 'the moon', tree: 'a tree', key: 'a key' };
/** `returned`: the first screen had been taken away, to lay two second screens together */
export const swapped = (name: Name, returned: boolean) => (returned
  ? `The first screen is back in its place. With this second screen, it shows ${THINGS[name]}.`
  : `The first screen is the same as before. Only the second was exchanged, and together they show ${THINGS[name]}.`);
export const DRAWING = 'Draw on the wall with your finger or the mouse. The second screen is pierced again as you go, and the first stays as it is.';
export const DRAWN = 'Your picture is in neither screen alone. It takes both.';
export const REUSED = 'These are the second screens for the bird and the key, both made for the same first screen. Without it, they give both pictures away. Use a first screen only once.';

export function dotLine(first: number, second: number): string {
  return first === second
    ? 'For this dot, both screens have their two holes in the same places, so half of the light gets through.'
    : 'For this dot, the holes of one screen are where the other has metal, so no light gets through.';
}

export const outOfLine = (cells: number) => {
  const off = Math.abs(cells);
  if (off < 0.05) return 'In line';
  return off > 60 ? '' : `${off.toFixed(1)} holes out of line`;
};
