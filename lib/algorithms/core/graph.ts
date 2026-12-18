/**
 * Graphs and grids, and the searches that explore them. A grid is a w × h board whose cells cost
 * something to enter (0 marks a wall); it is a graph whose edges join neighbouring open cells.
 * Breadth-first and depth-first search return when each cell was found and when it was expanded,
 * so a demo can redraw the visited set and the frontier at any step. Also connected components,
 * random sites for percolation, mazes, and topological sorting with Kahn's algorithm.
 */
import { seededRng, shuffled } from './random';

export interface Grid {
  w: number;
  h: number;
  /** Cost of entering each cell, row by row; 0 is a wall. */
  cost: number[];
}

export function emptyGrid(w: number, h: number, cost = 1): Grid {
  return { w, h, cost: new Array<number>(w * h).fill(cost) };
}

/** Open neighbours of cell i, in the order up, right, down, left. */
export function gridNeighbours(g: Grid, i: number): number[] {
  const x = i % g.w;
  const y = (i - x) / g.w;
  const out: number[] = [];
  if (y > 0 && g.cost[i - g.w] > 0) out.push(i - g.w);
  if (x < g.w - 1 && g.cost[i + 1] > 0) out.push(i + 1);
  if (y < g.h - 1 && g.cost[i + g.w] > 0) out.push(i + g.w);
  if (x > 0 && g.cost[i - 1] > 0) out.push(i - 1);
  return out;
}

export interface SearchTrace {
  /** Cells in the order they were expanded. */
  order: number[];
  /** Index of the expansion that first put each cell on the frontier (−1 for the start, Infinity if never). */
  foundAt: number[];
  /** Index at which each cell was expanded (Infinity if never). */
  expandedAt: number[];
  parent: number[];
  /** Number of moves from the start along the tree found. */
  depth: number[];
  /** Path from start to goal along parents, or [] if the goal was not reached. */
  path: number[];
  /** Largest frontier seen. */
  maxFrontier: number;
}

/**
 * Breadth-first (a queue) or depth-first (a stack) search from `start`, stopping when `goal` is
 * expanded (pass −1 to explore everything reachable).
 */
export function searchGrid(g: Grid, start: number, goal: number, mode: 'bfs' | 'dfs'): SearchTrace {
  const N = g.w * g.h;
  const foundAt = new Array<number>(N).fill(Infinity);
  const expandedAt = new Array<number>(N).fill(Infinity);
  const parent = new Array<number>(N).fill(-1);
  const depth = new Array<number>(N).fill(-1);
  const order: number[] = [];
  let maxFrontier = 0;
  if (start < 0 || start >= N || g.cost[start] === 0) return { order, foundAt, expandedAt, parent, depth, path: [], maxFrontier };
  foundAt[start] = -1;
  depth[start] = 0;
  const frontier: number[] = [start];
  let head = 0;
  while (head < frontier.length) {
    maxFrontier = Math.max(maxFrontier, frontier.length - head);
    const cell = mode === 'bfs' ? frontier[head++] : frontier.pop()!;
    if (expandedAt[cell] !== Infinity) continue;
    const step = order.length;
    expandedAt[cell] = step;
    order.push(cell);
    if (cell === goal) break;
    const next = gridNeighbours(g, cell);
    // The stack pops the last pushed, so push in reverse to try up, right, down, left in that order.
    if (mode === 'dfs') next.reverse();
    for (const nb of next) {
      if (expandedAt[nb] !== Infinity) continue;
      if (mode === 'bfs') {
        if (foundAt[nb] !== Infinity) continue;
        foundAt[nb] = step;
        parent[nb] = cell;
        depth[nb] = depth[cell] + 1;
        frontier.push(nb);
      } else {
        // Depth-first: the latest discovery wins, so the tree follows the path actually walked.
        if (foundAt[nb] === Infinity) foundAt[nb] = step;
        parent[nb] = cell;
        depth[nb] = depth[cell] + 1;
        frontier.push(nb);
      }
    }
  }
  return { order, foundAt, expandedAt, parent, depth, path: pathTo(parent, start, goal, expandedAt), maxFrontier };
}

function pathTo(parent: readonly number[], start: number, goal: number, expandedAt: readonly number[]): number[] {
  if (goal < 0 || goal >= parent.length || expandedAt[goal] === Infinity) return [];
  const path = [goal];
  let c = goal;
  while (c !== start && parent[c] >= 0 && path.length <= parent.length) {
    c = parent[c];
    path.push(c);
  }
  return path.reverse();
}

/** What a search looks like after `k` expansions: the visited and frontier cells. */
export function searchSnapshot(trace: SearchTrace, k: number): { visited: Set<number>; frontier: Set<number> } {
  const visited = new Set<number>();
  const frontier = new Set<number>();
  for (let i = 0; i < trace.foundAt.length; i++) {
    if (trace.expandedAt[i] < k) visited.add(i);
    else if (trace.foundAt[i] < k) frontier.add(i);
  }
  return { visited, frontier };
}

/** Label the connected components of open cells; −1 for walls. Sizes are indexed by label. */
export function gridComponents(g: Grid): { label: number[]; sizes: number[] } {
  const label = new Array<number>(g.w * g.h).fill(-1);
  const sizes: number[] = [];
  for (let s = 0; s < label.length; s++) {
    if (g.cost[s] === 0 || label[s] >= 0) continue;
    const id = sizes.length;
    let size = 0;
    const queue = [s];
    label[s] = id;
    while (queue.length) {
      const c = queue.pop()!;
      size++;
      for (const nb of gridNeighbours(g, c)) {
        if (label[nb] < 0) {
          label[nb] = id;
          queue.push(nb);
        }
      }
    }
    sizes.push(size);
  }
  return { label, sizes };
}

