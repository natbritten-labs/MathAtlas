/**
 * Gridworlds: the workhorse MDP of the module.
 *
 * Every cell is a state (index y · width + x, y = 0 at the top). Walls are
 * never entered; goals and pits are terminal. Actions are up, right, down,
 * left. With probability 1 − slip the agent moves as intended; otherwise it
 * slips to one of the two perpendicular directions (slip / 2 each). Bumping a
 * wall or the edge leaves it in place. The reward is earned on arrival: the
 * goal's reward, the pit's reward, or the per-step reward otherwise.
 */

import type { Outcome, TabularMDP } from './mdp';

export type Cell = 'floor' | 'wall' | 'pit' | 'goal' | 'start';

export const ACTIONS = ['up', 'right', 'down', 'left'] as const;
/** [dx, dy] for each action; y grows downward. */
export const DELTAS: readonly [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** Arrow glyphs for each action. */
export const ARROWS = ['↑', '→', '↓', '←'] as const;

export interface GridSpec {
  width: number;
  height: number;
  /** Row-major, length width · height. */
  cells: Cell[];
  /** Probability of slipping sideways, in [0, 1). */
  slip: number;
  /** Reward for an ordinary move (usually 0 or slightly negative). */
  stepReward: number;
  /** Reward for entering a goal; overridden per cell by `cellRewards`. */
  goalReward: number;
  /** Reward for entering a pit; overridden per cell by `cellRewards`. */
  pitReward: number;
  /** Optional per-cell arrival reward overrides (index → reward). */
  cellRewards?: Record<number, number>;
}

export interface GridMDP extends TabularMDP {
  spec: GridSpec;
}

const CHAR_TO_CELL: Record<string, Cell> = {
  '.': 'floor',
  ' ': 'floor',
  '#': 'wall',
  P: 'pit',
  X: 'pit',
  G: 'goal',
  S: 'start',
};

/**
 * Parse a picture of a grid: `.` floor, `#` wall, `P` or `X` pit, `G` goal, `S` start.
 * All rows must have the same length.
 */
export function parseGrid(rows: string[], options: Partial<Omit<GridSpec, 'width' | 'height' | 'cells'>> = {}): GridSpec {
  const height = rows.length;
  const width = rows[0].length;
  const cells: Cell[] = [];
  for (const row of rows) {
    if (row.length !== width) throw new Error('parseGrid: ragged rows');
    for (const ch of row) {
      const c = CHAR_TO_CELL[ch];
      if (!c) throw new Error(`parseGrid: unknown cell '${ch}'`);
      cells.push(c);
    }
  }
  return {
    width,
    height,
    cells,
    slip: options.slip ?? 0,
    stepReward: options.stepReward ?? 0,
    goalReward: options.goalReward ?? 1,
    pitReward: options.pitReward ?? -1,
    cellRewards: options.cellRewards,
  };
}

export function cellIndex(spec: Pick<GridSpec, 'width'>, x: number, y: number): number {
  return y * spec.width + x;
}

export function cellXY(spec: Pick<GridSpec, 'width'>, s: number): [number, number] {
  return [s % spec.width, Math.floor(s / spec.width)];
}

export function isTerminalCell(c: Cell): boolean {
  return c === 'goal' || c === 'pit';
}

/** Where a deterministic move in direction `a` from state s lands (walls and edges block). */
export function moveFrom(spec: GridSpec, s: number, a: number): number {
  const [x, y] = cellXY(spec, s);
  const [dx, dy] = DELTAS[a];
  const nx = x + dx;
  const ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= spec.width || ny >= spec.height) return s;
  const n = cellIndex(spec, nx, ny);
  return spec.cells[n] === 'wall' ? s : n;
}

export function arrivalReward(spec: GridSpec, s: number): number {
  if (spec.cellRewards && s in spec.cellRewards) return spec.cellRewards[s];
  const c = spec.cells[s];
  if (c === 'goal') return spec.goalReward;
  if (c === 'pit') return spec.pitReward;
  return spec.stepReward;
}

/** Build the MDP for a grid spec. */
export function buildGridMDP(spec: GridSpec): GridMDP {
  const nStates = spec.width * spec.height;
  const terminal = spec.cells.map(isTerminalCell);
  const outcomes: Outcome[][][] = [];
  for (let s = 0; s < nStates; s++) {
    const perAction: Outcome[][] = [];
    for (let a = 0; a < 4; a++) {
      if (terminal[s] || spec.cells[s] === 'wall') {
        perAction.push([{ p: 1, next: s, reward: 0, done: true }]);
        continue;
      }
      const dirs: [number, number][] =
        spec.slip > 0
          ? [
              [a, 1 - spec.slip],
              [(a + 1) % 4, spec.slip / 2],
              [(a + 3) % 4, spec.slip / 2],
            ]
          : [[a, 1]];
      const merged = new Map<number, number>();
      for (const [dir, p] of dirs) {
        const n = moveFrom(spec, s, dir);
        merged.set(n, (merged.get(n) ?? 0) + p);
      }
      const outs: Outcome[] = [];
      for (const [n, p] of merged) outs.push({ p, next: n, reward: arrivalReward(spec, n), done: terminal[n] });
      perAction.push(outs);
    }
    outcomes.push(perAction);
  }
  let start = spec.cells.indexOf('start');
  if (start < 0) start = spec.cells.findIndex((c) => c === 'floor');
  return { nStates, nActions: 4, outcomes, terminal, start, spec };
}

/** Change one cell, returning a new spec (specs are treated as immutable). */
export function withCell(spec: GridSpec, s: number, cell: Cell): GridSpec {
  const cells = [...spec.cells];
  if (cell === 'start') {
    const old = cells.indexOf('start');
    if (old >= 0) cells[old] = 'floor';
  }
  cells[s] = cell;
  return { ...spec, cells };
}

/** Classic presets used across lessons. */
export const GRID_PRESETS = {
  /** Russell & Norvig's 4×3 world: a goal (+1) and a pit (−1) beside it, one wall. */
  classic: ['...G', '.#.P', 'S...'],
  /** Sutton & Barto's cliff walking world (Example 6.6): 4 × 12, the bottom row between S and G is a cliff. */
  cliff: ['............', '............', '............', 'SPPPPPPPPPPG'],
  /** A small maze. */
  maze: ['S..#......', '.#.#.####.', '.#...#....', '.####.#.#.', '......#.#G'],
  /** Bridge: a short route along a row of pits and a long safe route around. */
  bridge: ['#########', '#.......#', '#.#####.#', '#S.....G#', '#PPPPPPP#'],
} satisfies Record<string, string[]>;
