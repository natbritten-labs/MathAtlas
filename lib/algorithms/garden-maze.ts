/**
 * The round hedge maze that opens the module. Its places are a pavilion in the middle and rings of
 * cells round it. Every gap that could join two neighbouring places gets a random number, and
 * Kruskal's algorithm keeps the minimum spanning tree of them open; a hedge stands in each of the
 * others. Then a few hedges are taken out, so that there are several routes. Searches of the maze
 * are Dijkstra's algorithm, stopped when it settles the goal. When every step costs the same, that
 * is the order of a breadth-first search.
 */
import type { Edge } from './core/graph';
import { kruskal } from './core/mst';
import { dijkstra } from './core/paths';
import { seededRng } from './core/random';

/** Cells in each ring, from the inside out. Where the number doubles, a cell has two outer neighbours. */
export const RING_CELLS = [12, 24, 24, 24, 48, 48, 48, 48] as const;
export const HUB_RADIUS = 3.2;
export const RING_WIDTH = 1.3;
export const MAZE_RADIUS = HUB_RADIUS + RING_CELLS.length * RING_WIDTH;
/** The pavilion */
export const HUB = 0;
/** Wading half way in or out of a flooded place, against walking it: how many times as slow */
export const WADING = 5;

interface Place {
  /** −1 for the pavilion */
  ring: number;
  radius: number;
  angle: number;
  x: number;
  z: number;
}

/** Where a hedge stands when the gap is closed: part of a circle round the middle, or of a spoke */
export type Hedge =
  | { kind: 'arc'; radius: number; from: number; to: number }
  | { kind: 'spoke'; angle: number; from: number; to: number };

const TURN = 2 * Math.PI;
const RING_START = RING_CELLS.map((_, ring) => 1 + RING_CELLS.slice(0, ring).reduce((a, b) => a + b, 0));

function layOut() {
  const places: Place[] = [{ ring: -1, radius: 0, angle: 0, x: 0, z: 0 }];
  const gaps: { u: number; v: number; hedge: Hedge }[] = [];
  RING_CELLS.forEach((n, ring) => {
    const inner = HUB_RADIUS + ring * RING_WIDTH;
    const radius = inner + RING_WIDTH / 2;
    const below = ring ? RING_CELLS[ring - 1] : 1;
    for (let i = 0; i < n; i++) {
      const angle = ((i + 0.5) / n) * TURN;
      const me = RING_START[ring] + i;
      places.push({ ring, radius, angle, x: radius * Math.cos(angle), z: radius * Math.sin(angle) });
      gaps.push({
        u: ring ? RING_START[ring - 1] + Math.floor((i * below) / n) : HUB, v: me,
        hedge: { kind: 'arc', radius: inner, from: (i / n) * TURN, to: ((i + 1) / n) * TURN },
      });
      gaps.push({
        u: me, v: RING_START[ring] + ((i + 1) % n),
        hedge: { kind: 'spoke', angle: ((i + 1) / n) * TURN, from: inner, to: inner + RING_WIDTH },
      });
    }
  });
  return { places, gaps };
}

const { places, gaps } = layOut();
/** The same places and possible gaps in every garden */
export const PLACES: readonly Place[] = places;
export const GAPS: readonly { u: number; v: number; hedge: Hedge }[] = gaps;

interface Garden {
  /** Every possible gap, with its random number */
  edges: Edge[];
  /** Gaps Kruskal's algorithm looked at, in order, and whether it left each one open */
  steps: { edge: number; accepted: boolean }[];
  /** Hedges taken out afterwards */
  extra: number[];
  open: boolean[];
}

/** A garden from a seed. `loops` is the share of the remaining hedges that is taken out. */
export function growGarden(seed: number, loops = 0.1): Garden {
  const rng = seededRng(seed);
  const edges = GAPS.map(({ u, v }) => ({ u, v, w: rng() }));
  const { steps, tree } = kruskal(PLACES.length, edges);
  const open = new Array<boolean>(edges.length).fill(false);
  for (const k of tree) open[k] = true;
  // The pavilion keeps the few ways in that the tree gave it
  const extra = edges.flatMap((e, k) => (!open[k] && e.u !== HUB && rng() < loops ? [k] : []));
  for (const k of extra) open[k] = true;
  return { edges, steps, extra, open };
}

/** Low ground that fills with water: everything near a few random spots */
export function floodedPlaces(seed: number, pools = 6, reach = 3.1): boolean[] {
  const rng = seededRng(seed);
  const wet = PLACES.map(() => false);
  for (let k = 0; k < pools; k++) {
    const angle = ((k + rng()) / pools) * TURN;
    const radius = HUB_RADIUS + 2 + rng() * (MAZE_RADIUS - HUB_RADIUS - 3);
    const [x, z] = [radius * Math.cos(angle), radius * Math.sin(angle)];
    PLACES.forEach((p, i) => { if (i !== HUB && Math.hypot(p.x - x, p.z - z) < reach) wet[i] = true; });
  }
  return wet;
}

/** The paths of a garden as a graph. A step is half in each of the two places it joins. */
export function paths(garden: Garden, wet?: readonly boolean[]): Edge[] {
  const cost = (i: number) => (wet?.[i] ? WADING : 1);
  return garden.edges.flatMap(({ u, v }, k) => (garden.open[k] ? [{ u, v, w: (cost(u) + cost(v)) / 2 }] : []));
}

export interface Search {
  start: number;
  goal: number;
  /** Places in the order they were settled, from the start to the goal */
  order: number[];
  /** Cost of the best route to each settled place, in dry steps */
  dist: number[];
  parent: number[];
  /** The best route, from start to goal */
  route: number[];
  /**
   * When to light each place, in the same units as `dist` and in the order of settling. Places at the
   * same distance take turns before the next distance begins. Infinity for a place never reached.
   */
  litAt: number[];
}

export function search(edges: readonly Edge[], start: number, goal: number): Search {
  const { dist, parent, settled } = dijkstra(PLACES.length, edges, start);
  const order = settled.slice(0, settled.indexOf(goal) + 1);
  const litAt = PLACES.map(() => Infinity);
  for (let i = 0; i < order.length;) {
    let j = i;
    while (j < order.length && dist[order[j]] === dist[order[i]]) j++;
    const room = j < order.length ? dist[order[j]] - dist[order[i]] : 1;
    for (let k = i; k < j; k++) litAt[order[k]] = dist[order[i]] + (0.7 * room * (k - i)) / (j - i);
    i = j;
  }
  const route = [goal];
  while (route[route.length - 1] !== start) route.push(parent[route[route.length - 1]]);
  return { start, goal, order, dist, parent, route: route.reverse(), litAt };
}
