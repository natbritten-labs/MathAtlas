import { holes, type Vessel } from '@/lib/topology/porcelain';

/** Seconds into the opening */
export const MELT_AT = 6;
export const LOOPS_AT = 18.5;
export const BACK_AT = 24.5;
export const ALL_AT = 28.5;
export const HINT_AT = 36;
export const HINT = 'Tap a piece to soften it, or to bring it back. Drag to turn it.';
export const OPENING: [number, string][] = [
  [0.8, 'A porcelain cup, with a gold thread tied through its handle.'],
  [MELT_AT, 'Now let the clay go soft. It may stretch and bend, but it may not tear or join.'],
  [13.4, 'The cup is a ring. Its hollow was only a dent, but the hole in its handle is still there.'],
  [LOOPS_AT, 'A loop with no hole behind it can shrink to a point. The thread through the hole cannot, unless the ring is cut.'],
  [BACK_AT + 1.5, 'Soften a whole collection, and only a few shapes are left. What tells them apart is how many holes they have.'],
  [HINT_AT, HINT],
];

const NUMBER = ['no', 'one', 'two', 'three'];
const FORM = ['a ball', 'a ring', 'a ring with two holes', 'a ring with three holes'];

/** What is said when a piece softens */
export function softens(v: Vessel): string {
  const n = holes(v);
  if (!n) return `The ${v.name} has no hole. Its hollow is only a dent, so it softens to a ball.`;
  if (!v.wall) return `The ${v.name} has ${NUMBER[n]} holes, and it keeps them: it softens to ${FORM[n]}.`;
  const where = n === 1 ? 'through its handle' : 'one through each handle';
  return `The ${v.name} has ${NUMBER[n]} ${n === 1 ? 'hole' : 'holes'}, ${where}. It softens to ${FORM[n]}.`;
}
/** And when a simple form becomes a vessel again */
export function returns(was: Vessel, now: Vessel): string {
  const n = holes(now);
  const same = was === now;
  if (!n) return same ? `No hole, so it can be a ${now.name} again.` : `No hole, so the same ball can just as well be a ${now.name}.`;
  const count = `${NUMBER[n][0].toUpperCase()}${NUMBER[n].slice(1)} ${n === 1 ? 'hole' : 'holes'}`;
  return same ? `${count}, so it can be a ${now.name} again.` : `${count}, so the same clay can just as well be a ${now.name}.`;
}
