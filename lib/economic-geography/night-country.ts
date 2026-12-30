/**
 * An imaginary country for the many-town model to happen in: a coast, mountains, rivers that drain to the sea,
 * villages, farmers, and the roads that people would take between any two places. Lengths are in cells.
 */
import { seededRandom } from './zipf';

export const COLS = 112;
export const ROWS = 80;
/** Height samples per cell */
export const FINE = 6;
/** Steps to the neighbours that a road or river can go to: eight, and for roads eight knight's moves as well */
const STEPS: [number, number][] = [[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2], [2, -1], [1, -2]];

export interface Country {
  /** Height at (COLS·FINE) × (ROWS·FINE) points, in cells; the sea is below 0 */
  heights: Float32Array;
  /** The village of each cell, somewhere in it: x, z */
  villages: Float32Array;
  /** How many farmers live in each cell; 0 at sea */
  farmers: Float32Array;
  /** River reaches: x, z, x, z, and how much land drains through */
  rivers: Float32Array;
  roads: Roads;
}

/** Smooth random hills, between about −1 and 1 */
function hills(seed: number) {
  const rand = seededRandom(seed);
  const table = Uint8Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [table[i], table[j]] = [table[j], table[i]];
  }
  const slopes = Float64Array.from({ length: 512 }, (_, i) => (i % 2 ? Math.sin : Math.cos)((2 * Math.PI * (i >> 1)) / 256));
  const corner = (i: number, j: number, x: number, y: number) => {
    const g = 2 * table[(table[i & 255] + j) & 255];
    return slopes[g] * x + slopes[g + 1] * y;
  };
  const noise = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j];
    const [a, b] = [u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10)];
    const top = corner(i, j, u, v) * (1 - a) + corner(i + 1, j, u - 1, v) * a;
    const bottom = corner(i, j + 1, u, v - 1) * (1 - a) + corner(i + 1, j + 1, u - 1, v - 1) * a;
    return 1.5 * (top * (1 - b) + bottom * b);
  };
  return (x: number, y: number, octaves: number, ridged = false) => {
    let [sum, size] = [0, 0.5];
    for (let o = 0; o < octaves; o++) {
      const n = noise(x, y);
      sum += size * (ridged ? 1 - 2 * Math.abs(n) : n);
      [x, y] = [1.62 * x - 1.18 * y + 17.3, 1.18 * x + 1.62 * y + 5.1];
      size *= 0.5;
    }
    return sum;
  };
}

/** Numbers handed back smallest first */
function smallestFirst(room: number) {
  const keys = new Float64Array(room);
  const items = new Int32Array(room);
  let size = 0;
  return {
    get size() { return size; },
    push(key: number, item: number) {
      let i = size++;
      while (i > 0) {
        const up = (i - 1) >> 1;
        if (keys[up] <= key) break;
        keys[i] = keys[up]; items[i] = items[up];
        i = up;
      }
      keys[i] = key; items[i] = item;
    },
    pop(): [number, number] {
      const first: [number, number] = [keys[0], items[0]];
      const [key, item] = [keys[--size], items[size]];
      let i = 0;
      for (;;) {
        let down = 2 * i + 1;
        if (down >= size) break;
        if (down + 1 < size && keys[down + 1] < keys[down]) down++;
        if (keys[down] >= key) break;
        keys[i] = keys[down]; items[i] = items[down];
        i = down;
      }
      keys[i] = key; items[i] = item;
      return first;
    },
  };
}

