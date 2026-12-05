/**
 * Districting on a grid of voters. Each cell is one voter for party A or
 * party B; a plan assigns every cell to one of k districts of equal size,
 * and each district elects whoever wins most of its cells. Moving the lines
 * while the voters stay put changes the seats: pack a party's voters into a
 * few lopsided districts, or crack them thinly across many.
 */

export const GRID = 10;
export const DISTRICTS = 5;
export const DISTRICT_SIZE = (GRID * GRID) / DISTRICTS;

/** A town of party A voters around a river, in rural party B country: 44 A, 56 B. */
const VOTER_MAP = [
  'bbbaaabbbb',
  'bbaaaaabbb',
  'baaaaaabbb',
  'baaaaaaabb',
  'bbaaaaabbb',
  'bbbaaabbbb',
  'bbbbbbaaab',
  'bbbbbbaaaa',
  'babbbbaaab',
  'bbbbbaaaab',
];

/** 0 = party A, 1 = party B, row by row from the top. */
export const VOTERS: readonly number[] = VOTER_MAP.join('').split('').map((c) => (c === 'a' ? 0 : 1));

export function parsePlan(rows: readonly string[]): number[] {
  return rows.join('').split('').map(Number);
}

export interface DistrictTally {
  a: number;
  b: number;
  size: number;
}

export function districtTallies(voters: readonly number[], plan: readonly number[], k = DISTRICTS): DistrictTally[] {
  const t = Array.from({ length: k }, () => ({ a: 0, b: 0, size: 0 }));
  plan.forEach((d, i) => {
    if (d < 0 || d >= k) return;
    t[d].size++;
    if (voters[i] === 0) t[d].a++;
    else t[d].b++;
  });
  return t;
}

/** Seats won by each party; tied districts count for neither. */
export function seats(tallies: readonly DistrictTally[]): { a: number; b: number; tied: number } {
  let a = 0;
  let b = 0;
  let tied = 0;
  for (const t of tallies) {
    if (t.a > t.b) a++;
    else if (t.b > t.a) b++;
    else tied++;
  }
  return { a, b, tied };
}

/**
 * The efficiency gap (Stephanopoulos and McGhee, 2015): wasted votes for A
 * minus wasted votes for B, over all votes. A vote is wasted if it was cast
 * for a loser, or for a winner beyond the half needed to win. Positive
 * values mean A wasted more, so the plan tilts toward B.
 */
export function efficiencyGap(tallies: readonly DistrictTally[]): number {
  let wa = 0;
  let wb = 0;
  let total = 0;
  for (const t of tallies) {
    const n = t.a + t.b;
    total += n;
    if (t.a > t.b) {
      wa += t.a - n / 2;
      wb += t.b;
    } else if (t.b > t.a) {
      wb += t.b - n / 2;
      wa += t.a;
    }
  }
  return total ? (wa - wb) / total : 0;
}

