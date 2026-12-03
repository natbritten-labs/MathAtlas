import { makeRng, shuffle, type Rng } from './stats';

/**
 * Sugarscape, after Joshua Epstein and Robert Axtell's "Growing Artificial
 * Societies" (1996). A wrap-around grid holds sugar, piled into two
 * mountains. Each agent has a vision (how many cells it can see along the
 * four grid directions) and a metabolism (sugar burned per step). Every
 * step, in random order, each agent looks around, moves to the best visible
 * unoccupied cell (nearest first if several are equally good), harvests all
 * its sugar and eats. Agents whose store runs out die. Sugar grows back by
 * a fixed amount per step up to each cell's capacity.
 *
 * Optional rules from the book: ageing with replacement (agents die at a
 * random maximum age and newcomers are born elsewhere), a second resource,
 * spice, piled on the other diagonal, and bilateral trade of sugar for spice.
 */

export interface SugarAgent {
  id: number;
  x: number;
  y: number;
  /** position before this step's move, for animation */
  px: number;
  py: number;
  sugar: number;
  spice: number;
  sugarMetabolism: number;
  spiceMetabolism: number;
  vision: number;
  age: number;
  maxAge: number;
}

export interface SugarscapeOptions {
  size: number;
  agents: number;
  /** sugar (and spice) regrown per cell per step */
  growback: number;
  /** agents die at their maximum age and every death is replaced by a newcomer */
  replacement: boolean;
  maxAge: readonly [number, number];
  spice: boolean;
  trade: boolean;
  seed: number;
}

const SUGARSCAPE_DEFAULTS: SugarscapeOptions = {
  size: 50,
  agents: 400,
  growback: 1,
  replacement: false,
  maxAge: [60, 100],
  spice: false,
  trade: false,
  seed: 1,
};

/** One exchange between neighbours: `price` is spice paid per unit of sugar. */
export interface SugarTrade {
  a: number;
  b: number;
  price: number;
}

export interface Sugarscape {
  options: SugarscapeOptions;
  rng: Rng;
  sugarCapacity: Float32Array;
  sugar: Float32Array;
  spiceCapacity: Float32Array;
  spice: Float32Array;
  /** agent id + 1 at each cell, 0 if empty */
  occupant: Int32Array;
  agents: SugarAgent[];
  nextId: number;
  step: number;
  /** trades made during the last step */
  trades: SugarTrade[];
  /** deaths during the last step */
  starved: number;
  diedOfAge: number;
}

/**
 * Terraced mountains: level 4 near each peak, then 3, 2, 1 in rings, 0 far
 * away. The highest of the peaks' levels wins where rings overlap.
 */
export function mountainCapacity(size: number, peaks: readonly [number, number][]): Float32Array {
  const cap = new Float32Array(size * size);
  const s = size / 50;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let level = 0;
      for (const [cx, cy] of peaks) {
        const d = Math.hypot(x - cx, y - cy) / s;
        level = Math.max(level, d < 5 ? 4 : d < 10 ? 3 : d < 16 ? 2 : d < 23 ? 1 : 0);
      }
      cap[y * size + x] = level;
    }
  return cap;
}

const between = (rng: Rng, lo: number, hi: number) => lo + rng.int(hi - lo + 1);

function newAgent(s: Sugarscape, x: number, y: number): SugarAgent {
  const { rng, options } = s;
  const a: SugarAgent = {
    id: s.nextId++,
    x, y, px: x, py: y,
    sugar: between(rng, 5, 25),
    spice: options.spice ? between(rng, 5, 25) : 0,
    sugarMetabolism: between(rng, 1, 4),
    spiceMetabolism: options.spice ? between(rng, 1, 4) : 0,
    vision: between(rng, 1, 6),
    age: 0,
    maxAge: between(rng, options.maxAge[0], options.maxAge[1]),
  };
  s.occupant[y * options.size + x] = a.id + 1;
  return a;
}

/** A random empty cell, or −1 if the grid is full. */
function emptyCell(s: Sugarscape): number {
  const n = s.occupant.length;
  for (let t = 0; t < 200; t++) {
    const i = s.rng.int(n);
    if (!s.occupant[i]) return i;
  }
  for (let i = 0; i < n; i++) if (!s.occupant[i]) return i;
  return -1;
}

