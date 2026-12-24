/**
 * The iterated prisoner's dilemma. Strategies are small programs that see both histories; those that look
 * only one round back are also four numbers, and for them the long-run payoff is computed exactly from a
 * four-state Markov chain.
 */
import type { Rng } from '@/lib/codes/random';

/** Payoffs: temptation, reward, punishment, sucker's payoff. */
export interface Stakes { T: number; R: number; P: number; S: number }
export const USUAL: Stakes = { T: 5, R: 3, P: 1, S: 0 };

/** 1 for cooperate, 0 for defect. */
export type Move = 0 | 1;

/** Chances of cooperating after CC, CD, DC and DD, where the player's own move comes first; and in the first round. */
export interface Memory { first: number; after: readonly [number, number, number, number] }

export interface Strategy {
  id: string;
  name: string;
  rule: string;
  memory?: Memory;
  play: (mine: readonly Move[], theirs: readonly Move[], rng: Rng) => Move;
}

const remember = (id: string, name: string, rule: string, first: number, after: Memory['after']): Strategy => ({ id, name, rule, memory: { first, after }, play: playMemory({ first, after }) });

export function playMemory({ first, after }: Memory): Strategy['play'] {
  return (mine, theirs, rng) => {
    const n = mine.length;
    const p = n === 0 ? first : after[(mine[n - 1] ? 0 : 2) + (theirs[n - 1] ? 0 : 1)];
    return p >= 1 || (p > 0 && rng() < p) ? 1 : 0;
  };
}

const last = (h: readonly Move[], back = 1): Move => h[h.length - back] ?? 1;

/** The chance that a forgiving copier lets a defection pass, as large as it can be without inviting defection. */
export const generosity = ({ T, R, P, S }: Stakes): number => Math.max(0, Math.min(1, 1 - (T - R) / (R - S), (R - P) / (T - P)));

export const STRATEGIES: readonly Strategy[] = [
  remember('tft', 'Tit for Tat', 'Cooperates first, then copies the other player’s last move.', 1, [1, 0, 1, 0]),
  remember('gtft', 'Generous Tit for Tat', 'Copies, but forgives one defection in three.', 1, [1, 1 / 3, 1, 1 / 3]),
  remember('wsls', 'Win–Stay, Lose–Shift', 'Repeats its move after a good round and switches after a bad one.', 1, [1, 0, 0, 1]),
  remember('allc', 'Always Cooperate', 'Cooperates whatever happens.', 1, [1, 1, 1, 1]),
  remember('alld', 'Always Defect', 'Defects whatever happens.', 0, [0, 0, 0, 0]),
  remember('grim', 'Grim Trigger', 'Cooperates until the first defection by either side, then never again.', 1, [1, 0, 0, 0]),
  { id: 'tf2t', name: 'Tit for Two Tats', rule: 'Defects only after two defections in a row.', play: (_, t) => (t.length >= 2 && !last(t) && !last(t, 2) ? 0 : 1) },
  { id: 'ttft', name: 'Two Tits for Tat', rule: 'Answers each defection with two of its own.', play: (_, t) => (last(t) && last(t, 2) ? 1 : 0) },
  remember('stft', 'Suspicious Tit for Tat', 'Copies, but opens with a defection.', 0, [1, 0, 1, 0]),
  remember('joss', 'Joss', 'Copies, but slips in a defection one time in ten.', 0.9, [0.9, 0, 0.9, 0]),
  remember('random', 'Coin Toss', 'Cooperates half the time, at random.', 0.5, [0.5, 0.5, 0.5, 0.5]),
  { id: 'majority', name: 'Soft Majority', rule: 'Cooperates while the other has cooperated at least half the time.', play: (_, t) => (2 * t.reduce<number>((s, m) => s + m, 0) >= t.length ? 1 : 0) },
  {
    id: 'prober', name: 'Prober', rule: 'Tests the other early on; exploits anyone who does not hit back, and otherwise copies.',
    play: (m, t) => {
      const n = m.length;
      if (n < 3) return n === 0 ? 0 : 1;
      return t[1] && t[2] ? 0 : last(t);
    },
  },
  {
    id: 'gradual', name: 'Gradual', rule: 'Answers the nth defection with n of its own, then offers peace with two cooperations.',
    play: (_, t) => {
      // Replay the bookkeeping, so that the strategy depends on the history alone.
      let punish = 0;
      let calm = 0;
      let count = 0;
      for (let i = 0; i < t.length; i++) {
        if (punish > 0) { punish--; if (punish === 0) calm = 2; if (!t[i]) count++; continue; }
        if (calm > 0) { calm--; if (!t[i]) count++; continue; }
        if (!t[i]) { count++; punish = count; }
      }
      return punish > 0 ? 0 : 1;
    },
  },
];

export const payoff = (s: Stakes, me: Move, other: Move): number => (me ? (other ? s.R : s.S) : other ? s.T : s.P);

export interface Match { mine: Move[]; theirs: Move[]; score: [number, number] }