/** Is district d one connected piece (edge-adjacent cells)? Empty districts count as not contiguous. */
export function isContiguous(plan: readonly number[], d: number, width = GRID): boolean {
  const cells = plan.map((x, i) => (x === d ? i : -1)).filter((i) => i >= 0);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const i = stack.pop()!;
    for (const j of neighbours(i, width, plan.length / width)) {
      if (plan[j] === d && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === cells.length;
}

function neighbours(i: number, width = GRID, height = GRID): number[] {
  const x = i % width;
  const y = Math.floor(i / width);
  const out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < width - 1) out.push(i + 1);
  if (y > 0) out.push(i - width);
  if (y < height - 1) out.push(i + width);
  return out;
}

/** A plan is legal when every district has exactly the target size and is contiguous. */
export function isLegalPlan(plan: readonly number[], k = DISTRICTS, size = DISTRICT_SIZE): boolean {
  const t = new Array<number>(k).fill(0);
  for (const d of plan) {
    if (d < 0 || d >= k) return false;
    t[d]++;
  }
  return t.every((s) => s === size) && t.every((_, d) => isContiguous(plan, d));
}

/** Each district's share for A. */
export function districtShares(tallies: readonly DistrictTally[]): number[] {
  return tallies.map((t) => (t.a + t.b ? t.a / (t.a + t.b) : 0.5));
}

/**
 * The seats–votes curve under uniform swing: shift every district's A
 * share by the same amount so the statewide share is `v`, and count the
 * districts where A is above one half (ties count half a seat).
 */
export function seatsAtVoteShare(shares: readonly number[], baseShare: number, v: number): number {
  const shift = v - baseShare;
  return shares.reduce((s, x) => {
    const y = x + shift;
    return s + (y > 0.5 + 1e-9 ? 1 : Math.abs(y - 0.5) <= 1e-9 ? 0.5 : 0);
  }, 0);
}

/**
 * The statewide vote share a party needs, under uniform swing, to win a
 * majority of seats: it wins whenever its share is strictly above the
 * returned value. Party 0 is A, party 1 is B; `baseShare` is A's share.
 */
export function majorityThreshold(shares: readonly number[], baseShare: number, party: 0 | 1): number {
  const own = shares.map((x) => (party === 0 ? x : 1 - x)).sort((p, q) => q - p);
  const base = party === 0 ? baseShare : 1 - baseShare;
  const needed = Math.floor(shares.length / 2) + 1;
  // the party takes its needed-th best district once that district passes one half
  return base + 0.5 - own[needed - 1];
}

/**
 * Which party the map favours, judged by who needs the smaller vote share
 * for a majority of seats. Gaps within `tolerance` count as even.
 */
export function majorityHeadStart(shares: readonly number[], baseShare: number, tolerance = 0.03): 'A' | 'B' | null {
  const gap = majorityThreshold(shares, baseShare, 1) - majorityThreshold(shares, baseShare, 0);
  return gap > tolerance + 1e-9 ? 'A' : gap < -tolerance - 1e-9 ? 'B' : null;
}

/**
 * One step of the ReCom Markov chain (DeFord, Duchin and Solomon, 2019):
 * merge two neighbouring districts, draw a random spanning tree of the
 * merged region, and cut it at an edge that leaves two equal halves.
 * Returns a new plan, or the same plan if no balanced cut was found.
 */
export function recomStep(plan: readonly number[], rand: () => number, width = GRID): number[] {
  const height = plan.length / width;
  // a random cut edge picks the pair of districts to merge
  const cut: [number, number][] = [];
  plan.forEach((d, i) => {
    for (const j of neighbours(i, width, height)) if (j > i && plan[j] !== d) cut.push([i, j]);
  });
  if (!cut.length) return [...plan];
  const [ci, cj] = cut[Math.floor(rand() * cut.length)];
  const d1 = plan[ci];
  const d2 = plan[cj];
  const cells = plan.map((d, i) => (d === d1 || d === d2 ? i : -1)).filter((i) => i >= 0);
  const target = cells.length / 2;
  const inRegion = new Set(cells);
  for (let attempt = 0; attempt < 12; attempt++) {
    // random spanning tree: Kruskal with random edge order
    const edges: [number, number][] = [];
    for (const i of cells) for (const j of neighbours(i, width, height)) if (j > i && inRegion.has(j)) edges.push([i, j]);
    for (let e = edges.length - 1; e > 0; e--) {
      const f = Math.floor(rand() * (e + 1));
      [edges[e], edges[f]] = [edges[f], edges[e]];
    }
    const parent = new Map(cells.map((c) => [c, c]));
    const find = (x: number): number => {
      while (parent.get(x) !== x) {
        parent.set(x, parent.get(parent.get(x)!)!);
        x = parent.get(x)!;
      }
      return x;
    };
    const adj = new Map<number, number[]>(cells.map((c) => [c, []]));
    for (const [a, b] of edges) {
      const ra = find(a);
      const rb = find(b);
      if (ra === rb) continue;
      parent.set(ra, rb);
      adj.get(a)!.push(b);
      adj.get(b)!.push(a);
    }
    // subtree sizes from a root; an edge (child, parent) with subtree = target is a balanced cut
    const root = cells[0];
    const order: number[] = [];
    const par = new Map<number, number>([[root, -1]]);
    const stack = [root];
    while (stack.length) {
      const v = stack.pop()!;
      order.push(v);
      for (const w of adj.get(v)!) if (!par.has(w)) {
        par.set(w, v);
        stack.push(w);
      }
    }
    const size = new Map<number, number>();
    for (let k = order.length - 1; k >= 0; k--) {
      const v = order[k];
      size.set(v, 1 + adj.get(v)!.reduce((s, w) => (par.get(w) === v ? s + size.get(w)! : s), 0));
    }
    const balanced = order.filter((v) => v !== root && size.get(v) === target);
    if (!balanced.length) continue;
    const pick = balanced[Math.floor(rand() * balanced.length)];
    // everything in pick's subtree goes to d1, the rest to d2
    const next = [...plan];
    for (const c of cells) next[c] = d2;
    const sub = [pick];
    while (sub.length) {
      const v = sub.pop()!;
      next[v] = d1;
      for (const w of adj.get(v)!) if (par.get(w) === v) sub.push(w);
    }
    return next;
  }
  return [...plan];
}

/**
 * Legal plans for VOTERS, found by searching the ReCom chain for compact
 * plans with a given result. Party A has 44% of the votes throughout.
 */
export const PLAN_PRESETS: readonly { id: string; name: string; plan: readonly number[] }[] = [
  {
    id: 'blocks',
    name: 'Compact blocks',
    plan: parsePlan(['3333333333', '3333333333', '1111122222', '1111122222', '1111122222', '1111122222', '0000044444', '0000044444', '0000044444', '0000044444']),
  },
  {
    id: 'stripes',
    name: 'Even stripes',
    plan: parsePlan(['0000000000', '0000000000', '1111111111', '1111111111', '2222222222', '2222222222', '3333333333', '3333333333', '4444444444', '4444444444']),
  },
  {
    id: 'favour-a',
    name: 'Drawn for A',
    plan: parsePlan(['0000000222', '0000000222', '0000002222', '1111112222', '1111111222', '1111111222', '3333344444', '3333344444', '3333344444', '3333344444']),
  },
  {
    id: 'favour-b',
    name: 'Drawn for B',
    plan: parsePlan(['1112222222', '1112222222', '1111422222', '1111440020', '1111440000', '4114440000', '4444443000', '4444433300', '3333333300', '3333333300']),
  },
];