export function createCountry(seed: number): Country {
  const noise = hills(seed * 7919 + 13);
  const rand = seededRandom(seed * 104729 + 1);
  const [wide, tall] = [COLS * FINE, ROWS * FINE];
  const heights = new Float32Array(wide * tall);
  // A mountain range runs across the country at some angle, off to one side
  const angle = 0.5 + rand() * 2.1;
  const [ax, ay] = [Math.cos(angle), Math.sin(angle)];
  const off = (rand() < 0.5 ? -1 : 1) * (7 + 7 * rand());
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
    const [x, y] = [(i + 0.5) / FINE, (j + 0.5) / FINE];
    const [u, v] = [(x - COLS / 2) / (COLS / 2 - 3), (y - ROWS / 2) / (ROWS / 2 - 3)];
    const edge = Math.pow(Math.abs(u), 3) + Math.pow(Math.abs(v), 3);
    const [wx, wy] = [noise(x * 0.05 + 9, y * 0.05, 3), noise(x * 0.05, y * 0.05 + 31, 3)];
    const shore = 0.5 - 1.15 * edge + 1.15 * noise(x * 0.034 + wx * 0.7, y * 0.034 + wy * 0.7, 6);
    const along = (x - COLS / 2) * -ay + (y - ROWS / 2) * ax - off + 9 * wx;
    const inland = Math.min(1, Math.max(0, shore * 2.2));
    const range = Math.exp(-((along / 9) ** 2)) * inland;
    const crest = Math.max(0, 0.55 + noise(x * 0.11 + wx, y * 0.11 + wy, 5, true));
    const low = 0.28 * inland * (1 + 0.9 * noise(x * 0.13, y * 0.13 + 77, 4));
    heights[j * wide + i] = shore < 0 ? Math.max(-1, shore * 1.5) : 0.02 + low + 3.1 * range * crest * crest * 0.8;
  }
  const height = (x: number, y: number) => heights[Math.min(tall - 1, Math.max(0, Math.floor(y * FINE))) * wide + Math.min(wide - 1, Math.max(0, Math.floor(x * FINE)))];

  const size = COLS * ROWS;
  const villages = new Float32Array(2 * size);
  const land = new Uint8Array(size);
  for (let c = 0; c < size; c++) {
    const [x, y] = [c % COLS, Math.floor(c / COLS)];
    for (let tries = 0; tries < 6 && !land[c]; tries++) {
      villages[2 * c] = x + 0.5 + (rand() - 0.5) * 0.84;
      villages[2 * c + 1] = y + 0.5 + (rand() - 0.5) * 0.84;
      if (height(villages[2 * c], villages[2 * c + 1]) > 0.03) land[c] = 1;
    }
  }

  // ---- water runs down to the sea. Rising from the coast, each cell is reached from the one it drains into.
  const drain = new Int32Array(size).fill(-1);
  const order: number[] = [];
  const seenBy = new Uint8Array(size);
  const queue = smallestFirst(size * 9);
  for (let c = 0; c < size; c++) if (!land[c]) { seenBy[c] = 1; queue.push(-1, c); }
  while (queue.size) {
    const [level, c] = queue.pop();
    if (land[c]) order.push(c);
    const [x, y] = [c % COLS, Math.floor(c / COLS)];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (x + dx < 0 || x + dx >= COLS || y + dy < 0 || y + dy >= ROWS) continue;
      const to = c + dy * COLS + dx;
      if (seenBy[to]) continue;
      seenBy[to] = 1;
      drain[to] = c;
      queue.push(Math.max(level, height(villages[2 * to], villages[2 * to + 1])) + 1e-4 * rand(), to);
    }
  }
  const flow = new Float32Array(size).fill(1);
  for (let k = order.length - 1; k >= 0; k--) flow[drain[order[k]]] += flow[order[k]];
  const banks = new Float32Array(size);
  const river = (c: number) => land[c] === 1 && flow[c] > 26;
  // Rivers wander between villages, not through them, so their bends are smoothed apart from everything else
  const bends = villages.slice();
  for (let round = 0; round < 4; round++) for (const c of order) {
    if (!river(c) || !river(drain[c])) continue;
    const next = drain[c];
    for (let k = 0; k < 2; k++) {
      const middle = (bends[2 * c + k] + bends[2 * drain[next] + k]) / 2;
      bends[2 * next + k] += 0.4 * (middle - bends[2 * next + k]);
    }
  }
  /** The rivers that run into each place */
  const feeders: number[][] = Array.from({ length: size }, () => []);
  for (const c of order) if (river(c)) feeders[drain[c]].push(c);
  const reaches: number[] = [];
  const point = (c: number) => [bends[2 * c], bends[2 * c + 1]];
  const between = ([x, y]: number[], [u, v]: number[], t: number) => [x + (u - x) * t, y + (v - y) * t];
  for (const c of order) {
    if (!river(c)) continue;
    // A curve from halfway into this place to halfway out of it, so that one reach runs smoothly into the next
    const [here, next] = [point(c), point(drain[c])];
    const sources = feeders[c];
    const starts = sources.length ? sources.map((u) => between(point(u), here, 0.5)) : [here];
    const end = land[drain[c]] ? between(here, next, 0.5) : next;
    starts.forEach((start, k) => {
      let last = start;
      for (let i = 1; i <= 5; i++) {
        const now = between(between(start, here, i / 5), between(here, end, i / 5), i / 5);
        reaches.push(...last, ...now, sources.length ? flow[sources[k]] + ((flow[c] - flow[sources[k]]) * i) / 5 : flow[c]);
        last = now;
      }
    });
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const to = c + dy * COLS + dx;
      if (to >= 0 && to < size) banks[to] = Math.max(banks[to], Math.exp(-(dx * dx + dy * dy) / 2));
    }
  }

  // ---- farmers: most on low ground, a few more beside rivers, few in the mountains
  const farmers = new Float32Array(size);
  for (let c = 0; c < size; c++) {
    if (!land[c]) continue;
    const h = height(villages[2 * c], villages[2 * c + 1]);
    farmers[c] = (0.12 + 0.88 * Math.exp(-((h / 0.75) ** 2))) * (0.75 + 0.35 * banks[c]) * (0.85 + 0.3 * rand());
  }
  return { heights, villages, farmers, rivers: Float32Array.from(reaches), roads: createRoads(villages, land, height) };
}

