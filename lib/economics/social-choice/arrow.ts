import { permutations, positions, type Ranking } from './profiles';

/**
 * Arrow's theorem on a space small enough to check exhaustively. A social
 * welfare function takes every voter's ranking and returns a social
 * relation over the candidates, `R[a][b]` = 1 when society strictly prefers
 * a to b, −1 when it prefers b, 0 when indifferent. Arrow (1951) proved
 * that with three or more candidates and at least two voters, no such
 * function defined on every profile can always produce a transitive
 * ranking, respect unanimity (weak Pareto) and independence of irrelevant
 * alternatives, and yet not be a dictatorship. The checkers here test each
 * condition on every profile of n voters and three candidates, and return
 * a counterexample when one fails.
 */

export type Relation = number[][];
export type WelfareFunction = (ballots: readonly Ranking[]) => Relation;

/** A ranking with ties from scores: higher score is preferred. */
function relationFromScores(scores: readonly number[]): Relation {
  return scores.map((sa) => scores.map((sb) => (sa > sb + 1e-9 ? 1 : sb > sa + 1e-9 ? -1 : 0)));
}

/** Does voter's ranking put a above b? */
function prefers(r: Ranking, a: number, b: number): boolean {
  return r.indexOf(a) < r.indexOf(b);
}

/** A weak preference cycle a ≽ b ≽ c with c ≻ a, which transitivity forbids, or null. */
export function transitivityFailure(R: Relation): [number, number, number] | null {
  const m = R.length;
  for (let a = 0; a < m; a++)
    for (let b = 0; b < m; b++)
      for (let c = 0; c < m; c++) {
        if (a === b || b === c || a === c) continue;
        if (R[a][b] >= 0 && R[b][c] >= 0 && R[a][c] < 0) return [a, b, c];
      }
  return null;
}

// ——— Rules to try ———

/** The decision for one pair, from which voters prefer the first candidate of the pair. */
export type PairMethod = 'majority' | 'voter1' | 'voter2' | 'voter3' | 'unanimity' | 'first' | 'second';

export const PAIR_METHOD_NAMES: Record<PairMethod, string> = {
  majority: 'Majority',
  voter1: 'Voter 1 decides',
  voter2: 'Voter 2 decides',
  voter3: 'Voter 3 decides',
  unanimity: 'Only if unanimous',
  first: 'Always the first',
  second: 'Always the second',
};

/** The three pairs of three candidates, in a fixed order: AB, AC, BC. */
export const PAIRS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
];

/**
 * A rule that decides each pair of candidates separately, using only how
 * the voters rank that pair, so it satisfies IIA by construction.
 */
export function pairwiseWelfare(methods: readonly PairMethod[]): WelfareFunction {
  return (ballots) => {
    const R: Relation = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    PAIRS.forEach(([a, b], k) => {
      const forA = ballots.map((r) => prefers(r, a, b));
      const yes = forA.filter(Boolean).length;
      let v = 0;
      switch (methods[k]) {
        case 'majority':
          v = Math.sign(2 * yes - ballots.length);
          break;
        case 'voter1':
        case 'voter2':
        case 'voter3': {
          const i = Number(methods[k].slice(5)) - 1;
          v = forA[i] ? 1 : -1;
          break;
        }
        case 'unanimity':
          v = yes === ballots.length ? 1 : yes === 0 ? -1 : 0;
          break;
        case 'first':
          v = 1;
          break;
        case 'second':
          v = -1;
          break;
      }
      R[a][b] = v;
      R[b][a] = -v;
    });
    return R;
  };
}

/**
 * Positional scoring: 1 point for first place, `second` for second, 0 for
 * last. second = ½ is the Borda count, 0 is plurality, 1 is anti-plurality.
 * Scores always give a transitive ranking, so something else must break.
 */
export function scoringWelfare(second: number): WelfareFunction {
  return (ballots) => {
    const m = ballots[0]?.length ?? 3;
    const s = new Array<number>(m).fill(0);
    for (const r of ballots) r.forEach((c, i) => (s[c] += i === 0 ? 1 : i === m - 1 ? 0 : second));
    return relationFromScores(s);
  };
}

