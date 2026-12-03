import { permutations, type Profile } from './profiles';
import { RANKED_RULES, approvalWinner, type RuleId } from './rules';

/**
 * Spatial voting: voters and candidates are points in an issue space, and
 * every voter ranks the candidates by distance, nearest first. In one
 * dimension this is a left–right line; in two it is a plane of issues.
 */

export type Point = readonly [number, number];

/**
 * n unit-variance 2D normal offsets laid out deterministically: radii at
 * evenly spaced quantiles of the radial distribution, angles stepping by
 * the golden angle. A smooth stand-in for a random sample, so a Yee map has
 * no speckle.
 */
export function gaussianOffsets(n: number): Point[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt(-2 * Math.log(1 - (i + 0.5) / n));
    return [r * Math.cos(i * golden), r * Math.sin(i * golden)] as Point;
  });
}

/** Candidates in order of distance from the voter at (x, y), nearest first. */
export function rankByDistance(candidates: readonly Point[], x: number, y: number): number[] {
  const d = candidates.map(([cx, cy]) => (cx - x) ** 2 + (cy - y) ** 2);
  return candidates.map((_, i) => i).sort((a, b) => d[a] - d[b] || a - b);
}

export interface Electorate {
  profile: Profile;
  /** approval totals: each voter approves every candidate nearer than their average distance */
  approvals: number[];
  voters: Point[];
}

/**
 * The electorate of a Gaussian blob centred at (cx, cy) with spread sigma:
 * its ranked ballots grouped by ranking, and its approval totals.
 */
export function electorate(candidates: readonly Point[], cx: number, cy: number, offsets: readonly Point[], sigma: number): Electorate {
  const ev = makeYeeEvaluator(candidates, offsets, sigma);
  ev.tally(cx, cy);
  return {
    profile: { m: candidates.length, ballots: ev.ballots, counts: Array.from(ev.counts) },
    approvals: Array.from(ev.approvals),
    voters: offsets.map(([dx, dy]) => [cx + sigma * dx, cy + sigma * dy] as Point),
  };
}

/**
 * A fast evaluator for Yee diagrams: for an electorate centred at (cx, cy)
 * it tallies ballots into reusable buffers, then reports each rule's winner.
 */
export function makeYeeEvaluator(candidates: readonly Point[], offsets: readonly Point[], sigma: number) {
  const m = candidates.length;
  const ballots = permutations(m);
  const lookup = new Int16Array(m ** m).fill(-1);
  ballots.forEach((r, i) => (lookup[r.reduce((k, c) => k * m + c, 0)] = i));
  const counts = new Float64Array(ballots.length);
  const approvals = new Float64Array(m);
  const profile: Profile = { m, ballots, counts };
  const d = new Float64Array(m);
  const order = new Int8Array(m);

  function tally(cx: number, cy: number) {
    counts.fill(0);
    approvals.fill(0);
    for (const [ox, oy] of offsets) {
      const x = cx + sigma * ox;
      const y = cy + sigma * oy;
      let mean = 0;
      for (let i = 0; i < m; i++) {
        d[i] = Math.hypot(candidates[i][0] - x, candidates[i][1] - y);
        mean += d[i];
        order[i] = i;
      }
      mean /= m;
      // insertion sort of m ≤ 6 candidates by distance
      for (let i = 1; i < m; i++) {
        const c = order[i];
        let j = i - 1;
        while (j >= 0 && d[order[j]] > d[c]) {
          order[j + 1] = order[j];
          j--;
        }
        order[j + 1] = c;
      }
      let key = 0;
      for (let i = 0; i < m; i++) key = key * m + order[i];
      counts[lookup[key]] += 1;
      for (let i = 0; i < m; i++) if (d[i] < mean || i === order[0]) approvals[i] += 1;
    }
  }

  function winner(rule: RuleId): number {
    return rule === 'approval' ? approvalWinner(approvals) : RANKED_RULES[rule](profile);
  }

  return { tally, winner, ballots, counts, approvals };
}

// ——— One dimension ———

export function median(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
}

/** Vote shares on a line: each voter backs the nearest position, splitting exact ties. */
export function voteShares1D(voters: readonly number[], positions: readonly number[]): number[] {
  const shares = new Array<number>(positions.length).fill(0);
  for (const v of voters) {
    let best = Infinity;
    const near: number[] = [];
    positions.forEach((p, i) => {
      const dist = Math.abs(p - v);
      if (dist < best - 1e-12) {
        best = dist;
        near.length = 0;
        near.push(i);
      } else if (Math.abs(dist - best) <= 1e-12) near.push(i);
    });
    for (const i of near) shares[i] += 1 / near.length;
  }
  return shares.map((s) => s / voters.length);
}

/**
 * Candidate `who`'s best position on `grid` given everyone else's, keeping
 * its current spot unless a move strictly gains. Ties between equally good
 * moves go to the one nearest its current position.
 */
export function bestResponse1D(voters: readonly number[], positions: readonly number[], who: number, grid: readonly number[]): number {
  const shareAt = (g: number) => voteShares1D(voters, positions.map((p, i) => (i === who ? g : p)))[who];
  const current = shareAt(positions[who]);
  const shares = grid.map(shareAt);
  const top = Math.max(...shares);
  if (top <= current + 1e-9) return positions[who];
  let best = -1;
  grid.forEach((g, i) => {
    if (shares[i] >= top - 1e-9 && (best < 0 || Math.abs(g - positions[who]) < Math.abs(grid[best] - positions[who]))) best = i;
  });
  return grid[best];
}