export interface Roads {
  /** Every stretch of road that could be used: from this cell */
  from: Int32Array;
  /** to this one */
  to: Int32Array;
  /** 1 for the old main ways between villages, 0 for the rest */
  lanes: Uint8Array;
  /**
   * How busy each stretch is when everyone drives to the nearest of `towns` by the quickest way, and
   * each town trades with the nearest others in proportion to their sizes and inversely to the time between them.
   */
  traffic(towns: number[], weight: ArrayLike<number>): Float32Array;
}

function createRoads(villages: Float32Array, land: Uint8Array, height: (x: number, y: number) => number): Roads {
  const size = COLS * ROWS;
  const [from, to, cost]: number[][] = [[], [], []];
  const ways: number[][] = Array.from({ length: size }, () => []);
  for (let c = 0; c < size; c++) for (const [dx, dy] of STEPS) {
    const [x, y] = [(c % COLS) + dx, Math.floor(c / COLS) + dy];
    if (!land[c] || x >= COLS || y < 0 || y >= ROWS || !land[y * COLS + x]) continue;
    const d = y * COLS + x;
    const [px, py, qx, qy] = [villages[2 * c], villages[2 * c + 1], villages[2 * d], villages[2 * d + 1]];
    const long = Math.hypot(qx - px, qy - py);
    let [climb, wet, last] = [0, false, height(px, py)];
    for (let s = 1; s <= 6; s++) {
      const h = height(px + ((qx - px) * s) / 6, py + ((qy - py) * s) / 6);
      climb += Math.abs(h - last);
      last = h;
      if (h < 0) wet = true;
    }
    if (wet) continue;
    ways[c].push(from.length);
    ways[d].push(from.length);
    from.push(c); to.push(d);
    cost.push(long + 5 * climb + 0.6 * last);
  }
  const queue = smallestFirst(size * 17);
  /** Quickest ways to the nearest of these places: for each cell the stretch to take first, and the cells nearest first */
  const quickest = (goals: number[], within = Infinity) => {
    const time = new Float64Array(size).fill(Infinity);
    const first = new Int32Array(size).fill(-1);
    const nearestFirst: number[] = [];
    for (const g of goals) { time[g] = 0; queue.push(0, g); }
    while (queue.size) {
      const [t, c] = queue.pop();
      if (t > time[c] || t > within) continue;
      nearestFirst.push(c);
      for (const e of ways[c]) {
        const d = from[e] === c ? to[e] : from[e];
        if (t + cost[e] < time[d]) { time[d] = t + cost[e]; first[d] = e; queue.push(time[d], d); }
      }
    }
    return { time, first, nearestFirst };
  };
  const add = (busy: Float32Array, { first, nearestFirst }: ReturnType<typeof quickest>, load: Float32Array) => {
    for (let k = nearestFirst.length - 1; k >= 0; k--) {
      const c = nearestFirst[k];
      if (first[c] < 0 || !load[c]) continue;
      busy[first[c]] += load[c];
      load[from[first[c]] === c ? to[first[c]] : from[first[c]]] += load[c];
    }
  };
  const traffic: Roads['traffic'] = (towns, weight) => {
    const busy = new Float32Array(from.length);
    if (!towns.length) return busy;
    const load = new Float32Array(size);
    for (let c = 0; c < size; c++) load[c] = land[c];
    add(busy, quickest(towns), load);
    for (let i = 0; i < towns.length; i++) {
      const trip = quickest([towns[i]], 90);
      const trade = new Float32Array(size);
      const near = towns.slice(i + 1).filter((t) => trip.time[t] < 90).sort((a, b) => trip.time[a] - trip.time[b]).slice(0, 5);
      for (const t of near) trade[t] = (500 * weight[t] * weight[towns[i]] * towns.length ** 2) / trip.time[t];
      add(busy, trip, trade);
    }
    return busy;
  };
  // Some ways are old and good. They are quicker, so later traffic gathers on them instead of on a star of tracks.
  const old = Array.from({ length: size }, (_, c) => c).filter((c) => land[c] && (c * 2654435761) % 4294967296 < 4294967296 / 60);
  const first = traffic(old, new Float32Array(size).fill(1 / old.length));
  first.forEach((busy, e) => { cost[e] *= busy > 30 ? 0.42 : busy > 9 ? 0.62 : 1; });
  return { from: Int32Array.from(from), to: Int32Array.from(to), lanes: Uint8Array.from(first, (busy) => (busy > 9 ? 1 : 0)), traffic };
}