/** Rank candidates by their number of head-to-head majority wins (Copeland). */
export function copelandWelfare(): WelfareFunction {
  return (ballots) => {
    const m = ballots[0]?.length ?? 3;
    const pos = ballots.map(positions);
    const s = new Array<number>(m).fill(0);
    for (let a = 0; a < m; a++)
      for (let b = 0; b < m; b++) {
        if (a === b) continue;
        const forA = pos.filter((p) => p[a] < p[b]).length;
        if (2 * forA > ballots.length) s[a] += 1;
        else if (2 * forA === ballots.length) s[a] += 0.5;
      }
    return relationFromScores(s);
  };
}

/** Society copies voter k (0-based). */
export function dictatorWelfare(k: number): WelfareFunction {
  return (ballots) => relationFromScores(ballots[k].map((_, c) => -ballots[k].indexOf(c)));
}

// ——— The checker ———

export interface ArrowReport {
  /** profiles checked */
  profiles: number;
  transitive: { ok: boolean; profile?: Ranking[]; witness?: [number, number, number] };
  pareto: { ok: boolean; profile?: Ranking[]; pair?: [number, number] };
  iia: { ok: boolean; profiles?: [Ranking[], Ranking[]]; pair?: [number, number] };
  nonDictatorship: { ok: boolean; dictator?: number };
}

/** Every profile of n voters over m candidates. */
export function allProfiles(n: number, m = 3): Ranking[][] {
  const perms = permutations(m);
  let out: Ranking[][] = [[]];
  for (let v = 0; v < n; v++) out = out.flatMap((p) => perms.map((r) => [...p, r]));
  return out;
}

/** Check a social welfare function against Arrow's conditions on every profile of n voters and m candidates. */
export function checkArrow(f: WelfareFunction, n = 3, m = 3): ArrowReport {
  const profiles = allProfiles(n, m);
  const report: ArrowReport = {
    profiles: profiles.length,
    transitive: { ok: true },
    pareto: { ok: true },
    iia: { ok: true },
    nonDictatorship: { ok: true },
  };
  const dictatorCandidates = new Array<boolean>(n).fill(true);
  // for IIA: per pair, the social verdict seen for each pattern of voters' pairwise opinions
  const seen = new Map<string, { verdict: number; profile: Ranking[] }>();
  for (const profile of profiles) {
    const R = f(profile);
    if (report.transitive.ok) {
      const w = transitivityFailure(R);
      if (w) report.transitive = { ok: false, profile, witness: w };
    }
    for (let a = 0; a < m; a++)
      for (let b = 0; b < m; b++) {
        if (a === b) continue;
        const pattern = profile.map((r) => prefers(r, a, b));
        if (report.pareto.ok && pattern.every(Boolean) && R[a][b] !== 1) report.pareto = { ok: false, profile, pair: [a, b] };
        pattern.forEach((p, i) => {
          if (p && R[a][b] !== 1) dictatorCandidates[i] = false;
        });
        if (a < b && report.iia.ok) {
          const key = `${a}${b}:${pattern.map(Number).join('')}`;
          const prev = seen.get(key);
          if (!prev) seen.set(key, { verdict: R[a][b], profile });
          else if (prev.verdict !== R[a][b]) report.iia = { ok: false, profiles: [prev.profile, profile], pair: [a, b] };
        }
      }
  }
  const dictator = dictatorCandidates.indexOf(true);
  if (dictator >= 0) report.nonDictatorship = { ok: false, dictator };
  return report;
}

/**
 * The pivotal-voter experiment from Geanakoplos's proof of Arrow's theorem.
 * Start with every voter ranking `target` last (the others in each voter's
 * `base` order) and move it to the top one voter at a time. Returns the
 * social relation after each step, from 0 voters moved to all n.
 */
export function pivotalSequence(f: WelfareFunction, base: readonly Ranking[], target: number): Relation[] {
  const n = base.length;
  return Array.from({ length: n + 1 }, (_, k) => f(pivotalProfile(base, target, k)));
}

/** The profile at step k of the pivotal-voter experiment. */
export function pivotalProfile(base: readonly Ranking[], target: number, k: number): Ranking[] {
  return base.map((r, i) => {
    const others = r.filter((c) => c !== target);
    return i < k ? [target, ...others] : [...others, target];
  });
}

/** How many candidates society ranks strictly above c. */
export function placesAbove(R: Relation, c: number): number {
  return R.reduce((s, row, a) => (a !== c && row[c] === 1 ? s + 1 : s), 0);
}
