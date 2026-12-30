/** Raises a country and runs its economy, out of the way of the picture */
import { DataUtils } from 'three/src/extras/DataUtils.js';
import { createEconomy, type Economy } from '@/lib/economic-geography/many-towns';
import { COLS, createCountry, FINE, ROWS, type Country } from '@/lib/economic-geography/night-country';
import { seededRandom } from '@/lib/economic-geography/zipf';
import { layStreets } from './streets';

export interface Ask {
  /** Raise this country first */
  seed?: number;
  /** Lights for the workshop workers, and for the farmers */
  lights?: [number, number];
  /** Then take this many steps, which may be none, at this transport cost */
  steps: number;
  cost: number;
  /** Most of the nearest town moves to this cell */
  move?: number;
  /** Lay the streets of the towns in these cells, with at most so many lamps in each */
  streets?: number[];
  lamps?: number;
}
export interface Land {
  /** Height and its two slopes, in half precision, COLS·FINE × ROWS·FINE */
  terrain: Uint16Array;
  villages: Float32Array;
  rivers: Float32Array;
  roadFrom: Int32Array;
  roadTo: Int32Array;
  lanes: Uint8Array;
  /** The cell each farmer's light is in */
  farms: Uint16Array;
}
export interface State {
  land?: Land;
  /** Workers' lights in each cell */
  sizes: Float32Array;
  /** The cell that each worker's light belongs to */
  homes: Uint16Array;
  /** Light thrown on the ground near and far, in half precision, GLOW cells a side */
  glow: Uint16Array;
  /** How bright each stretch of road is */
  busy: Float32Array;
  /** Where the roads pass in each cell, and which way: x, z, then a direction, or 0, 0 where they meet from all sides */
  bends: Float32Array;
  /** Cells of the towns, largest first */
  towns: number[];
  /** Lamps along the streets that were asked for: x, z, strength, and the size of town that lights them */
  streets?: { cell: number; lamps: Float32Array }[];
  /** How it went for the town that was moved, once that is clear */
  fate?: 'new' | 'old' | 'neither' | 'both';
}
/** Glow samples per cell */
export const GLOW = 2;
/** The sheet of the model is larger than the country, so that it does not meet itself round the edge */
const SHEET = 128;
const LEFT = (SHEET - COLS) / 2;
const TOP = (SHEET - ROWS) / 2;
const SIZE = COLS * ROWS;
/** The part of a town that moves when asked, and how many steps it may take to settle which place wins */
const MOVERS = 0.65;
const PATIENCE = 130;

const world = self as unknown as { onmessage: (e: MessageEvent<Ask>) => void; postMessage(m: State, t: Transferable[]): void };
let country: Country;
let economy: Economy;
let cells: Int32Array;        // cell of each place in the model
let residents: number[][];    // lights in each cell, the longest settled first
let homes: Uint16Array;
let farmLight: Float32Array;
let busy: Float32Array;
let rand = seededRandom(1);
let towns: number[] = [];
let contest: { from: number; to: number; size: number; steps: number } | null = null;

function raise(seed: number, [workers, farmers]: [number, number]): Land {
  country = createCountry(seed);
  rand = seededRandom(seed + 5);
  const sheet = new Float32Array(SHEET * SHEET);
  for (let c = 0; c < SIZE; c++) sheet[(Math.floor(c / COLS) + TOP) * SHEET + (c % COLS) + LEFT] = country.farmers[c];
  economy = createEconomy({ cols: SHEET, rows: SHEET, farmers: sheet, tau: 1 });
  cells = Int32Array.from(economy.land, (i) => (Math.floor(i / SHEET) - TOP) * COLS + (i % SHEET) - LEFT);
  contest = null;
  towns = [];
  busy = new Float32Array(country.roads.from.length);

  /** Deal out n lights so that each place gets its share, to the nearest light */
  const deal = (n: number) => {
    const list = new Uint16Array(n);
    let [sum, k] = [0, 0];
    for (let i = 0; i < cells.length; i++) {
      sum += economy.farmers[i];
      while (k < n && k + 0.5 < sum * n) list[k++] = cells[i];
    }
    return list.fill(cells[0], k);
  };
  homes = deal(workers);
  residents = Array.from({ length: SIZE }, () => []);
  homes.forEach((c, light) => residents[c].push(light));
  const farms = deal(farmers);
  farmLight = new Float32Array(SIZE);
  farms.forEach((c) => farmLight[c]++);

  const [wide, tall] = [COLS * FINE, ROWS * FINE];
  const terrain = new Uint16Array(4 * wide * tall);
  const at = (x: number, y: number) => country.heights[Math.min(tall - 1, Math.max(0, y)) * wide + Math.min(wide - 1, Math.max(0, x))];
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
    const i = 4 * (y * wide + x);
    terrain[i] = DataUtils.toHalfFloat(at(x, y));
    terrain[i + 1] = DataUtils.toHalfFloat(((Math.max(0, at(x + 1, y)) - Math.max(0, at(x - 1, y))) * FINE) / 2);
    terrain[i + 2] = DataUtils.toHalfFloat(((Math.max(0, at(x, y + 1)) - Math.max(0, at(x, y - 1))) * FINE) / 2);
  }
  return { terrain, villages: country.villages.slice(), rivers: country.rivers, roadFrom: country.roads.from, roadTo: country.roads.to, lanes: country.roads.lanes, farms };
}

