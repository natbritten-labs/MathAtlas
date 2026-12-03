/**
 * Edit distance (Levenshtein) and longest common subsequence by dynamic
 * programming — the Wagner–Fischer table — with the predecessor chosen at each
 * cell, so the optimal alignment can be traced back and replayed.
 *
 * Edit mode: D[i][j] = distance between s[0..i) and t[0..j), with
 *   D[i][j] = min(D[i−1][j−1] + [s_i ≠ t_j], D[i−1][j] + 1, D[i][j−1] + 1).
 * LCS mode: L[i][j] = length of a longest common subsequence, with
 *   L[i][j] = L[i−1][j−1] + 1 if s_i = t_j, else max(L[i−1][j], L[i][j−1]).
 */

export type AlignMode = 'edit' | 'lcs';

/** How a cell was reached: diagonal match/substitution, from above (delete s_i), from the left (insert t_j). */
export type Move = 'start' | 'match' | 'sub' | 'del' | 'ins';

export interface AlignTable {
  mode: AlignMode;
  s: string;
  t: string;
  /** (|s|+1) × (|t|+1) values. */
  value: number[][];
  move: Move[][];
}

export interface AlignOp {
  op: 'match' | 'sub' | 'del' | 'ins';
  /** Index into s (for match/sub/del) and t (for match/sub/ins); −1 when absent. */
  i: number;
  j: number;
}

export function alignTable(s: string, t: string, mode: AlignMode = 'edit'): AlignTable {
  const n = s.length;
  const m = t.length;
  const value: number[][] = [];
  const move: Move[][] = [];
  for (let i = 0; i <= n; i++) {
    value.push(new Array(m + 1).fill(0));
    move.push(new Array(m + 1).fill('start'));
  }
  for (let i = 1; i <= n; i++) {
    value[i][0] = mode === 'edit' ? i : 0;
    move[i][0] = 'del';
  }
  for (let j = 1; j <= m; j++) {
    value[0][j] = mode === 'edit' ? j : 0;
    move[0][j] = 'ins';
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const same = s[i - 1] === t[j - 1];
      if (mode === 'edit') {
        const diag = value[i - 1][j - 1] + (same ? 0 : 1);
        const up = value[i - 1][j] + 1;
        const left = value[i][j - 1] + 1;
        // ties prefer the diagonal, then deletion, then insertion
        if (diag <= up && diag <= left) {
          value[i][j] = diag;
          move[i][j] = same ? 'match' : 'sub';
        } else if (up <= left) {
          value[i][j] = up;
          move[i][j] = 'del';
        } else {
          value[i][j] = left;
          move[i][j] = 'ins';
        }
      } else if (same) {
        value[i][j] = value[i - 1][j - 1] + 1;
        move[i][j] = 'match';
      } else if (value[i - 1][j] >= value[i][j - 1]) {
        value[i][j] = value[i - 1][j];
        move[i][j] = 'del';
      } else {
        value[i][j] = value[i][j - 1];
        move[i][j] = 'ins';
      }
    }
  }
  return { mode, s, t, value, move };
}

/** The final value: edit distance, or LCS length. */
export function tableResult(table: AlignTable): number {
  return table.value[table.s.length][table.t.length];
}

/** Follow the chosen moves back from the corner; ops in left-to-right order, plus the cells visited. */
export function traceback(table: AlignTable): { ops: AlignOp[]; path: [number, number][] } {
  let i = table.s.length;
  let j = table.t.length;
  const ops: AlignOp[] = [];
  const path: [number, number][] = [[i, j]];
  while (i > 0 || j > 0) {
    const mv = table.move[i][j];
    if (mv === 'match' || mv === 'sub') {
      ops.push({ op: mv, i: i - 1, j: j - 1 });
      i--;
      j--;
    } else if (mv === 'del') {
      ops.push({ op: 'del', i: i - 1, j: -1 });
      i--;
    } else {
      ops.push({ op: 'ins', i: -1, j: j - 1 });
      j--;
    }
    path.push([i, j]);
  }
  ops.reverse();
  path.reverse();
  return { ops, path };
}

/** Apply alignment ops to s, producing the target string. */
export function applyOps(s: string, t: string, ops: AlignOp[]): string {
  let out = '';
  let si = 0;
  for (const o of ops) {
    if (o.op === 'match') {
      out += s[si++];
    } else if (o.op === 'sub') {
      out += t[o.j];
      si++;
    } else if (o.op === 'del') {
      si++;
    } else {
      out += t[o.j];
    }
  }
  return out;
}

/** Cost of an op list: substitutions, insertions and deletions each cost 1. */
export function opsCost(ops: AlignOp[]): number {
  return ops.filter((o) => o.op !== 'match').length;
}

export function editDistance(s: string, t: string): number {
  return tableResult(alignTable(s, t, 'edit'));
}

export function lcsLength(s: string, t: string): number {
  return tableResult(alignTable(s, t, 'lcs'));
}

/** Cell index k in row-major fill order → (i, j). */
export function cellAt(k: number, m: number): [number, number] {
  return [Math.floor(k / (m + 1)), k % (m + 1)];
}

/** A random string over `alphabet`, from a seeded rng. */
export function randomString(length: number, rng: () => number, alphabet = 'ACGT'): string {
  let s = '';
  for (let i = 0; i < length; i++) s += alphabet[Math.floor(rng() * alphabet.length)];
  return s;
}