export type VoterShape = 'uniform' | 'centrist' | 'skewed' | 'polarized';

/** n voter positions on [0, 1] at evenly spaced quantiles of a chosen distribution. */
export function voterLine(shape: VoterShape, n: number): number[] {
  const cdf: Record<VoterShape, (x: number) => number> = {
    uniform: (x) => x,
    centrist: (x) => normalCdf((x - 0.5) / 0.14),
    skewed: (x) => 1 - (1 - x) ** 2.6,
    polarized: (x) => 0.5 * normalCdf((x - 0.24) / 0.08) + 0.5 * normalCdf((x - 0.76) / 0.08),
  };
  const F = cdf[shape];
  const lo = F(0);
  const hi = F(1);
  return Array.from({ length: n }, (_, i) => {
    const target = lo + ((i + 0.5) / n) * (hi - lo);
    let a = 0;
    let b = 1;
    for (let k = 0; k < 40; k++) {
      const mid = (a + b) / 2;
      if (F(mid) < target) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  });
}

function normalCdf(z: number): number {
  // Abramowitz–Stegun 7.1.26 via erf
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

// ——— Two dimensions: median lines, the yolk, and win sets ———

export interface MedianLine {
  /** unit normal */
  u: Point;
  /** the line is { p : p · u = c } */
  c: number;
}

/**
 * Median lines in k evenly spaced directions: each splits the voters so
 * that at most half lie strictly on either side.
 */
export function medianLines(voters: readonly Point[], k: number): MedianLine[] {
  return Array.from({ length: k }, (_, i) => {
    const t = (Math.PI * i) / k;
    const u: Point = [Math.cos(t), Math.sin(t)];
    return { u, c: median(voters.map(([x, y]) => x * u[0] + y * u[1])) };
  });
}

/**
 * The yolk: the smallest circle that touches every median line. Its centre
 * minimises the largest distance to a median line, a convex problem solved
 * here by compass search over the sampled lines.
 */
export function yolk(voters: readonly Point[], k = 180): { center: Point; radius: number } {
  const lines = medianLines(voters, k);
  const f = (x: number, y: number) => lines.reduce((mx, { u, c }) => Math.max(mx, Math.abs(x * u[0] + y * u[1] - c)), 0);
  let x = voters.reduce((s, v) => s + v[0], 0) / voters.length;
  let y = voters.reduce((s, v) => s + v[1], 0) / voters.length;
  let best = f(x, y);
  let step = Math.max(1e-3, best);
  const dirs = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
  while (step > 1e-7) {
    let moved = false;
    for (const [dx, dy] of dirs) {
      const v = f(x + step * dx, y + step * dy);
      if (v < best - 1e-12) {
        x += step * dx;
        y += step * dy;
        best = v;
        moved = true;
        break;
      }
    }
    if (!moved) step /= 2;
  }
  return { center: [x, y], radius: best };
}

/** Number of voters strictly closer to y than to x. */
export function supporters(voters: readonly Point[], y: Point, x: Point): number {
  let n = 0;
  for (const [vx, vy] of voters) if ((vx - y[0]) ** 2 + (vy - y[1]) ** 2 < (vx - x[0]) ** 2 + (vy - x[1]) ** 2 - 1e-12) n++;
  return n;
}

/** Does a strict majority of voters prefer y to x? */
export function beats(voters: readonly Point[], y: Point, x: Point): boolean {
  return supporters(voters, y, x) > voters.length / 2;
}

/**
 * McKelvey's chaos theorem made concrete: a chain of proposals from `start`
 * to `target`, each beating the one before by majority rule. Reflecting
 * the status quo across a median line (nudged toward it) gives a point
 * that at least half the voters plus the ones on the line prefer, so it
 * wins. The agenda setter reflects across whichever median line carries her
 * farthest from the yolk's centre c, gaining up to the yolk's diameter each
 * step, until the target is closer to c by more than that diameter, at
 * which point the target itself beats the status quo.
 */
export function mckelveyPath(voters: readonly Point[], start: Point, target: Point, maxSteps = 200): Point[] {
  const { center } = yolk(voters, 90);
  const lines = medianLines(voters, 360);
  const path: Point[] = [start];
  let x = start;
  const fromCenter = (p: Point) => Math.hypot(p[0] - center[0], p[1] - center[1]);
  for (let step = 0; step < maxSteps; step++) {
    if (beats(voters, target, x)) {
      path.push(target);
      return path;
    }
    let best: Point | null = null;
    for (const { u, c } of lines) {
      const d = x[0] * u[0] + x[1] * u[1] - c;
      if (Math.abs(d) < 1e-9) continue;
      const t = 2 * (d - Math.sign(d) * 1e-7 * Math.max(1, Math.abs(d)));
      const y: Point = [x[0] - t * u[0], x[1] - t * u[1]];
      if (beats(voters, y, x) && (!best || fromCenter(y) > fromCenter(best))) best = y;
    }
    if (!best) return path;
    x = best;
    path.push(x);
  }
  return path;
}