/** A grid where each cell is open with probability p. */
export function randomSites(w: number, h: number, p: number, seed: number): Grid {
  const rng = seededRng(seed);
  return { w, h, cost: Array.from({ length: w * h }, () => (rng() < p ? 1 : 0)) };
}

/** Does some component touch both the top row and the bottom row? */
export function percolates(g: Grid, label: readonly number[]): boolean {
  const top = new Set<number>();
  for (let x = 0; x < g.w; x++) if (label[x] >= 0) top.add(label[x]);
  for (let x = 0; x < g.w; x++) if (top.has(label[(g.h - 1) * g.w + x])) return true;
  return false;
}

/**
 * A maze on a (2·cw + 1) × (2·ch + 1) grid carved by randomised depth-first search, so every two
 * open cells are joined by exactly one path. `loops` (0–1) knocks out that fraction of the
 * remaining inner walls between corridors, adding cycles.
 */
export function makeMaze(cw: number, ch: number, seed: number, loops = 0): Grid {
  const w = 2 * cw + 1;
  const h = 2 * ch + 1;
  const g: Grid = { w, h, cost: new Array<number>(w * h).fill(0) };
  const rng = seededRng(seed);
  const cell = (cx: number, cy: number) => (2 * cy + 1) * w + (2 * cx + 1);
  const seen = new Array<boolean>(cw * ch).fill(false);
  const stack: [number, number][] = [[0, 0]];
  seen[0] = true;
  g.cost[cell(0, 0)] = 1;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = shuffled(
      [
        [cx, cy - 1],
        [cx + 1, cy],
        [cx, cy + 1],
        [cx - 1, cy],
      ].filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen[y * cw + x]),
      rng,
    );
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nx, ny] = options[0];
    seen[ny * cw + nx] = true;
    g.cost[cell(nx, ny)] = 1;
    g.cost[(cy + ny + 1) * w + (cx + nx + 1)] = 1;
    stack.push([nx, ny]);
  }
  if (loops > 0) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (g.cost[i] !== 0) continue;
        const horizontal = x % 2 === 0 && y % 2 === 1;
        const vertical = x % 2 === 1 && y % 2 === 0;
        if ((horizontal || vertical) && rng() < loops) g.cost[i] = 1;
      }
    }
  }
  return g;
}

export interface Edge {
  u: number;
  v: number;
  w: number;
}

/** Adjacency lists for n nodes; undirected edges appear in both lists. */
export function adjacency(n: number, edges: readonly Edge[], directed: boolean): { to: number; w: number; edge: number }[][] {
  const adj: { to: number; w: number; edge: number }[][] = Array.from({ length: n }, () => []);
  edges.forEach((e, k) => {
    adj[e.u].push({ to: e.v, w: e.w, edge: k });
    if (!directed) adj[e.v].push({ to: e.u, w: e.w, edge: k });
  });
  return adj;
}

export interface KahnStep {
  /** The node taken from the ready list. */
  take: number;
  /** Ready nodes (in-degree 0, not yet taken) after taking it. */
  ready: number[];
  /** Remaining in-degree of every node after taking it. */
  indegree: number[];
}

/**
 * Kahn's algorithm (1962): repeatedly take a node with no remaining prerequisites. Ties go to the
 * smallest index, so the order is deterministic. If a cycle blocks it, `stuck` lists the nodes left.
 */
export function topologicalSort(n: number, edges: readonly { u: number; v: number }[]): { order: number[]; steps: KahnStep[]; stuck: number[] } {
  const indegree = new Array<number>(n).fill(0);
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const { u, v } of edges) {
    out[u].push(v);
    indegree[v]++;
  }
  const ready = new Set<number>();
  for (let i = 0; i < n; i++) if (indegree[i] === 0) ready.add(i);
  const order: number[] = [];
  const steps: KahnStep[] = [];
  while (ready.size) {
    const take = Math.min(...ready);
    ready.delete(take);
    order.push(take);
    for (const v of out[take]) if (--indegree[v] === 0) ready.add(v);
    steps.push({ take, ready: [...ready].sort((a, b) => a - b), indegree: indegree.slice() });
  }
  const done = new Set(order);
  return { order, steps, stuck: Array.from({ length: n }, (_, i) => i).filter((i) => !done.has(i)) };
}

/** A directed cycle among the nodes, if there is one (found by depth-first search). */
export function findCycle(n: number, edges: readonly { u: number; v: number }[]): number[] | null {
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const { u, v } of edges) out[u].push(v);
  const colour = new Array<number>(n).fill(0);
  const parent = new Array<number>(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (colour[s]) continue;
    const stack: [number, number][] = [[s, 0]];
    colour[s] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const [u, k] = top;
      if (k < out[u].length) {
        top[1]++;
        const v = out[u][k];
        if (colour[v] === 1) {
          const cycle = [v];
          for (let c = u; c !== v && c >= 0; c = parent[c]) cycle.push(c);
          return cycle.reverse();
        }
        if (colour[v] === 0) {
          colour[v] = 1;
          parent[v] = u;
          stack.push([v, 0]);
        }
      } else {
        colour[u] = 2;
        stack.pop();
      }
    }
  }
  return null;
}
