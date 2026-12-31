import { pairwiseMatrix, permutations, type Profile } from './profiles';
import { RANKED_RULES, bordaScores, copelandScores, firstChoices, irvRounds } from './rules';
import type { Point } from './spatial';

/**
 * The enamelled dish: a Yee diagram whose every point is an electorate, a
 * round normal cloud of voters centred there, each ranking the candidates by
 * distance. Nothing is sampled at random. Along one direction out from the
 * middle of the cloud the voters' rankings change only where two candidates
 * are equally far, and the share of the cloud between two such places is
 * exact, exp(−r₀²/2σ²) − exp(−r₁²/2σ²). So an electorate is counted by adding
 * up evenly spaced directions: a crowd without end, not a few hundred voters.
 */

export type DishRule = 'plurality' | 'irv' | 'borda' | 'condorcet';

/** Where the five candidates stand at first: ruby, sapphire, emerald, topaz, amethyst */
export const GEMS: readonly Point[] = [[-0.09, 0.3], [0.71, -0.035], [0.175, 0.03], [-0.49, -0.495], [-0.305, 0.63]];

/** The spread of every crowd: its standard deviation along each axis, where the dish has radius 1 */
export const SPREAD = 0.477;

const TIE = 1e-9;

/** Shares of the crowd centred at `centre` that hold each ranking. They add up to 1. */
export function crowdShares(gems: readonly Point[], centre: Point, spread = SPREAD, directions = 720): Profile {
  const m = gems.length;
  const ballots = permutations(m);
  const lookup = new Map(ballots.map((r, i) => [r.join(), i]));
  const counts = new Float64Array(ballots.length);
  const near = gems.map(([x, y]) => (x - centre[0]) ** 2 + (y - centre[1]) ** 2);
  for (let k = 0; k < directions; k++) {
    const t = ((k + 0.5) / directions) * 2 * Math.PI;
    // At distance r out, the squared distance to gem i is near[i] − r·lean[i], and r² which they share
    const lean = gems.map(([x, y]) => 2 * (Math.cos(t) * (x - centre[0]) + Math.sin(t) * (y - centre[1])));
    const stops = [0];
    for (let i = 0; i < m; i++) for (let j = 0; j < i; j++) {
      const r = (near[i] - near[j]) / (lean[i] - lean[j]);
      if (r > 0 && r < 9 * spread) stops.push(r);
    }
    stops.sort((a, b) => a - b);
    stops.forEach((from, s) => {
      const to = stops[s + 1] ?? Infinity;
      const share = Math.exp(-(from ** 2) / (2 * spread ** 2)) - Math.exp(-(to ** 2) / (2 * spread ** 2));
      if (share <= 0) return;
      const r = to === Infinity ? from + spread : (from + to) / 2;
      const order = gems.map((_, i) => i).sort((a, b) => near[a] - r * lean[a] - near[b] + r * lean[b] || a - b);
      counts[lookup.get(order.join())!] += share / directions;
    });
  }
  return { m, ballots, counts };
}

export interface Count {
  winner: number;
  /**
   * What was counted. Most votes: one row of first choices. Run-off: a row for
   * each round, with −1 for a candidate already out. Points: one row, from 0
   * to m − 1 a voter. Pairs: one row, how many rivals each one beats.
   */
  rows: number[][];
  /** The closest comparison the result hung on, as a share of the crowd (or of a point): near 0, too close to call */
  margin: number;
}

/** Count one electorate under one rule, and say how narrowly it was decided */
export function countCrowd(rule: DishRule, crowd: Profile): Count {
  const winner = RANKED_RULES[rule](crowd);
  const lead = (row: number[]) => row[winner] - Math.max(...row.filter((_, i) => i !== winner));
  if (rule === 'irv') {
    const alive = new Array<boolean>(crowd.m).fill(true);
    const rows: number[][] = [];
    let margin = Infinity;
    for (const { tallies, eliminated } of irvRounds(crowd).rounds) {
      rows.push(tallies.map((v, i) => (alive[i] ? v : -1)));
      if (eliminated < 0) margin = Math.min(margin, lead(tallies));
      else {
        margin = Math.min(margin, ...tallies.filter((_, i) => alive[i] && i !== eliminated).map((v) => v - tallies[eliminated]));
        alive[eliminated] = false;
      }
    }
    return { winner, rows, margin };
  }
  if (rule === 'condorcet') {
    const M = pairwiseMatrix(crowd);
    return { winner, rows: [copelandScores(M)], margin: Math.min(...M[winner].flatMap((v, j) => (j === winner ? [] : [Math.abs(v - M[j][winner])]))) };
  }
  const row = rule === 'borda' ? bordaScores(crowd) : firstChoices(crowd);
  return { winner, rows: [row], margin: lead(row) };
}

/**
 * The gem nearest the middle of a crowd, ties to the lower number.
 *
 * It wins every comparison in pairs, whichever way round the voters are
 * spread, so long as they are spread symmetrically about the middle. For take
 * two gems and the line of points equally far from both. The middle lies on
 * the nearer gem's side. Pair each voter v with the opposite one, 2·middle − v.
 * They cannot both be on the farther side, since that side is convex and the
 * middle lies halfway between them. So at least half prefer the nearer gem,
 * and more than half as soon as any voters lie in the strip round the middle
 * where both of a pair prefer it, which for a normal cloud is always so.
 */
export function nearestGem(gems: readonly Point[], [x, y]: Point): number {
  const far = gems.map(([a, b]) => (a - x) ** 2 + (b - y) ** 2);
  return far.reduce((best, d, i) => (d < far[best] - TIE ? i : best), 0);
}
