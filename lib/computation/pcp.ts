/**
 * Post's correspondence problem (Post, "A variant of a recursively unsolvable problem", Bulletin
 * of the AMS 52, 1946): given dominoes with a top and a bottom string, is there a non-empty sequence
 * (repeats allowed) whose tops and bottoms spell the same string? Undecidable in general, so any
 * search must give up somewhere. This one is breadth-first over the overhang (the part of the
 * longer side not yet matched), so it finds a shortest solution when there is one within its caps,
 * and it runs in chunks so a page can stay responsive.
 */

export interface Domino {
  top: string;
  bottom: string;
}

/** Parse "top/bottom" pairs separated by spaces, commas or new lines. */
export function parseDominoes(text: string): Domino[] {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) throw new Error('type some dominoes, like 1/111 10111/10 10/0');
  if (parts.length > 8) throw new Error('at most 8 dominoes');
  return parts.map((p) => {
    const m = /^([^/]*)\/([^/]*)$/.exec(p);
    if (!m) throw new Error(`“${p}” should look like top/bottom`);
    const top = m[1] === 'ε' ? '' : m[1];
    const bottom = m[2] === 'ε' ? '' : m[2];
    if (top.length > 12 || bottom.length > 12) throw new Error('keep each side to 12 symbols');
    if (!top && !bottom) throw new Error('a domino needs something on it');
    return { top, bottom };
  });
}

/** Do the dominoes in this order spell the same string top and bottom? */
export function checkSolution(dominoes: readonly Domino[], sequence: readonly number[]): boolean {
  if (sequence.length === 0) return false;
  const top = sequence.map((i) => dominoes[i].top).join('');
  const bottom = sequence.map((i) => dominoes[i].bottom).join('');
  return top === bottom;
}

/** The top and bottom strings spelled by a sequence. */
export function spell(dominoes: readonly Domino[], sequence: readonly number[]): { top: string; bottom: string } {
  return { top: sequence.map((i) => dominoes[i].top).join(''), bottom: sequence.map((i) => dominoes[i].bottom).join('') };
}

export interface PcpProgress {
  /** A shortest solution (indices into the dominoes), once found. */
  solution: number[] | null;
  /** Distinct overhangs reached so far. */
  explored: number;
  /** Length of the sequences being examined now. */
  depth: number;
  /** 'searching', 'solved', 'none' (proved: every branch died) or 'gave-up' (a cap was reached). */
  status: 'searching' | 'solved' | 'none' | 'gave-up';
}

/** Breadth-first PCP search that can be advanced a chunk at a time. */
export class PcpSearch {
  private keys = new Map<string, number>();
  private parent: number[] = [];
  private via: number[] = [];
  private depthOf: number[] = [];
  private states: string[] = [];
  private head = 0;
  private result: number[] | null = null;
  private capped = false;

  constructor(
    readonly dominoes: readonly Domino[],
    readonly maxStates = 400_000,
    readonly maxOverhang = 60,
  ) {
    // The root: nothing placed, no overhang. Children are the first dominoes.
    this.states.push('=');
    this.parent.push(-1);
    this.via.push(-1);
    this.depthOf.push(0);
  }

  /** Expand up to `budget` states; returns the progress. */
  advance(budget = 5000): PcpProgress {
    let work = 0;
    while (!this.result && this.head < this.states.length && work < budget) {
      const id = this.head++;
      work++;
      const state = this.states[id];
      const side = state[0];
      const over = state.slice(1);
      for (let i = 0; i < this.dominoes.length; i++) {
        const { top, bottom } = this.dominoes[i];
        // Add the domino: the side that was ahead gets its overhang plus its new piece.
        const next = side === 'T' ? matchOverhang(over + top, bottom) : side === 'B' ? matchOverhang(over + bottom, top, true) : matchOverhang(top, bottom);
        if (next === null) continue;
        if (next === '=') {
          this.parent.push(id);
          this.via.push(i);
          this.result = this.path(this.parent.length - 1);
          break;
        }
        if (next.length - 1 > this.maxOverhang) {
          this.capped = true;
          continue;
        }
        if (this.keys.has(next)) continue;
        if (this.states.length >= this.maxStates) {
          this.capped = true;
          continue;
        }
        this.keys.set(next, this.states.length);
        this.states.push(next);
        this.parent.push(id);
        this.via.push(i);
        this.depthOf.push(this.depthOf[id] + 1);
      }
    }
    return this.progress();
  }

  progress(): PcpProgress {
    const depth = this.head < this.depthOf.length ? this.depthOf[this.head] : this.depthOf[this.depthOf.length - 1] ?? 0;
    const status = this.result ? 'solved' : this.head < this.states.length ? 'searching' : this.capped ? 'gave-up' : 'none';
    return { solution: this.result, explored: this.states.length - 1, depth, status };
  }

  private path(node: number): number[] {
    const out: number[] = [];
    for (let k = node; k > 0 && this.via[k] >= 0; k = this.parent[k]) out.push(this.via[k]);
    return out.reverse();
  }
}

/**
 * Given the side that is ahead (`longer`) and the other side's new piece, return the new state:
 * 'T…' or 'B…' with the overhang, '=' for an exact match, or null if they disagree. When `swap`
 * is set, `longer` is the bottom.
 */
function matchOverhang(a: string, b: string, swap = false): string | null {
  // a: the top so far (or bottom if swap), b: the other side's addition.
  const n = Math.min(a.length, b.length);
  if (a.slice(0, n) !== b.slice(0, n)) return null;
  if (a.length === b.length) return '=';
  const aAhead = a.length > b.length;
  const rest = aAhead ? a.slice(n) : b.slice(n);
  const topAhead = swap ? !aAhead : aAhead;
  return (topAhead ? 'T' : 'B') + rest;
}

/** Run a search to the end (or its caps) in one go. */
export function solvePCP(dominoes: readonly Domino[], maxStates = 400_000, maxOverhang = 60): PcpProgress {
  const s = new PcpSearch(dominoes, maxStates, maxOverhang);
  let p = s.advance(Number.MAX_SAFE_INTEGER);
  while (p.status === 'searching') p = s.advance(Number.MAX_SAFE_INTEGER);
  return p;
}
