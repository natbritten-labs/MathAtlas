/**
 * Spectrum auctions.
 *
 * 1. The simultaneous ascending auction (SAA), designed by Milgrom, Wilson
 *    and McAfee for the FCC in 1994: every licence is open at once and
 *    bidding continues on all of them until a round passes with no new bid.
 *    Two regional licences, A and B. Two local bidders want one each; a
 *    national bidder values the pair far above the two separately. To win
 *    the pair she has to push both prices past what each local will pay,
 *    and if one local holds out she may be left holding a single licence
 *    she has overpaid for: the exposure problem.
 *
 * 2. A package (combinatorial) clock, where the national bidder can bid on
 *    "A and B or nothing". It removes exposure.
 *
 * 3. The reverse clock auction of the 2016–17 FCC incentive auction: offers
 *    to TV stations fall, each station may decline and stay on air, but only
 *    while it can still be fitted ("repacked") into the remaining channels
 *    without interference. Feasibility is a graph-colouring problem.
 */

// ── 1. Simultaneous ascending auction with exposure ──────────────────────

export interface SaaParams {
  /** the national bidder's value for one licence on its own */
  single: number;
  /** her value for both licences together */
  pair: number;
  /** the local bidders' values for A and for B */
  localA: number;
  localB: number;
  /** the national bidder keeps bidding while the total price of the pair is at most this */
  limit: number;
  /** bid increment */
  increment: number;
}

export type Holder = 'national' | 'local' | null;

interface SaaRound {
  priceA: number;
  priceB: number;
  holderA: Holder;
  holderB: Holder;
}

export interface SaaResult {
  rounds: SaaRound[];
  final: SaaRound;
  /** the national bidder's profit (negative = exposure loss) */
  nationalProfit: number;
  /** total value realised by whoever ended up with the licences */
  welfare: number;
  /** the best possible total value */
  bestWelfare: number;
  exposed: boolean;
}

/**
 * Run the SAA round by round. Locals bid straightforwardly: if not the
 * standing high bidder on their licence and the next price is within their
 * value, they raise it. The national bidder raises both prices while
 * (price A + price B + an increment) stays within her limit; once past it she
 * stops bidding, but standing high bids are binding.
 */
export function runSaa(p: SaaParams, maxRounds = 2000): SaaResult {
  const inc = Math.max(1e-3, p.increment);
  let s: SaaRound = { priceA: 0, priceB: 0, holderA: null, holderB: null };
  const rounds: SaaRound[] = [s];
  for (let r = 0; r < maxRounds; r++) {
    const next = { ...s };
    let bid = false;
    // the national bidder bids on any licence she is not winning, if the total stays in her limit
    const nationalWants = (lic: 'A' | 'B') => {
      const total = s.priceA + s.priceB + inc;
      return (lic === 'A' ? s.holderA : s.holderB) !== 'national' && total <= p.limit + 1e-9;
    };
    const localWants = (lic: 'A' | 'B') => {
      const holder = lic === 'A' ? s.holderA : s.holderB;
      const price = lic === 'A' ? s.priceA : s.priceB;
      const value = lic === 'A' ? p.localA : p.localB;
      return holder !== 'local' && price + inc <= value + 1e-9;
    };
    for (const lic of ['A', 'B'] as const) {
      const n = nationalWants(lic);
      const l = localWants(lic);
      if (!n && !l) continue;
      bid = true;
      // whoever is not holding the licence raises it; on an untouched licence the national bidder goes first
      const who: Holder = l && (!n || (lic === 'A' ? s.holderA : s.holderB) === 'national') ? 'local' : 'national';
      if (lic === 'A') {
        next.priceA = s.holderA === null && s.priceA === 0 ? inc : s.priceA + inc;
        next.holderA = who;
      } else {
        next.priceB = s.holderB === null && s.priceB === 0 ? inc : s.priceB + inc;
        next.holderB = who;
      }
    }
    if (!bid) break;
    s = next;
    rounds.push(s);
  }
  const held = (s.holderA === 'national' ? 1 : 0) + (s.holderB === 'national' ? 1 : 0);
  const paid = (s.holderA === 'national' ? s.priceA : 0) + (s.holderB === 'national' ? s.priceB : 0);
  const nationalValue = held === 2 ? p.pair : held === 1 ? p.single : 0;
  const welfare = nationalValue + (s.holderA === 'local' ? p.localA : 0) + (s.holderB === 'local' ? p.localB : 0);
  return {
    rounds,
    final: s,
    nationalProfit: nationalValue - paid,
    welfare,
    bestWelfare: Math.max(p.pair, p.localA + p.localB, p.single + Math.max(p.localA, p.localB)),
    exposed: held === 1 && nationalValue - paid < 0,
  };
}

