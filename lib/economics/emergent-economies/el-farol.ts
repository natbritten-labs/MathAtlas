import { makeRng, type Rng } from './stats';

/**
 * Brian Arthur's El Farol bar problem (1994). One hundred people decide each
 * week whether to go to a bar that is fun only if at most sixty turn up.
 * There is no right answer everyone can share: if most expect a quiet night
 * they all go and it is packed, and vice versa. Each person holds a few rules
 * of thumb (predictors) that forecast attendance from past weeks, trusts
 * whichever has been most accurate lately, and goes if it forecasts room.
 *
 * A predictor's forecast depends only on the shared history, so its track
 * record is the same for everyone who holds it; people differ only in which
 * predictors they hold.
 *
 * The minority game (Challet and Zhang 1997) strips the problem to its core:
 * an odd number of players choose one of two sides, and those on the less
 * crowded side win.
 */

export type PredictorKind = 'repeat' | 'cycle' | 'mirror' | 'average' | 'trend' | 'mix';

export interface Predictor {
  kind: PredictorKind;
  /** weeks of history it looks at */
  k: number;
  label: string;
  /** for a mix: a constant share of the population and weights on the last three weeks */
  weights?: readonly number[];
}

export const PREDICTOR_KINDS: readonly PredictorKind[] = ['repeat', 'cycle', 'mirror', 'average', 'trend', 'mix'];

/** Arthur's examples, each in a few lengths: about twenty rules of thumb. */
export const PREDICTOR_POOL: readonly Predictor[] = [
  { kind: 'repeat', k: 1, label: 'same as last week' },
  ...[2, 3, 4, 5].map((k) => ({ kind: 'cycle' as const, k, label: `same as ${k} weeks ago` })),
  ...[1, 2].map((k) => ({ kind: 'mirror' as const, k, label: k === 1 ? 'mirror of last week' : `mirror of ${k} weeks ago` })),
  ...[2, 3, 4, 5, 6, 8, 10].map((k) => ({ kind: 'average' as const, k, label: `average of last ${k} weeks` })),
  ...[3, 4, 5, 6, 8, 10].map((k) => ({ kind: 'trend' as const, k, label: `trend of last ${k} weeks` })),
];

/** Forecast next week's attendance from `history` (oldest first) for a population of n. */
export function forecast(p: Predictor, history: readonly number[], n: number): number {
  const t = history.length;
  const ago = (j: number) => history[Math.max(0, t - j)];
  switch (p.kind) {
    case 'repeat':
    case 'cycle':
      return ago(p.k);
    case 'mirror':
      return n - ago(p.k);
    case 'average': {
      let s = 0;
      for (let j = 1; j <= p.k; j++) s += ago(j);
      return s / p.k;
    }
    case 'trend': {
      // least-squares line through the last k weeks, extended one week
      const k = p.k;
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (let j = 0; j < k; j++) {
        const y = ago(k - j);
        sx += j;
        sy += y;
        sxx += j * j;
        sxy += j * y;
      }
      const slope = (k * sxy - sx * sy) / (k * sxx - sx * sx);
      const intercept = (sy - slope * sx) / k;
      return Math.max(0, Math.min(n, intercept + slope * k));
    }
    case 'mix': {
      const w = p.weights ?? [0.6, 0, 0, 0];
      return Math.max(0, Math.min(n, w[0] * n + w[1] * ago(1) + w[2] * ago(2) + w[3] * ago(3)));
    }
  }
}

export interface Bar {
  n: number;
  capacity: number;
  pool: readonly Predictor[];
  /** each person's predictors, as indices into the pool, `perPerson` per person */
  holdings: Int32Array;
  perPerson: number;
  /** recent average absolute error of each pool predictor */
  error: Float64Array;
  /** weekly attendance, oldest first; starts with some made-up past weeks */
  history: number[];
  /** weeks simulated so far (not counting the made-up past) */
  week: number;
  rng: Rng;
}

export interface BarOptions {
  n: number;
  capacity: number;
  perPerson: number;
  /** extra predictors of the 'mix' kind with random weights, widening the pool */
  mixes: number;
  /** everyone holds the same predictors (to see what happens when everyone thinks alike) */
  identical: boolean;
  seed: number;
}

const EL_FAROL: BarOptions = { n: 100, capacity: 60, perPerson: 6, mixes: 120, identical: false, seed: 1 };

/** How fast old errors are forgotten: each week's error gets weight 1 − MEMORY. */
const MEMORY = 0.9;
const PAST_WEEKS = 12;

export function createBar(opts: Partial<BarOptions> = {}): Bar {
  const o = { ...EL_FAROL, ...opts };
  const rng = makeRng(o.seed);
  const mixes = Array.from({ length: o.mixes }, (): Predictor => ({
    kind: 'mix',
    k: 3,
    label: 'weighted mix of recent weeks',
    weights: [rng.next(), 2 * rng.next() - 1, 2 * rng.next() - 1, 2 * rng.next() - 1],
  }));
  const pool = [...PREDICTOR_POOL, ...mixes];
  const holdings = new Int32Array(o.n * o.perPerson);
  const shared = pickDistinct(rng, pool.length, o.perPerson);
  for (let i = 0; i < o.n; i++) {
    const mine = o.identical ? shared : pickDistinct(rng, pool.length, o.perPerson);
    holdings.set(mine, i * o.perPerson);
  }
  const history = Array.from({ length: PAST_WEEKS }, () => Math.round(rng.next() * o.n));
  // small random starting errors break ties between predictors that have never been tested
  const error = Float64Array.from(pool, () => rng.next());
  return { n: o.n, capacity: o.capacity, pool, holdings, perPerson: o.perPerson, error, history, week: 0, rng };
}

