import { mulberry32 } from './cnf';
import type { StormSearch } from './storm';

/**
 * Where the channels of a search hang between the cloud and the sea. x runs to the right, y up, and z
 * towards the viewer, all from the foot of a plumb line under the place where the lightning begins.
 *
 * What holds everywhere: at a fork, the channel that says yes sets off to the left of the one that says
 * no, seen from the front (smaller x). Depth does not count. Only an answer reaches the sea, and in the
 * blind search every channel does.
 *
 * The smart search is laid limb by limb. A limb begins at a fork and follows the larger part of the
 * search at every fork on its way; the smaller part becomes a limb of its own. The spine is the limb of
 * the answer: each of its steps goes left for yes and right for no, and its height tells how many
 * questions have been answered. Every other limb has its own heading, and a length that grows with the
 * square root of the number of channels it carries, so that all have about the same room. Of several
 * headings drawn by lot it takes the one that keeps furthest from the limbs already there, large ones
 * first. Lengths, headings and depth mean nothing in themselves.
 *
 * The blind search gives each channel a strip of sky. A fork cuts its strip in two at a place drawn by
 * lot, and lies at a height drawn by lot.
 */
export interface StormShape {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  /** How many channels end at or below a step */
  ends: Uint32Array;
  /** The steps of the answer, or of the channel that got furthest if there is none */
  spine: number[];
}

const RIGHT = Math.PI / 2;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** How the depth of the spine grows with the questions answered, for a puzzle of n questions */
export const slope = (n: number) => 1 - 0.0072 * Math.min(n, 60);

function spineOf({ steps, path }: StormSearch): number[] {
  if (path) return path;
  let deepest = 0;
  steps.forEach((s, i) => { if (s.level > steps[deepest].level) deepest = i; });
  const way = [];
  for (let i = deepest; i >= 0; i = steps[i].parent) way.push(i);
  return way.reverse();
}

/** How crowded the sky is, in cells, seen from the front */
function createCrowd(width: number, height: number) {
  const cell = height / 34;
  const across = Math.ceil(width / cell) + 9;
  const up = Math.ceil(height / cell) + 9;
  const load = new Float32Array(across * up);
  const at = (x: number, y: number) => clamp(Math.round(y / cell) + 4, 2, up - 3) * across + clamp(Math.round(x / cell + across / 2), 2, across - 3);
  return {
    read: (x: number, y: number) => load[at(x, y)],
    add(x: number, y: number, much: number) {
      const middle = at(x, y);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) load[middle + j * across + i] += much * Math.exp(-0.45 * (i * i + j * j));
    },
  };
}

export function stormShape(search: StormSearch, height: number, width: number, seed: number): StormShape {
  const { steps, puzzle: { n } } = search;
  const many = steps.length;
  const random = mulberry32(seed);
  const spine = spineOf(search);
  const ends = new Uint32Array(many);
  for (let i = many - 1; i >= 0; i--) {
    if (!steps[i].kids.length) ends[i] = 1;
    if (i) ends[steps[i].parent] += ends[i];
  }
  const [x, y, z] = [0, 1, 2].map(() => new Float32Array(many));
  y[0] = height;
  const shape = { x, y, z, ends, spine };
  if (search.blind) layStrips(search, shape, height, width, random);
  else {
    laySpine(search, shape, height, width, n, random);
    layLimbs(search, shape, height, width, random);
  }
  return shape;
}

function layStrips({ steps, puzzle: { n } }: StormSearch, { x, y, z }: StormShape, height: number, width: number, random: () => number) {
  const from = new Float64Array(steps.length).fill(-width / 2);
  const to = new Float64Array(steps.length).fill(width / 2);
  const cut = (a: number, b: number) => a + (b - a) * (0.28 + 0.44 * random());
  steps.forEach(({ kids, level }, i) => {
    if (!kids.length) return;
    [from[kids[0]], to[kids[0]], from[kids[1]], to[kids[1]]] = [from[i], x[i], x[i], to[i]];
    for (const k of kids) {
      x[k] = cut(from[k], to[k]);
      const left = n - level;
      // The first forks lie far apart and the last ones close together, as in a root, and no two lie level
      const lower = ((left - 1) / left) ** (level ? 1.05 : 1.6) * (1 + (0.9 * (random() - 0.5)) / (left + 0.5));
      y[k] = left === 1 ? 0 : y[i] * lower ** (left > 3 ? 1.25 : 1);
      z[k] = z[i] + (random() - 0.5) * 0.42 * Math.abs(x[k] - x[i]) + (random() - 0.5) * 0.10 * height;
    }
  });
}

function laySpine({ steps, path }: StormSearch, { x, y, z, spine }: StormShape, height: number, width: number, n: number, random: () => number) {
  const high = (level: number) => height * (1 - (path ? 1 : 0.9) * (level / n) ** slope(n));
  const room = Math.min(0.24 * height, 0.16 * width);
  for (let k = 1; k < spine.length; k++) {
    const [i, before] = [spine[k], spine[k - 1]];
    const side = steps[i].yes ? -1 : 1;
    y[i] = high(steps[i].level);
    const out = (x[before] * side) / room;
    // A few kinks are long and most are short; far from the middle those that lead further out are shorter
    const far = (y[before] - y[i]) * (0.16 + 2.3 * random() ** 2.6) * clamp(1 - 0.8 * out, 0.12, 1.25);
    x[i] = x[before] + side * Math.min(far, room * 0.9);
    z[i] = z[before] * 0.96 + (random() - 0.5) * 0.04 * height;
  }
}

interface Limb { first: number; size: number }