/** Lights leave the places that shrink for the places that grow, preferring one that is near */
function resettle(sizes: Float32Array) {
  const wanted: number[] = [];
  const room = new Int32Array(SIZE);
  for (const c of cells) {
    room[c] = Math.floor(sizes[c]) - residents[c].length;
    if (room[c] > 0) wanted.push(c);
  }
  for (const c of cells) {
    for (let over = residents[c].length - Math.ceil(sizes[c] + 0.5); over > 0 && wanted.length; over--) {
      let [best, bestAt, bestFar] = [-1, -1, Infinity];
      for (let tries = 0; tries < 14; tries++) {
        const at = Math.floor(rand() * wanted.length);
        const to = wanted[at];
        const far = Math.hypot((to % COLS) - (c % COLS), Math.floor(to / COLS) - Math.floor(c / COLS));
        if (far < bestFar) [best, bestAt, bestFar] = [to, at, far];
      }
      const light = residents[c].shift()!;
      residents[best].push(light);
      homes[light] = best;
      if (--room[best] <= 0) { wanted[bestAt] = wanted[wanted.length - 1]; wanted.pop(); }
    }
  }
}

/** Places larger than every neighbour, and many times larger than an even share */
function findTowns(share: Float32Array) {
  const towns: number[] = [];
  for (const c of cells) {
    if (share[c] * cells.length < 9) continue;
    let top = true;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (share[c + dy * COLS + dx] > share[c]) top = false;
    if (top) towns.push(c);
  }
  return towns.sort((a, b) => share[b] - share[a]);
}

function shine(sizes: Float32Array) {
  const [wide, tall] = [COLS * GLOW, ROWS * GLOW];
  const [near, far] = [new Float32Array(wide * tall), new Float32Array(wide * tall)];
  for (const c of cells) {
    const light = sizes[c] + 0.5 * farmLight[c];
    const [x, y] = [country.villages[2 * c] * GLOW - 0.5, country.villages[2 * c + 1] * GLOW - 0.5];
    // As wide as the town itself, which covers ground in proportion to its lights
    const s = GLOW * (0.45 + 0.022 * Math.sqrt(sizes[c]));
    const reach = Math.ceil(2.6 * s);
    for (let j = Math.max(0, Math.ceil(y - reach)); j <= Math.min(tall - 1, y + reach); j++) {
      for (let i = Math.max(0, Math.ceil(x - reach)); i <= Math.min(wide - 1, x + reach); i++) {
        near[j * wide + i] += (light * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (2 * s * s))) / (s * s);
      }
    }
  }
  // Far light: the same, spread by three passes of a sliding average each way
  far.set(near);
  const r = 4 * GLOW;
  const line = new Float32Array(wide);
  const slide = (start: number, step: number, n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) line[i] = far[start + i * step];
    for (let i = 0; i < r; i++) sum += line[i];
    for (let i = 0; i < n; i++) {
      if (i + r < n) sum += line[i + r];
      if (i - r - 1 >= 0) sum -= line[i - r - 1];
      far[start + i * step] = sum / (2 * r + 1);
    }
  };
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < tall; y++) slide(y * wide, 1, wide);
    for (let x = 0; x < wide; x++) slide(x, wide, tall);
  }
  const glow = new Uint16Array(2 * wide * tall);
  for (let i = 0; i < near.length; i++) {
    glow[2 * i] = DataUtils.toHalfFloat(Math.max(0, near[i]));
    glow[2 * i + 1] = DataUtils.toHalfFloat(Math.max(0, far[i]));
  }
  return glow;
}