function pickDistinct(rng: Rng, n: number, k: number): number[] {
  const all = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < Math.min(k, n); i++) {
    const j = i + rng.int(n - i);
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, Math.min(k, n));
}

export interface Week {
  attendance: number;
  /** 1 if person i went */
  went: Uint8Array;
  /** the pool index of the predictor each person trusted */
  trusted: Int32Array;
  /** every pool predictor's forecast for the week */
  forecasts: Float64Array;
}

/** Each person trusts the held predictor with the smallest recent error. */
export function trustedPredictors(bar: Bar): Int32Array {
  const out = new Int32Array(bar.n);
  for (let i = 0; i < bar.n; i++) {
    let best = bar.holdings[i * bar.perPerson];
    for (let j = 1; j < bar.perPerson; j++) {
      const p = bar.holdings[i * bar.perPerson + j];
      if (bar.error[p] < bar.error[best]) best = p;
    }
    out[i] = best;
  }
  return out;
}

/** Play one week: forecast, decide, count, and score every predictor against the result. */
export function playWeek(bar: Bar): Week {
  const forecasts = Float64Array.from(bar.pool, (p) => forecast(p, bar.history, bar.n));
  const trusted = trustedPredictors(bar);
  const went = new Uint8Array(bar.n);
  let attendance = 0;
  for (let i = 0; i < bar.n; i++) {
    if (forecasts[trusted[i]] <= bar.capacity) {
      went[i] = 1;
      attendance++;
    }
  }
  for (let p = 0; p < bar.pool.length; p++)
    bar.error[p] = MEMORY * bar.error[p] + (1 - MEMORY) * Math.abs(forecasts[p] - attendance);
  bar.history.push(attendance);
  bar.week++;
  return { attendance, went, trusted, forecasts };
}

/** Attendance for the simulated weeks only. */
export function attendanceSeries(bar: Bar): number[] {
  return bar.history.slice(PAST_WEEKS);
}

// ——— The minority game ———

export interface MinorityGame {
  n: number;
  memory: number;
  strategies: number;
  /** action (0 or 1) of strategy s of player i for history h, at ((i·S + s)·2^m + h) */
  table: Uint8Array;
  /** virtual score of every strategy */
  score: Float64Array;
  /** last `memory` winning sides as bits */
  history: number;
  rng: Rng;
}

export function createMinorityGame(n: number, memory: number, strategies = 2, seed = 1): MinorityGame {
  const rng = makeRng(seed);
  const h = 1 << memory;
  const table = new Uint8Array(n * strategies * h);
  for (let i = 0; i < table.length; i++) table[i] = rng.next() < 0.5 ? 1 : 0;
  return { n, memory, strategies, table, score: new Float64Array(n * strategies), history: rng.int(h), rng };
}

/**
 * One round: each player follows its best-scoring strategy (ties broken at
 * random), the minority side wins, and every strategy that would have
 * chosen the minority gains a point. Returns how many chose side 1.
 */
export function minorityRound(g: MinorityGame): number {
  const { n, strategies: S, table, score, rng } = g;
  const h = 1 << g.memory;
  const choice = new Uint8Array(n);
  let ones = 0;
  for (let i = 0; i < n; i++) {
    let best = 0;
    let ties = 1;
    for (let s = 1; s < S; s++) {
      const d = score[i * S + s] - score[i * S + best];
      if (d > 0) {
        best = s;
        ties = 1;
      } else if (d === 0 && rng.int(++ties) === 0) best = s;
    }
    choice[i] = table[(i * S + best) * h + g.history];
    ones += choice[i];
  }
  const winner = ones * 2 < n ? 1 : 0;
  for (let k = 0; k < n * S; k++) if (table[k * h + g.history] === winner) score[k]++;
  g.history = ((g.history << 1) | winner) & (h - 1);
  return ones;
}

/**
 * Volatility σ²/N of the attendance on one side, measured over `rounds`
 * rounds after `burnIn`. Coin-flipping players give 1 (in units where each
 * player contributes ±1); below 1 the players coordinate better than chance.
 */
export function minorityVolatility(g: MinorityGame, rounds: number, burnIn = 200): number {
  for (let r = 0; r < burnIn; r++) minorityRound(g);
  let s = 0;
  let ss = 0;
  for (let r = 0; r < rounds; r++) {
    // A = Σ aᵢ with aᵢ = ±1
    const a = 2 * minorityRound(g) - g.n;
    s += a;
    ss += a * a;
  }
  const mean = s / rounds;
  return (ss / rounds - mean * mean) / g.n;
}