export function createSugarscape(opts: Partial<SugarscapeOptions> = {}): Sugarscape {
  const options = { ...SUGARSCAPE_DEFAULTS, ...opts };
  const { size } = options;
  const k = size / 50;
  const sugarCapacity = mountainCapacity(size, [[35 * k, 15 * k], [15 * k, 35 * k]]);
  const spiceCapacity = options.spice ? mountainCapacity(size, [[15 * k, 15 * k], [35 * k, 35 * k]]) : new Float32Array(size * size);
  const s: Sugarscape = {
    options,
    rng: makeRng(options.seed),
    sugarCapacity,
    sugar: sugarCapacity.slice(),
    spiceCapacity,
    spice: spiceCapacity.slice(),
    occupant: new Int32Array(size * size),
    agents: [],
    nextId: 0,
    step: 0,
    trades: [],
    starved: 0,
    diedOfAge: 0,
  };
  for (let n = 0; n < Math.min(options.agents, size * size); n++) {
    const i = emptyCell(s);
    s.agents.push(newAgent(s, i % size, Math.floor(i / size)));
  }
  // newcomers start at random ages so they do not all die in the same step
  if (options.replacement) for (const a of s.agents) a.age = s.rng.int(a.maxAge);
  return s;
}

/**
 * Epstein and Axtell's welfare for an agent holding w₁ sugar and w₂ spice:
 * W = w₁^(m₁/m) · w₂^(m₂/m) with m = m₁ + m₂. Without spice it is just sugar.
 */
export function welfare(a: SugarAgent, sugar = a.sugar, spice = a.spice): number {
  if (!a.spiceMetabolism) return sugar;
  const m = a.sugarMetabolism + a.spiceMetabolism;
  return Math.pow(Math.max(0, sugar), a.sugarMetabolism / m) * Math.pow(Math.max(0, spice), a.spiceMetabolism / m);
}

/**
 * Marginal rate of substitution: how many units of spice the agent would
 * give for one of sugar. It compares the steps until starvation in each:
 * (spice / spice metabolism) ÷ (sugar / sugar metabolism).
 */
export function mrs(a: SugarAgent, sugar = a.sugar, spice = a.spice): number {
  return (spice / a.spiceMetabolism) / (sugar / a.sugarMetabolism);
}

/** Movement rule M: go to the best visible free cell, nearest first, harvest it. */
function move(s: Sugarscape, a: SugarAgent) {
  const { size } = s.options;
  let best = welfare(a, a.sugar + s.sugar[a.y * size + a.x], a.spice + s.spice[a.y * size + a.x]);
  let bestDist = 0;
  let bx = a.x;
  let by = a.y;
  let ties = 1;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let d = 1; d <= a.vision; d++)
    for (const [dx, dy] of dirs) {
      const x = (a.x + dx * d + size) % size;
      const y = (a.y + dy * d + size) % size;
      const i = y * size + x;
      if (s.occupant[i]) continue;
      const w = welfare(a, a.sugar + s.sugar[i], a.spice + s.spice[i]);
      if (w > best + 1e-9) {
        best = w;
        bestDist = d;
        bx = x;
        by = y;
        ties = 1;
      } else if (Math.abs(w - best) <= 1e-9 && d === bestDist) {
        // equally good and equally near: pick uniformly among them
        ties++;
        if (s.rng.int(ties) === 0) {
          bx = x;
          by = y;
        }
      }
    }
  a.px = a.x;
  a.py = a.y;
  s.occupant[a.y * size + a.x] = 0;
  a.x = bx;
  a.y = by;
  const i = by * size + bx;
  s.occupant[i] = a.id + 1;
  a.sugar += s.sugar[i];
  a.spice += s.spice[i];
  s.sugar[i] = 0;
  s.spice[i] = 0;
}

/**
 * Trade rule T between neighbours a and b. The agent with the higher MRS
 * (relatively rich in spice) buys sugar with spice at the geometric mean of
 * the two MRSs, one unit at a time, while both gain welfare and their MRSs
 * do not cross.
 */