/** Roads turn gently: each point is drawn towards the middle of its busy neighbours, and only towns hold still */
function bendRoads(towns: number[]) {
  const { from, to, lanes } = country.roads;
  const bends = country.villages.slice();
  const held = new Uint8Array(SIZE);
  for (const c of towns) held[c] = 1;
  const used: number[] = [];
  for (let e = 0; e < busy.length; e++) if (busy[e] > 0.02 || lanes[e]) used.push(e);
  const weight = (e: number) => busy[e] * busy[e] + 0.01 * lanes[e];
  for (let round = 0; round < 5; round++) {
    const sum = new Float32Array(3 * SIZE);
    for (const e of used) {
      const [a, b, w] = [from[e], to[e], weight(e)];
      sum[3 * a] += w * bends[2 * b]; sum[3 * a + 1] += w * bends[2 * b + 1]; sum[3 * a + 2] += w;
      sum[3 * b] += w * bends[2 * a]; sum[3 * b + 1] += w * bends[2 * a + 1]; sum[3 * b + 2] += w;
    }
    for (const c of cells) {
      if (held[c] || !sum[3 * c + 2]) continue;
      for (let k = 0; k < 2; k++) bends[2 * c + k] += 0.5 * (sum[3 * c + k] / sum[3 * c + 2] - bends[2 * c + k]);
    }
  }
  // Each place's two busiest neighbours give the direction of the road through it
  const best = new Int32Array(2 * SIZE).fill(-1);
  const load = new Float32Array(2 * SIZE);
  for (const e of used) for (const [c, other] of [[from[e], to[e]], [to[e], from[e]]]) {
    const w = weight(e);
    if (w > load[2 * c]) { load[2 * c + 1] = load[2 * c]; best[2 * c + 1] = best[2 * c]; load[2 * c] = w; best[2 * c] = other; }
    else if (w > load[2 * c + 1]) { load[2 * c + 1] = w; best[2 * c + 1] = other; }
  }
  const out = new Float32Array(4 * SIZE);
  for (let c = 0; c < SIZE; c++) {
    out[4 * c] = bends[2 * c];
    out[4 * c + 1] = bends[2 * c + 1];
    const [a, b] = [best[2 * c], best[2 * c + 1]];
    if (held[c] || a < 0 || b < 0) continue;
    const [dx, dz] = [bends[2 * a] - bends[2 * b], bends[2 * a + 1] - bends[2 * b + 1]];
    const long = Math.hypot(dx, dz) || 1;
    out[4 * c + 2] = dx / long;
    out[4 * c + 3] = dz / long;
  }
  return out;
}

function streetsOf(cell: number, size: number, most: number) {
  const { villages, rivers, heights, roads } = country;
  const [x, z] = [villages[2 * cell], villages[2 * cell + 1]];
  // Room for the town to grow by half
  const reach = Math.min(3.6, 0.058 * Math.sqrt(size));
  const ways: number[] = [];
  for (let e = 0; e < busy.length; e++) {
    const other = roads.from[e] === cell ? roads.to[e] : roads.to[e] === cell ? roads.from[e] : -1;
    if (other < 0 || busy[e] < 0.25) continue;
    const a = Math.atan2(villages[2 * other + 1] - z, villages[2 * other] - x);
    if (ways.every((w) => Math.cos(w - a) < 0.85)) ways.push(a);
  }
  const river: number[] = [];
  for (let i = 0; i < rivers.length; i += 5) if (Math.hypot(rivers[i] - x, rivers[i + 1] - z) < reach + 1) river.push(...rivers.subarray(i, i + 4));
  const isLand = (u: number, v: number) => (heights[Math.floor(v * FINE) * COLS * FINE + Math.floor(u * FINE)] ?? -1) > 0.012;
  return { cell, lamps: Float32Array.from(layStreets({ x, z, seed: cell + 1, reach, most, ways, isLand, river })) };
}

world.onmessage = ({ data }) => {
  const land = data.seed === undefined ? undefined : raise(data.seed, data.lights!);
  if (data.cost !== economy.cost) economy.setCost(data.cost);
  if (data.move !== undefined && towns.length) {
    const [x, y] = [data.move % COLS, Math.floor(data.move / COLS)];
    const apart = (t: number) => Math.hypot((t % COLS) - x, Math.floor(t / COLS) - y);
    const nearest = towns.reduce((a, b) => (apart(b) < apart(a) ? b : a));
    const [from, to] = [cells.indexOf(nearest), cells.indexOf(data.move)];
    contest = { from, to, size: economy.share[from], steps: 0 };
    economy.move(from, to, MOVERS);
  }
  for (let i = 0; i < data.steps; i++) economy.step(undefined, 2e-5);

  let fate: State['fate'];
  if (contest) {
    contest.steps += data.steps;
    const [old, fresh] = [contest.from, contest.to].map((i) => economy.share[i] > 0.12 * contest!.size);
    if (!old || !fresh || contest.steps > PATIENCE) {
      fate = fresh ? (old ? 'both' : 'new') : old ? 'old' : 'neither';
      contest = null;
    }
  }
  const share = new Float32Array(SIZE);
  for (let i = 0; i < cells.length; i++) share[cells[i]] = economy.share[i];
  const sizes = share.map((s) => s * homes.length);
  resettle(sizes);
  towns = findTowns(share);
  const cars = country.roads.traffic(towns.slice(0, 60), share);
  // Half a century of road building is not undone in a day: brightness follows the traffic with a delay
  const follow = data.steps > 100 ? 1 : 0.3;
  for (let e = 0; e < busy.length; e++) busy[e] += follow * (Math.min(1.4, Math.max(0, Math.log2(cars[e] / 5) / 6)) - busy[e]);
  const state: State = { land, sizes, homes: homes.slice(), glow: shine(sizes), busy: busy.slice(), bends: bendRoads(towns), towns, fate,
    streets: data.streets?.map((c) => streetsOf(c, sizes[c], data.lamps!)),
  };
  world.postMessage(state, [state.sizes.buffer, state.homes.buffer, state.glow.buffer, state.busy.buffer, state.bends.buffer] as Transferable[]);
};
