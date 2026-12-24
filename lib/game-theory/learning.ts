/** Players that learn from what happens: one that hunts for habits, and two that learn a table game by repetition. */
import type { Rng } from '@/lib/codes/random';

/**
 * Guesses somebody's next choice from what they did after similar moments before. It looks for the longest
 * recent run it has met already, up to `depth` rounds, and expects the most frequent sequel. It sees only
 * finished rounds.
 */
export function guessNext(history: readonly number[], options: number, depth: number, rng: Rng): { guess: number; seen: number; matched: number } {
  for (let d = Math.min(depth, history.length); d >= 0; d--) {
    const counts = Array.from({ length: options }, () => 0);
    for (let i = d; i < history.length; i++) {
      let same = true;
      for (let k = 1; k <= d && same; k++) same = history[i - k] === history[history.length - k];
      if (same) counts[history[i]]++;
    }
    const seen = counts.reduce((a, b) => a + b, 0);
    if (seen < (d === 0 ? 1 : 2)) continue;
    const top = Math.max(...counts);
    const ties = counts.flatMap((c, i) => (c === top ? [i] : []));
    return { guess: ties[Math.floor(rng() * ties.length)], seen, matched: d };
  }
  return { guess: Math.floor(rng() * options), seen: 0, matched: 0 };
}

export type Table = readonly (readonly number[])[];

const pays = (m: Table, mix: readonly number[]) => m.map((r) => r.reduce((s, v, j) => s + v * mix[j], 0));
const flip = (m: Table): number[][] => m[0].map((_, j) => m.map((r) => r[j]));
const share = (counts: readonly number[]) => { const s = counts.reduce((a, b) => a + b, 0); return counts.map((c) => (s > 0 ? c / s : 1 / counts.length)); };

export interface Learners { rounds: number; x: number[]; y: number[]; last: [number, number] }

/** Fictitious play (Brown, 1951): each answers the other's record so far. `a` pays the row player and `b` the column player. */
export class FictitiousPlay {
  rounds = 0;
  readonly rows: number[];
  readonly cols: number[];
  last: [number, number] = [0, 0];
  private readonly other: Table;

  constructor(private readonly a: Table, b: Table, first: readonly [number, number] = [0, 0]) {
    this.other = flip(b);
    this.rows = a.map(() => 0);
    this.cols = a[0].map(() => 0);
    this.count(first[0], first[1]);
  }

  private count(i: number, j: number) {
    this.rows[i]++;
    this.cols[j]++;
    this.last = [i, j];
    this.rounds++;
  }

  step(): void {
    const row = pays(this.a, this.cols);
    const col = pays(this.other, this.rows);
    this.count(row.indexOf(Math.max(...row)), col.indexOf(Math.max(...col)));
  }

  get x(): number[] { return share(this.rows); }
  get y(): number[] { return share(this.cols); }
}

/** For a game where one player's gain is the other's loss: what each record of play guarantees. The value lies between. */
export const bracket = (a: Table, x: readonly number[], y: readonly number[]): [number, number] => [Math.min(...pays(flip(a), x)), Math.max(...pays(a, y))];

/** Regret matching (Hart and Mas-Colell, 2000) for one player: play each move in proportion to how much it is regretted. */
export class RegretMatcher {
  rounds = 0;
  readonly regret: number[];
  readonly sum: number[];

  constructor(readonly options: number) {
    this.regret = Array.from({ length: options }, () => 0);
    this.sum = Array.from({ length: options }, () => 0);
  }

  mix(): number[] {
    const up = this.regret.map((r) => Math.max(0, r));
    return share(up);
  }

  /** Learn from what each move would have earned this round. */
  learn(earned: readonly number[]): void {
    const p = this.mix();
    const got = p.reduce((s, v, i) => s + v * earned[i], 0);
    p.forEach((v, i) => { this.sum[i] += v; this.regret[i] += earned[i] - got; });
    this.rounds++;
  }

  average(): number[] { return share(this.sum); }
}

/** Shapley, 1964: a game in which two players who learn in this way chase each other for ever. */
export const SHAPLEY_GAME = { a: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], b: [[0, 1, 0], [0, 0, 1], [1, 0, 0]] } as const;