export function tradePair(a: SugarAgent, b: SugarAgent, record?: (price: number) => void): number {
  let trades = 0;
  for (let k = 0; k < 100; k++) {
    const ma = mrs(a);
    const mb = mrs(b);
    if (!(Math.abs(ma - mb) > 1e-9)) break;
    const buyer = ma > mb ? a : b;
    const seller = ma > mb ? b : a;
    const price = Math.sqrt(ma * mb);
    const sugarQty = price >= 1 ? 1 : 1 / price;
    const spiceQty = price >= 1 ? price : 1;
    const bSugar = buyer.sugar + sugarQty;
    const bSpice = buyer.spice - spiceQty;
    const sSugar = seller.sugar - sugarQty;
    const sSpice = seller.spice + spiceQty;
    if (bSpice <= 0 || sSugar <= 0) break;
    if (welfare(buyer, bSugar, bSpice) <= welfare(buyer) || welfare(seller, sSugar, sSpice) <= welfare(seller)) break;
    if (mrs(buyer, bSugar, bSpice) < mrs(seller, sSugar, sSpice)) break;
    buyer.sugar = bSugar;
    buyer.spice = bSpice;
    seller.sugar = sSugar;
    seller.spice = sSpice;
    trades++;
    record?.(price);
  }
  return trades;
}

/** Advance one step: move, harvest, eat, die (and be replaced), trade, grow back. */
export function sugarscapeStep(s: Sugarscape) {
  const { size, replacement, spice, trade, growback } = s.options;
  s.starved = 0;
  s.diedOfAge = 0;
  s.trades = [];
  const order = Array.from(s.agents.keys());
  shuffle(order, s.rng);
  const dead = new Set<number>();
  for (const k of order) {
    const a = s.agents[k];
    move(s, a);
    a.sugar -= a.sugarMetabolism;
    a.spice -= a.spiceMetabolism;
    a.age++;
    const starved = a.sugar < 0 || (spice && a.spice < 0);
    if (starved || (replacement && a.age >= a.maxAge)) {
      dead.add(k);
      s.occupant[a.y * size + a.x] = 0;
      if (starved) s.starved++;
      else s.diedOfAge++;
    }
  }
  if (dead.size) {
    const survivors = s.agents.filter((_, k) => !dead.has(k));
    if (replacement)
      for (let n = 0; n < dead.size; n++) {
        const i = emptyCell(s);
        if (i >= 0) survivors.push(newAgent(s, i % size, Math.floor(i / size)));
      }
    s.agents = survivors;
  }
  if (spice && trade) {
    const byId = new Map(s.agents.map((a) => [a.id, a]));
    const order2 = Array.from(s.agents.keys());
    shuffle(order2, s.rng);
    for (const k of order2) {
      const a = s.agents[k];
      // each neighbouring pair meets once per step, led by the lower id
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const id = s.occupant[((a.y + dy + size) % size) * size + ((a.x + dx + size) % size)] - 1;
        const b = id >= 0 ? byId.get(id) : undefined;
        if (!b || b.id < a.id) continue;
        tradePair(a, b, (price) => s.trades.push({ a: a.id, b: b.id, price }));
      }
    }
  }
  for (let i = 0; i < s.sugar.length; i++) {
    s.sugar[i] = Math.min(s.sugarCapacity[i], s.sugar[i] + growback);
    if (spice) s.spice[i] = Math.min(s.spiceCapacity[i], s.spice[i] + growback);
  }
  s.step++;
}

export interface SugarscapeSummary {
  population: number;
  meanVision: number;
  meanMetabolism: number;
}

export function summarize(s: Sugarscape): SugarscapeSummary {
  const n = s.agents.length;
  let v = 0;
  let m = 0;
  for (const a of s.agents) {
    v += a.vision;
    m += a.sugarMetabolism + a.spiceMetabolism;
  }
  return { population: n, meanVision: n ? v / n : 0, meanMetabolism: n ? m / n : 0 };
}

/** Each agent's wealth: its sugar, or sugar plus spice when there are two goods. */
export function wealths(s: Sugarscape): Float64Array {
  return Float64Array.from(s.agents, (a) => Math.max(0, a.sugar) + Math.max(0, a.spice));
}

/** Geometric mean of the prices in the last step's trades, or NaN if there were none. */
export function meanPrice(trades: readonly SugarTrade[]): number {
  if (!trades.length) return NaN;
  let l = 0;
  for (const t of trades) l += Math.log(t.price);
  return Math.exp(l / trades.length);
}