/**
 * The package alternative: the national bidder bids only on the pair, the
 * locals on single licences, and the pair goes to whichever side values it
 * more, at the price the losing side was willing to pay (an ascending
 * package clock ends where the weaker side drops out).
 */
export function packageOutcome(p: Pick<SaaParams, 'pair' | 'localA' | 'localB'>): { nationalWins: boolean; price: number; nationalProfit: number; welfare: number } {
  const locals = p.localA + p.localB;
  const nationalWins = p.pair > locals;
  return {
    nationalWins,
    price: nationalWins ? locals : p.pair,
    nationalProfit: nationalWins ? p.pair - locals : 0,
    welfare: Math.max(p.pair, locals),
  };
}

/**
 * Monte Carlo over local values uniform on [0, localMax]: the national
 * bidder's expected profit, the chance she is left exposed, and the share
 * of the best possible value realised, for a given bidding limit.
 */
export function saaStats(
  base: Omit<SaaParams, 'localA' | 'localB' | 'limit'>,
  limit: number,
  draws: readonly (readonly [number, number])[]
): { profit: number; exposure: number; efficiency: number } {
  let profit = 0;
  let exposure = 0;
  let welfare = 0;
  let best = 0;
  for (const [a, b] of draws) {
    const r = runSaa({ ...base, localA: a, localB: b, limit });
    profit += r.nationalProfit;
    if (r.exposed) exposure++;
    welfare += r.welfare;
    best += r.bestWelfare;
  }
  const n = Math.max(1, draws.length);
  return { profit: profit / n, exposure: exposure / n, efficiency: best > 0 ? welfare / best : 1 };
}

// ── 3. The incentive auction's reverse clock ─────────────────────────────

export interface Station {
  id: number;
  x: number;
  y: number;
  /** what staying on air is worth to the owner (the lowest offer it would accept to leave) */
  value: number;
  /** the FCC's "volume": bigger, more interfering stations get proportionally bigger offers */
  volume: number;
}

/** Adjacency lists of an interference graph: stations closer than `radius` cannot share a channel. */
export function interferenceGraph(stations: readonly Station[], radius: number): number[][] {
  return stations.map((s, i) =>
    stations.flatMap((t, j) => (i !== j && Math.hypot(s.x - t.x, s.y - t.y) < radius ? [j] : []))
  );
}

/**
 * Can `onAir` stations be given channels 0..channels−1 with no two
 * neighbours sharing one? Exact backtracking search (graph colouring),
 * largest-degree first. Returns an assignment or null.
 */
export function repack(onAir: readonly number[], graph: readonly number[][], channels: number): Map<number, number> | null {
  if (onAir.length === 0) return new Map();
  if (channels <= 0) return null;
  const set = new Set(onAir);
  const order = onAir.slice().sort((a, b) => graph[b].filter((j) => set.has(j)).length - graph[a].filter((j) => set.has(j)).length);
  const colour = new Map<number, number>();
  const place = (k: number): boolean => {
    if (k === order.length) return true;
    const v = order[k];
    const used = new Set(graph[v].filter((j) => colour.has(j)).map((j) => colour.get(j)!));
    for (let c = 0; c < channels; c++) {
      if (used.has(c)) continue;
      colour.set(v, c);
      if (place(k + 1)) return true;
      colour.delete(v);
      // symmetry: trying a second fresh channel gives nothing new
      if (![...colour.values()].includes(c) && c > Math.max(-1, ...colour.values())) break;
    }
    return false;
  };
  return place(0) ? colour : null;
}

