import { shuffle, type Rng } from './random';

/** Low-density parity-check codes on a Tanner graph, with a sum–product decoder that can be stepped. */
export interface Tanner {
  n: number;
  /** For each check, the bits it watches. */
  checks: number[][];
  /** For each bit, the checks watching it. */
  bits: number[][];
}

export function tanner(n: number, checks: readonly (readonly number[])[]): Tanner {
  const bits: number[][] = Array.from({ length: n }, () => []);
  checks.forEach((c, i) => c.forEach((b) => bits[b].push(i)));
  return { n, checks: checks.map((c) => [...c]), bits };
}

/**
 * A graph small enough to draw: the twelve edges of a cube are the bits and its eight corners the checks,
 * three edges to a corner. Its codewords are the closed loops on the cube, so the shortest has four edges.
 */
export function cubeGraph(): Tanner {
  const checks: number[][] = Array.from({ length: 8 }, () => []);
  let e = 0;
  for (let axis = 0; axis < 3; axis++) for (let v = 0; v < 8; v++) {
    if ((v >> axis) & 1) continue;
    checks[v].push(e);
    checks[v | (1 << axis)].push(e);
    e++;
  }
  return tanner(12, checks);
}

/**
 * Gallager's construction: `dv` bands of checks, each a shuffled copy of the first, so every bit is in
 * dv checks and every check holds dc bits. n must be a multiple of dc. A few swaps remove bits that share
 * two checks where possible.
 */
export function gallagerGraph(n: number, dv: number, dc: number, rng: Rng): Tanner {
  const rows = n / dc;
  const checks: number[][] = [];
  const met = new Set<number>();
  const key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  for (let band = 0; band < dv; band++) {
    const order = band === 0 ? Array.from({ length: n }, (_, i) => i) : shuffle(n, rng);
    const clashes = (slot: number) => {
      const row = Math.floor(slot / dc) * dc;
      let c = 0;
      for (let k = row; k < row + dc; k++) if (k !== slot && met.has(key(order[k], order[slot]))) c++;
      return c;
    };
    for (let pass = 0; pass < 20 && band > 0; pass++) {
      let left = 0;
      for (let i = 0; i < n; i++) {
        if (!clashes(i)) continue;
        left++;
        const j = Math.floor(rng() * n);
        const before = clashes(i) + clashes(j);
        [order[i], order[j]] = [order[j], order[i]];
        if (clashes(i) + clashes(j) >= before) [order[i], order[j]] = [order[j], order[i]];
      }
      if (!left) break;
    }
    for (let r = 0; r < rows; r++) {
      const row = order.slice(r * dc, (r + 1) * dc);
      checks.push(row);
      for (let a = 0; a < dc; a++) for (let b = a + 1; b < dc; b++) met.add(key(row[a], row[b]));
    }
  }
  return tanner(n, checks);
}

export const failingChecks = (g: Tanner, word: readonly number[]): number[] => g.checks.flatMap((c, i) => (c.reduce((s, b) => s ^ word[b], 0) ? [i] : []));

export interface BeliefState {
  /** toBit[c][k]: message from check c to its k-th bit. */
  toBit: number[][];
  /** Total belief in each bit: channel plus every check. */
  belief: number[];
  round: number;
}

export const startBeliefs = (g: Tanner, channel: readonly number[]): BeliefState => ({
  toBit: g.checks.map((c) => c.map(() => 0)), belief: [...channel], round: 0,
});

/** Beyond this a log-likelihood ratio means certainty; capping keeps tanh and atanh finite. */
const CAP = 20;
const cap = (v: number) => Math.max(-CAP, Math.min(CAP, v));

/**
 * One full round. Each bit tells each of its checks what the rest of the graph thinks of it; each check
 * replies with what its other bits imply. A check's reply is weak if any of them is unsure.
 */
export function beliefRound(g: Tanner, channel: readonly number[], state: BeliefState): BeliefState {
  const toBit = g.checks.map((c, i) => {
    const t = c.map((b, k) => Math.tanh(cap(state.belief[b] - state.toBit[i][k]) / 2));
    return t.map((_, k) => {
      let p = 1;
      for (let j = 0; j < t.length; j++) if (j !== k) p *= t[j];
      return cap(2 * Math.atanh(Math.max(-0.999999999999, Math.min(0.999999999999, p))));
    });
  });
  const belief = [...channel];
  g.checks.forEach((c, i) => c.forEach((b, k) => (belief[b] += toBit[i][k])));
  return { toBit, belief: belief.map((v) => Math.max(-60, Math.min(60, v))), round: state.round + 1 };
}

export const decide = (belief: readonly number[]): number[] => belief.map((v) => (v < 0 ? 1 : 0));

/** Decode until every check passes or the rounds run out. */
export function decodeLdpc(g: Tanner, channel: readonly number[], maxRounds = 50): { word: number[]; ok: boolean; rounds: number } {
  let s = startBeliefs(g, channel);
  let word = decide(s.belief);
  while (s.round < maxRounds && failingChecks(g, word).length) {
    s = beliefRound(g, channel, s);
    word = decide(s.belief);
  }
  return { word, ok: failingChecks(g, word).length === 0, rounds: s.round };
}
