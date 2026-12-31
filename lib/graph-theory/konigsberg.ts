import { eulerWalk, linkDegrees, type Link } from './routes';

/** Königsberg as Euler knew it, and walks that never cross a bridge twice. Land and names as in the Paths and Cycles lesson. */

export const LANDS = ['the north bank', 'the south bank', 'Kneiphof', 'Lomse'] as const;

export const BRIDGES: readonly { name: string; ends: Link }[] = [
  { name: 'Shopkeeper', ends: [0, 2] },
  { name: 'Blacksmith', ends: [0, 2] },
  { name: 'Green', ends: [1, 2] },
  { name: 'Giblets', ends: [1, 2] },
  { name: 'Wooden', ends: [0, 3] },
  { name: 'High', ends: [1, 3] },
  { name: 'Honey', ends: [2, 3] },
];

/** A walk so far: the land it began on, and the bridges crossed, in order */
export interface Walk {
  start: number;
  crossed: readonly number[];
}

/** Two walks that cross six bridges and are then stuck, each with a different bridge left over */
export const STUCK_WALKS: readonly Walk[] = [
  { start: 3, crossed: [6, 1, 4, 5, 2, 3] },
  { start: 0, crossed: [0, 1, 4, 6, 2, 3] },
];

const across = ([a, b]: Link, from: number) => (from === a ? b : a);

/** The land where a walk stands now */
export function standing(links: readonly Link[], { start, crossed }: Walk): number {
  return crossed.reduce((land, k) => across(links[k], land), start);
}

/** The bridges a walk can still cross from where it stands. When there are none, it is stuck or finished. */
export function openBridges(links: readonly Link[], walk: Walk): number[] {
  const land = standing(links, walk);
  return links.flatMap((ends, k) => (ends.includes(land) && !walk.crossed.includes(k) ? [k] : []));
}

/** The lands with an odd number of bridges */
export function oddLands(links: readonly Link[]): number[] {
  return linkDegrees(LANDS.length, links).flatMap((d, land) => (d % 2 ? [land] : []));
}

/** The bridges that finish a walk so that each is crossed once, or null if from here that cannot be done */
export function finish(links: readonly Link[], walk: Walk): number[] | null {
  const left = links.flatMap((_, k) => (walk.crossed.includes(k) ? [] : [k]));
  if (!left.length) return [];
  const way = eulerWalk(LANDS.length, left.map((k) => links[k]), standing(links, walk));
  return way && way.links.map((k) => left[k]);
}

/** Wander over uncrossed bridges, each picked by chance, until none is left at hand */
export function wander(links: readonly Link[], start: number, random: () => number): Walk {
  const crossed: number[] = [];
  for (;;) {
    const open = openBridges(links, { start, crossed });
    if (!open.length) return { start, crossed };
    crossed.push(open[Math.floor(random() * open.length)]);
  }
}