type StationStatus = 'bidding' | 'on-air' | 'frozen';

export interface ClockState {
  /** the clock's base price, falling from 1 to 0 */
  base: number;
  status: StationStatus[];
  /** the offer at which each frozen station was bought (0 otherwise) */
  payment: number[];
}

export function startReverseClock(stations: readonly Station[]): ClockState {
  return { base: 1, status: stations.map(() => 'bidding'), payment: stations.map(() => 0) };
}

/**
 * One tick of the reverse clock: lower the base price by `step`; a bidding
 * station whose offer (base × volume) has fallen below its value declines
 * and joins the on-air set, if it can still be repacked; a station that can
 * no longer be repacked is frozen at its current offer and will be paid it.
 * Stations are processed in order of how far the offer is below their value.
 */
export function tickReverseClock(stations: readonly Station[], graph: readonly number[][], channels: number, state: ClockState, step: number): ClockState {
  const status = state.status.slice();
  const payment = state.payment.slice();
  const base = Math.max(0, state.base - step);
  const onAir = () => status.flatMap((s, i) => (s === 'on-air' ? [i] : []));
  // freeze anyone who can no longer fit before the price moves
  const freezeCheck = (offerBase: number) => {
    for (let i = 0; i < stations.length; i++) {
      if (status[i] !== 'bidding') continue;
      if (!repack([...onAir(), i], graph, channels)) {
        status[i] = 'frozen';
        payment[i] = offerBase * stations[i].volume;
      }
    }
  };
  freezeCheck(state.base);
  const declining = stations
    .map((s, i) => ({ i, gap: s.value - base * s.volume }))
    .filter(({ i, gap }) => status[i] === 'bidding' && gap > 0)
    .sort((a, b) => b.gap - a.gap);
  for (const { i } of declining) {
    if (status[i] !== 'bidding') continue;
    if (repack([...onAir(), i], graph, channels)) status[i] = 'on-air';
    else {
      status[i] = 'frozen';
      payment[i] = state.base * stations[i].volume;
    }
  }
  freezeCheck(base);
  if (base === 0) {
    // the clock has run out: anyone still bidding would accept nothing, so they stay on air if they fit
    for (let i = 0; i < stations.length; i++) if (status[i] === 'bidding') status[i] = repack([...onAir(), i], graph, channels) ? 'on-air' : 'frozen';
  }
  return { base, status, payment };
}

/** Run the reverse clock to the end. */
export function runReverseClock(stations: readonly Station[], graph: readonly number[][], channels: number, step = 0.01): ClockState {
  let s = startReverseClock(stations);
  for (let t = 0; t < Math.ceil(1 / step) + 2 && s.status.includes('bidding'); t++) s = tickReverseClock(stations, graph, channels, s, step);
  return s;
}

/**
 * A seeded scatter of stations, with values and volumes, for the demo.
 * Stations are kept at least `minGap` apart (best of 60 tries each), so
 * their circles and offer labels do not pile on top of each other.
 */
export function makeStations(rand: () => number, count: number, minGap = 0.1): Station[] {
  const placed: { x: number; y: number }[] = [];
  return Array.from({ length: count }, (_, id) => {
    let best = { x: 0.5, y: 0.5, gap: -1 };
    for (let tries = 0; tries < 60 && best.gap < minGap; tries++) {
      const cx = 0.06 + 0.88 * rand();
      const cy = 0.08 + 0.84 * rand();
      const gap = Math.min(Infinity, ...placed.map((q) => Math.hypot(q.x - cx, q.y - cy)));
      if (gap > best.gap) best = { x: cx, y: cy, gap };
    }
    const { x, y } = best;
    placed.push({ x, y });
    const volume = 0.5 + rand();
    // a station's value is loosely related to its size, with plenty of noise
    const value = volume * (0.15 + 0.6 * rand());
    return { id, x, y, value, volume };
  });
}
