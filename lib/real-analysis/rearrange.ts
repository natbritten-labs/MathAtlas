/** Riemann's rearrangement theorem, run as a machine; and its version in the plane. */

export interface Series {
  id: string;
  name: string;
  /** Term number n = 1, 2, 3, … */
  term: (n: number) => number;
}
export const RIEMANN_SERIES: readonly Series[] = [
  { id: 'harmonic', name: '1 − 1/2 + 1/3 − 1/4 + …', term: (n) => (n % 2 ? 1 : -1) / n },
  { id: 'root', name: '1 − 1/√2 + 1/√3 − 1/√4 + …', term: (n) => (n % 2 ? 1 : -1) / Math.sqrt(n) },
  { id: 'log', name: '1/ln 2 − 1/ln 3 + 1/ln 4 − …', term: (n) => (n % 2 ? 1 : -1) / Math.log(n + 1) },
  { id: 'square', name: '1 − 1/4 + 1/9 − 1/16 + …', term: (n) => (n % 2 ? 1 : -1) / (n * n) },
];

export interface Run {
  /** Which term was used at each step, and the partial sum after it. */
  order: Int32Array;
  sums: Float64Array;
  positives: number;
  negatives: number;
}

/**
 * Below the target, take the next unused positive term; at or above it, the next unused negative one.
 * The odd terms are the positive ones. The target may move: it is asked for at each step.
 */
export function steer(term: (n: number) => number, target: (step: number, sum: number) => number, steps: number): Run {
  const order = new Int32Array(steps);
  const sums = new Float64Array(steps);
  let [p, m, sum, lost] = [0, 0, 0, 0];
  for (let k = 0; k < steps; k++) {
    const n = sum < target(k, sum) ? 2 * p++ + 1 : 2 * ++m;
    const y = term(n) - lost;
    const t = sum + y;
    lost = t - sum - y;
    sum = t;
    order[k] = n;
    sums[k] = sum;
  }
  return { order, sums, positives: p, negatives: m };
}

/** To +∞: whenever the sum passes the next whole number, one negative term is let in. */
export function climb(term: (n: number) => number, steps: number): Run {
  let level = 1;
  return steer(term, (_, sum) => {
    if (sum >= level) {
      level++;
      return -Infinity;
    }
    return Infinity;
  }, steps);
}

/** p positive terms, then q negative ones, over and over. */
export function pattern(term: (n: number) => number, p: number, m: number, steps: number): Run {
  return steer(term, (k) => (k % (p + m) < p ? Infinity : -Infinity), steps);
}

/** The alternating harmonic series taken p positive, q negative at a time adds up to this. */
export const patternSum = (p: number, m: number) => Math.LN2 + Math.log(p / m) / 2;
/** So a target needs this many positive terms, in the long run, for each negative one. */
export const mixFor = (target: number) => Math.exp(2 * (target - Math.LN2));

export interface Vec {
  x: number;
  y: number;
}
export interface Walk {
  order: Int32Array;
  path: Float64Array;
}

/**
 * Steer a series of plane vectors to a target, which may move. The unused terms wait in queues by direction, and the
 * term whose direction helps most goes next. Every tenth step takes the oldest unused term, so that
 * none is left out for ever.
 */
export function steerPlane(term: (n: number) => Vec, aim: Vec | ((step: number) => Vec), steps: number, sectors = 24): Walk {
  const queues: { items: number[]; head: number }[] = Array.from({ length: sectors }, () => ({ items: [], head: 0 }));
  const used = new Uint8Array(40 * steps + 400);
  let read = 0;
  let oldest = 1;
  const sectorOf = (v: Vec) => Math.floor(((Math.atan2(v.y, v.x) / (2 * Math.PI) + 1) % 1) * sectors) % sectors;
  const load = () => {
    const until = Math.min(used.length - 1, read + 200);
    while (read < until) queues[sectorOf(term(++read))].items.push(read);
  };
  load();
  const order = new Int32Array(steps);
  const path = new Float64Array(2 * steps + 2);
  let [x, y] = [0, 0];
  for (let k = 0; k < steps; k++) {
    const target = typeof aim === 'function' ? aim(k) : aim;
    while (used[oldest]) oldest++;
    let choice = oldest;
    if (k % 10 !== 9) {
      let best = Infinity;
      for (const queue of queues) {
        while (queue.head < queue.items.length && used[queue.items[queue.head]]) queue.head++;
        if (queue.head >= queue.items.length) continue;
        const n = queue.items[queue.head];
        const v = term(n);
        const d = Math.hypot(x + v.x - target.x, y + v.y - target.y);
        if (d < best) [best, choice] = [d, n];
      }
    }
    used[choice] = 1;
    while (oldest < used.length && used[oldest]) oldest++;
    const v = term(choice);
    [x, y] = [x + v.x, y + v.y];
    order[k] = choice;
    [path[2 * k + 2], path[2 * k + 3]] = [x, y];
    if (read < used.length - 1 && read < 4 * k + 200) load();
  }
  return { order, path };
}

export const PLANE_SERIES: readonly { id: string; name: string; term: (n: number, angle: number) => Vec; range: 'plane' | 'line' | 'point'; note: string }[] = [
  { id: 'spin', name: 'turning steps, length 1/n^0.8', term: (n, a) => ({ x: Math.cos(n * a) / n ** 0.8, y: Math.sin(n * a) / n ** 0.8 }), range: 'plane', note: 'every direction' },
  { id: 'line', name: 'across ±1/n, up 1/n^2', term: (n) => ({ x: (n % 2 ? 1 : -1) / n, y: 1 / (n * n) }), range: 'line', note: 'across only' },
  { id: 'point', name: 'turning steps, length 1/n^2', term: (n, a) => ({ x: Math.cos(n * a) / n ** 2, y: Math.sin(n * a) / n ** 2 }), range: 'point', note: 'no direction' },
];