function layLimbs(search: StormSearch, { x, y, z, ends, spine }: StormShape, height: number, width: number, random: () => number) {
  const { steps } = search;
  const crowd = createCrowd(width, height);
  const larger = ({ kids }: StormSearch['steps'][number]) => (kids.length < 2 || ends[kids[0]] >= ends[kids[1]] ? kids[0] : kids[1]);
  const limbs: Limb[] = [];
  /** What branches off a limb becomes a limb itself */
  const branch = (way: readonly number[]) => {
    const on = new Set(way);
    for (const i of way) if (steps[i].kids.length === 2) for (const k of steps[i].kids) if (!on.has(k)) limbs.push({ first: k, size: ends[k] });
  };
  branch(spine);
  for (const i of spine) crowd.add(x[i], y[i], 3);
  for (let k = 1; k < spine.length; k++) {
    const [a, b] = [spine[k - 1], spine[k]];
    for (let t = 0.25; t < 1; t += 0.25) crowd.add(x[a] + (x[b] - x[a]) * t, y[a] + (y[b] - y[a]) * t, 1.5);
  }

  /** Try one heading for a limb: 0 is straight down, and positive to the right */
  const tryOut = (way: readonly number[], share: readonly number[], heading: number, bend: number, deep: number, lots: readonly number[]) => {
    const start = steps[way[0]].parent;
    const places: number[] = [];
    let [px, py, pz] = [x[start], y[start], z[start]];
    let gone = 0;
    let crowding = 0;
    for (let k = 0; k < way.length; k++) {
      const { yes, parent } = steps[way[k]];
      const fork = k > 0 && steps[parent].kids.length === 2;
      const side = yes ? -1 : 1;
      let turn = heading + bend * gone + (k ? side * (fork ? 0.24 + 0.5 * lots[k] : 0.85 * lots[k]) : 0);
      // Near the sea a dying channel turns aside and falls short, and near the edge of the picture it turns down
      const low = clamp(1 - (py - 0.10 * height) / (0.32 * height), 0, 1);
      turn += ((turn < 0 ? -1 : 1) * 1.25 - turn) * low * 0.7;
      const edge = clamp((Math.abs(px) - 0.40 * width) / (0.10 * width), 0, 1) * (px * turn > 0 ? 1 : 0);
      turn = clamp(turn * (1 - 0.9 * edge), -RIGHT * 0.99, RIGHT * 0.99);
      const far = share[k] * (1 - 0.75 * low);
      px += Math.sin(turn) * Math.cos(deep) * far;
      py = Math.max(0.10 * height, py - Math.cos(turn) * Math.cos(deep) * far);
      pz = clamp(pz + Math.sin(deep) * far, -0.9 * height, 0.75 * height);
      gone += far;
      places.push(px, py, pz);
      crowding += crowd.read(px, py) * far + (Math.abs(px) > 0.5 * width ? 9 * far : 0);
    }
    return { places, cost: crowding / gone };
  };

  // Large limbs choose first. A limb is always larger than what branches off it, so its place is known by then.
  for (let next = 0; next < limbs.length; next++) {
    let best = next;
    for (let j = next + 1; j < limbs.length; j++) if (limbs[j].size > limbs[best].size) best = j;
    [limbs[next], limbs[best]] = [limbs[best], limbs[next]];
    const { first, size } = limbs[next];
    const way = [first];
    while (steps[way[way.length - 1]].kids.length) way.push(larger(steps[way[way.length - 1]]));

    // Each step is as long as what branches off there needs
    const needs = way.map((i) => {
      const { kids } = steps[steps[i].parent];
      return kids.length === 2 && i !== first ? 1 + 1.3 * Math.sqrt(Math.min(ends[kids[0]], ends[kids[1]])) : 0.55;
    });
    const all = needs.reduce((a, b) => a + b, 0);
    const length = Math.min(0.74 * width * Math.sqrt(size / ends[0]) * (0.7 + 0.75 * random()), 0.62 * width);
    const share = needs.map((need) => (need / all) * length);
    const lots = way.map(() => random() ** 1.5);

    const fork = steps[first].parent;
    const other = steps[fork].kids.find((k) => k !== first)!;
    const side = steps[first].yes ? -1 : 1;
    const beside = Math.atan2(x[other] - x[fork], y[fork] - y[other]);
    const tries = size > 40 ? 26 : size > 5 ? 14 : 5;
    let chosen: ReturnType<typeof tryOut> | null = null;
    for (let t = 0; t < tries; t++) {
      // The largest limbs run out under the cloud; smaller ones leave at any wide angle
      const great = size > 0.12 * ends[0];
      const wide = beside + side * (great ? 0.45 : 0.5 + 0.9 * random());
      const level = great ? 1.0 + 0.45 * random() : 1.05 + 0.5 * random();
      const heading = great ? side * Math.max(level, Math.min(1.5, wide * side)) : clamp(wide, -level, level);
      const droop = great ? 0.45 + 1.1 * random() : (random() - 0.35) * 0.9;
      const bend = (-Math.sign(heading) * droop) / Math.max(length, 0.3);
      const deep = (random() - 0.5) * (great ? 0.5 : 1.7);
      const tried = tryOut(way, share, heading, bend, deep, lots);
      if (!chosen || tried.cost < chosen.cost) chosen = tried;
    }
    way.forEach((i, k) => { [x[i], y[i], z[i]] = chosen!.places.slice(3 * k, 3 * k + 3); });
    // The first step decides which side it leaves on, whatever its length
    const [mine, theirs] = [x[first] - x[fork], x[other] - x[fork]];
    const shift = (mine - theirs) * side > 0 ? 0 : theirs - mine + side * Math.max(0.15 * Math.abs(theirs), 0.002 * height);
    for (const i of way) x[i] += shift;
    for (const i of way) crowd.add(x[i], y[i], Math.min(1, 0.25 + 0.1 * ends[i]));
    branch(way);
  }
}
