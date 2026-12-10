/**
 * Arcs of a diagram: the pieces of the curve you can draw without lifting the pen, running from one
 * undercrossing to the next. Each arc is one generator of the Wirtinger presentation and one colour
 * in a Fox colouring.
 */
import { type Diagram, overInPos } from './diagram';

export interface Arcs {
  /** Arc index of each edge label. */
  arcOf: Map<number, number>;
  count: number;
  /** For each crossing: [over arc, incoming under arc, outgoing under arc]. */
  roles: [number, number, number][];
}

export function arcsOf(d: Diagram): Arcs {
  const labels = [...new Set(d.x.flat())].sort((a, b) => a - b);
  const parent = new Map<number, number>(labels.map((e) => [e, e]));
  const find = (e: number): number => {
    let r = e;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(e, r);
    return r;
  };
  d.x.forEach((q, i) => {
    const o = overInPos(d.sign[i]);
    parent.set(find(q[o]), find(q[(o + 2) % 4]));
  });
  // Number arcs in order of their first edge label, so arc numbers follow the knot round.
  const index = new Map<number, number>();
  const arcOf = new Map<number, number>();
  for (const e of labels) {
    const r = find(e);
    if (!index.has(r)) index.set(r, index.size);
    arcOf.set(e, index.get(r)!);
  }
  const roles = d.x.map((q, i) => [arcOf.get(q[overInPos(d.sign[i])])!, arcOf.get(q[0])!, arcOf.get(q[2])!] as [number, number, number]);
  return { arcOf, count: index.size, roles };
}