/** Play a match. With `noise`, each intended move is reversed with that chance, and both players see what was actually done. */
export function playMatch(a: Pick<Strategy, 'play'>, b: Pick<Strategy, 'play'>, rounds: number, noise: number, rng: Rng, stakes: Stakes = USUAL): Match {
  const mine: Move[] = [];
  const theirs: Move[] = [];
  const score: [number, number] = [0, 0];
  const slip = (m: Move): Move => (noise > 0 && rng() < noise ? ((1 - m) as Move) : m);
  for (let i = 0; i < rounds; i++) {
    const x = slip(a.play(mine, theirs, rng));
    const y = slip(b.play(theirs, mine, rng));
    mine.push(x);
    theirs.push(y);
    score[0] += payoff(stakes, x, y);
    score[1] += payoff(stakes, y, x);
  }
  return { mine, theirs, score };
}

const flip = (p: number, noise: number) => p * (1 - noise) + (1 - p) * noise;

/** The chain over CC, CD, DC, DD (first player's move first). */
function chain(a: Memory, b: Memory, noise: number): number[][] {
  const seenByB = [0, 2, 1, 3];
  return [0, 1, 2, 3].map((s) => {
    const x = flip(a.after[s], noise);
    const y = flip(b.after[seenByB[s]], noise);
    return [x * y, x * (1 - y), (1 - x) * y, (1 - x) * (1 - y)];
  });
}

const opening = (a: Memory, b: Memory, noise: number) => {
  const x = flip(a.first, noise);
  const y = flip(b.first, noise);
  return [x * y, x * (1 - y), (1 - x) * y, (1 - x) * (1 - y)];
};

const advance = (v: readonly number[], m: readonly (readonly number[])[]) => [0, 1, 2, 3].map((j) => v.reduce((s, p, i) => s + p * m[i][j], 0));
const worth = (v: readonly number[], s: Stakes): [number, number] => [v[0] * s.R + v[1] * s.S + v[2] * s.T + v[3] * s.P, v[0] * s.R + v[1] * s.T + v[2] * s.S + v[3] * s.P];

/** Expected payoff per round over a match of exactly this many rounds. */
export function exactMatch(a: Memory, b: Memory, rounds: number, noise: number, stakes: Stakes = USUAL): [number, number] {
  const m = chain(a, b, noise);
  let v = opening(a, b, noise);
  const sum: [number, number] = [0, 0];
  for (let i = 0; i < rounds; i++) {
    const w = worth(v, stakes);
    sum[0] += w[0];
    sum[1] += w[1];
    v = advance(v, m);
  }
  return [sum[0] / rounds, sum[1] / rounds];
}

/**
 * Long-run payoff per round and the share of time spent in each state. Averaging (1 + M + … + M^(N−1))/N by
 * repeated doubling handles chains that cycle or that depend on how they started.
 */
export function longRun(a: Memory, b: Memory, noise = 0, stakes: Stakes = USUAL): { pays: [number, number]; share: number[] } {
  let power = chain(a, b, noise);
  let mean: number[][] = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1 : 0)));
  for (let k = 0; k < 44; k++) {
    const next = mean.map((r) => advance(r, power));
    mean = mean.map((r, i) => r.map((x, j) => (x + next[i][j]) / 2));
    power = power.map((r) => advance(r, power)).map((r) => { const s = r.reduce((x, y) => x + y, 0); return r.map((x) => x / s); });
  }
  const share = advance(opening(a, b, noise), mean);
  return { pays: worth(share, stakes), share };
}

export interface Standing { id: string; perRound: number }

/** A round robin in which everybody also meets a copy of themselves, as in Axelrod's tournaments. Returns the table and each pairing. */
export function tournament(field: readonly Strategy[], { rounds, noise, repeats, rng, stakes = USUAL }: { rounds: number; noise: number; repeats: number; rng: Rng; stakes?: Stakes }): { standings: Standing[]; table: number[][] } {
  const table = field.map(() => field.map(() => 0));
  field.forEach((a, i) => {
    for (let j = i; j < field.length; j++) {
      for (let r = 0; r < repeats; r++) {
        const { score } = playMatch(a, field[j], rounds, noise, rng, stakes);
        const each = rounds * repeats;
        if (i === j) table[i][i] += (score[0] + score[1]) / 2 / each;
        else {
          table[i][j] += score[0] / each;
          table[j][i] += score[1] / each;
        }
      }
    }
  });
  return { table, standings: rank(field, table) };
}

function rank(field: readonly Strategy[], table: readonly (readonly number[])[], entrants = field.map((_, i) => i)): Standing[] {
  return entrants.map((i) => ({ id: field[i].id, perRound: entrants.reduce((s, j) => s + table[i][j], 0) / entrants.length })).sort((a, b) => b.perRound - a.perRound);
}

/** For every possible group of `size` entrants, who wins? Counted from one table of pairings; ties share the win. */
export function winsBySubset(table: readonly (readonly number[])[], size: number): { wins: number[]; groups: number } {
  const n = table.length;
  const wins = table.map(() => 0);
  let groups = 0;
  const pick: number[] = [];
  const go = (from: number) => {
    if (pick.length === size) {
      groups++;
      let top = -Infinity;
      let winners: number[] = [];
      for (const i of pick) {
        let s = 0;
        for (const j of pick) s += table[i][j];
        if (s > top + 1e-9) { top = s; winners = [i]; } else if (s > top - 1e-9) winners.push(i);
      }
      for (const w of winners) wins[w] += 1 / winners.length;
      return;
    }
    for (let i = from; i <= n - (size - pick.length); i++) { pick.push(i); go(i + 1); pick.pop(); }
  };
  if (size >= 1 && size <= n) go(0);
  return { wins, groups };
}

/**
 * Press and Dyson's zero-determinant strategies, 2012. The player ties the two long-run payoffs together:
 * (mine − base) = slope × (theirs − base). With base P it extorts; with base R it is generous.
 * `strength` runs from just above 0 to 1, the largest that keeps every chance between 0 and 1.
 */
export function zeroDeterminant(base: number, slope: number, strength: number, s: Stakes = USUAL): Memory | null {
  // In the four states: mine is R, S, T, P and theirs is R, T, S, P.
  const mine = [s.R, s.S, s.T, s.P];
  const theirs = [s.R, s.T, s.S, s.P];
  const d = mine.map((x, k) => x - base - slope * (theirs[k] - base));
  const shift = [1, 1, 0, 0];
  let low = -Infinity;
  let high = Infinity;
  // Need 0 ≤ shift + φd ≤ 1 for every state.
  d.forEach((x, k) => {
    if (Math.abs(x) < 1e-12) return;
    const e = [(0 - shift[k]) / x, (1 - shift[k]) / x].sort((a, b) => a - b);
    low = Math.max(low, e[0]);
    high = Math.min(high, e[1]);
  });
  const limit = high > 1e-12 ? high : low < -1e-12 ? low : 0;
  if (limit === 0 || low > high) return null;
  const phi = limit * strength;
  const after = d.map((x, k) => Math.min(1, Math.max(0, shift[k] + phi * x)));
  return { first: base === s.P ? 0 : 1, after: [after[0], after[1], after[2], after[3]] };
}

/** The payoff pairs of the four outcomes, as a convex region: [mine, theirs]. */
export const corners = (s: Stakes): [number, number][] => [[s.R, s.R], [s.S, s.T], [s.P, s.P], [s.T, s.S]];

/**
 * Can a promised average (x, y) be kept up by the threat of defecting for ever? Play draws one of the four
 * outcomes with fixed chances each round, in public. Nobody may gain by defecting on the spot and being
 * punished from the next round on. Returns the smallest patience (the weight on the next round relative to
 * this one) that works for the best choice of chances, or null when no patience is enough.
 */
export function patienceNeeded(x: number, y: number, s: Stakes): number | null {
  const want = [x, y];
  const c = corners(s);
  let best: number | null = null;
  const tryMix = (w: number[]) => {
    // Gains from defecting now, against what is lost later.
    let need = 0;
    for (const me of [0, 1]) {
      const later = want[me] - s.P;
      let gain = 0;
      // Asked to cooperate in CC (gain T − R) or when the other defects (gain P − S).
      if (w[0] > 1e-9) gain = Math.max(gain, s.T - s.R);
      if (w[me === 0 ? 1 : 3] > 1e-9) gain = Math.max(gain, s.P - s.S);
      if (gain <= 1e-12) continue;
      if (later <= 1e-12) return;
      need = Math.max(need, gain / (gain + later));
    }
    if (best === null || need < best) best = need;
  };
  // The chances that give these averages form a segment, along which the weight of mutual defection varies.
  // What a cheat stands to gain depends only on which outcomes can occur, so the two ends and one point between settle it.
  const none = solveThree([c[0], c[1], c[3]], [x, y], 1);
  const all = solveThree([c[0], c[1], c[3]], [x - s.P, y - s.P], 0);
  if (!none || !all) return null;
  let from = 0;
  let to = 1;
  none.forEach((v, i) => {
    const slope = all[i] - v;
    if (Math.abs(slope) < 1e-12) { if (v < -1e-9) to = -1; }
    else if (slope > 0) from = Math.max(from, -v / slope);
    else to = Math.min(to, -v / slope);
  });
  if (from > to + 1e-9) return null;
  for (const w2 of [from, (from + to) / 2, to]) {
    const rest = none.map((v, i) => Math.max(0, v + w2 * (all[i] - v)));
    tryMix([rest[0], rest[1], w2, rest[2]]);
  }
  return best;
}

function solveThree(p: readonly (readonly [number, number])[], at: readonly [number, number], sum: number): number[] | null {
  const [a, b, c] = p;
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(det) < 1e-12) return null;
  const px = at[0] - sum * a[0];
  const py = at[1] - sum * a[1];
  const v = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / det;
  const w = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / det;
  return [sum - v - w, v, w];
}
