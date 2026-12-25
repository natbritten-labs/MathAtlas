/**
 * Infinite groups, explored outwards from the identity. Each group says how to multiply by a
 * generator and how to recognise an element again, so that a breadth-first search gives the ball of
 * radius r in its Cayley diagram. All the arithmetic is on whole numbers or reduced words except in
 * the hyperbolic groups, whose elements are told apart by where they send a point; the counts found
 * are compared with exact formulas in the tests.
 */
export interface InfiniteGroup<E = unknown> {
  id: string;
  name: string;
  /** Letters for the generators, and for each letter's inverse its index. */
  letters: readonly string[];
  inverse: readonly number[];
  identity: E;
  step: (e: E, letter: number) => E;
  key: (e: E) => string;
  /** A place to put the element, if the group has a natural picture. */
  place?: (e: E) => readonly [number, number, number];
  /** Where the picture is a disc that stands for the hyperbolic plane. */
  disc?: boolean;
  about: string;
}

export interface Ball {
  /** Vertices in the order found, with their distance from the identity. */
  distance: number[];
  places: (readonly [number, number, number])[] | null;
  /** Arrows [from, to, letter], each drawn once. */
  edges: [number, number, number][];
  /** For each vertex but the first, the vertex it was found from and the letter used. */
  parent: number[];
  letter: number[];
  /** How many elements lie at each distance. */
  spheres: number[];
  /** False if the cap stopped the search before the radius was reached. */
  full: boolean;
}

export function ball<E>(G: InfiniteGroup<E>, radius: number, cap = 6000): Ball {
  const elements: E[] = [G.identity];
  const index = new Map([[G.key(G.identity), 0]]);
  const distance = [0];
  const parent = [-1];
  const letter = [-1];
  const edges: [number, number, number][] = [];
  let full = true;
  for (let i = 0; i < elements.length; i++) {
    for (let s = 0; s < G.letters.length; s++) {
      const e = G.step(elements[i], s);
      const key = G.key(e);
      let j = index.get(key);
      if (j === undefined) {
        if (distance[i] >= radius) continue;
        if (elements.length >= cap) {
          full = false;
          continue;
        }
        j = elements.length;
        index.set(key, j);
        elements.push(e);
        distance.push(distance[i] + 1);
        parent.push(i);
        letter.push(s);
      }
      // Draw each arrow once: for a generator that is its own inverse from the lower end, and otherwise along the generator.
      if (G.inverse[s] === s ? i < j : s < G.inverse[s]) edges.push([i, j, s]);
    }
  }
  const spheres: number[] = [];
  distance.forEach((d) => (spheres[d] = (spheres[d] ?? 0) + 1));
  // A last sphere that the cap cut short is not a count of anything.
  return { distance, places: G.place ? elements.map(G.place) : null, edges, parent, letter, spheres, full };
}

/** A tree in space. Each branch leaves at right angles, in a plane turned a quarter from the last, and is shorter than the one before. */
function treePlace(w: string): [number, number, number] {
  let at: [number, number, number] = [0, 0, 0];
  // Where +a, +b and the direction out of their plane point.
  let [a, b, c]: [number, number, number][] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const flip = (v: [number, number, number]): [number, number, number] => [-v[0], -v[1], -v[2]];
  let step = 1;
  for (const s of w) {
    const letter = Number(s);
    const d = letter < 2 ? a : b;
    const k = (letter % 2 ? -1 : 1) * step;
    at = [at[0] + k * d[0], at[1] + k * d[1], at[2] + k * d[2]];
    // Turn a quarter about the direction of travel.
    if (letter < 2) [b, c] = [c, flip(b)];
    else [a, c] = [c, flip(a)];
    step *= 0.5;
  }
  return at;
}

const free: InfiniteGroup<string> = {
  id: 'free', name: 'Free group', letters: ['a', 'A', 'b', 'B'], inverse: [1, 0, 3, 2], identity: '',
  step: (w, s) => (w && Number(w.at(-1)) === (s ^ 1) ? w.slice(0, -1) : w + s),
  key: (w) => w,
  place: treePlace,
  about: 'No rules at all, so no path ever comes back except by retracing its steps.',
};
type Z3 = readonly [number, number, number];
const grid: InfiniteGroup<Z3> = {
  id: 'grid', name: 'Grid', letters: ['a', 'A', 'b', 'B'], inverse: [1, 0, 3, 2], identity: [0, 0, 0],
  step: ([x, y], s) => (s < 2 ? [x + (s ? -1 : 1), y, 0] : [x, y + (s === 2 ? 1 : -1), 0]),
  key: String,
  place: ([x, y]) => [x, y, 0],
  about: 'One rule, ab = ba, and the tree folds up into a flat grid.',
};
/** Whole-number matrices [1 x z; 0 1 y; 0 0 1]. */
const heisenberg: InfiniteGroup<Z3> = {
  id: 'heisenberg', name: 'Heisenberg', letters: ['a', 'A', 'b', 'B'], inverse: [1, 0, 3, 2], identity: [0, 0, 0],
  step: ([x, y, z], s) => (s < 2 ? [x + (s ? -1 : 1), y, z] : [x, y + (s === 2 ? 1 : -1), z + (s === 2 ? x : -x)]),
  key: String,
  // Centre the height, so that both generators look alike.
  place: ([x, y, z]) => [x, y, (z - (x * y) / 2) * 0.8],
  about: 'Go round a square on the ground and you come back one floor higher. Going round a larger square climbs by its area.',
};
/** Half a turn about one point and a third of a turn about another; between them is a corner of the usual tile for whole-number matrices. */
const MODULAR_GAP = Math.acosh(2 / Math.sqrt(3));
let modularMovesMade: DiscMotion[] | null = null;
const modularMove = (s: number) => {
  modularMovesMade ??= [
    discCompose(discCompose(discSlide(MODULAR_GAP), discTurn(Math.PI)), discSlide(-MODULAR_GAP)),
    discTurn((2 * Math.PI) / 3),
    discTurn((-2 * Math.PI) / 3),
  ];
  return modularMovesMade[s];
};
/** Z_2 * Z_3, which is the group of whole-number matrices of determinant one, up to sign. */
const modular: InfiniteGroup<string> = {
  id: 'modular', name: 'Modular group', letters: ['s', 'u', 'U'], inverse: [0, 2, 1], identity: '',
  step: (w, s) => {
    const last = w.at(-1);
    if (s === 0) return last === '0' ? w.slice(0, -1) : `${w}0`;
    if (last === undefined || last === '0') return w + s;
    // u·u = u⁻¹, u⁻¹·u⁻¹ = u, u·u⁻¹ = e
    return Number(last) === s ? w.slice(0, -1) + (3 - s) : w.slice(0, -1);
  },
  key: (w) => w,
  disc: true,
  place: (w) => {
    const z = discApply([...w].reduce((m, s) => discCompose(m, modularMove(Number(s))), discTurn(0)), discApply(discSlide(0.27), [0, 0]));
    return [z[0], z[1], 0];
  },
  about: 'Rules s^2 = e and u^3 = e and no others: triangles strung together like a tree. Number theorists meet it as whole-number matrices of determinant one, up to sign.',
};
/**
 * a shifts a number by one and b halves it. A word read from left to right undoes to x ↦ 2^n x + m/2^k, and
 * elements are kept as (n, numerator, k) with the fraction in lowest terms.
 */
const solvable: InfiniteGroup<Z3> = {
  id: 'halving', name: 'Shift and halve', letters: ['a', 'A', 'b', 'B'], inverse: [1, 0, 3, 2], identity: [0, 0, 0],
  // g followed by a: the shift happens at the scale that g has reached.
  step: ([n, m, k], s) => {
    if (s >= 2) return [n + (s === 2 ? 1 : -1), m, k];
    const up = Math.max(k, -n);
    let num = m * 2 ** (up - k) + (s ? -1 : 1) * 2 ** (n + up);
    let den = up;
    while (den > 0 && num % 2 === 0) {
      num /= 2;
      den--;
    }
    return [n, num + 0, num === 0 ? 0 : den];
  },
  key: String,
  place: ([n, m, k]) => {
    const x = m / 2 ** k;
    return [Math.sign(x) * Math.log2(1 + Math.abs(x)) * 1.6, ((((m % 7) + 7) % 7) - 3) * 0.35, n * 1.2];
  },
  about: 'Here a shifts a number by one, and b halves it. Halving, then shifting, then doubling comes to a shift by two, so bab^{−1} = a^2. The other way round, b^{−1}ab is a shift by a half, then there is one by a quarter, and so on for ever.',
};

type Complex = readonly [number, number];
/** z ↦ (αz + β)/(β̄z + ᾱ), which moves the hyperbolic plane drawn in a disc. */
export interface DiscMotion {
  a: Complex;
  b: Complex;
}
const mul = (x: Complex, y: Complex): Complex => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]];
const bar = (x: Complex): Complex => [x[0], -x[1]];
const plus = (x: Complex, y: Complex): Complex => [x[0] + y[0], x[1] + y[1]];
/** The motion that does q and then p, as functions: z ↦ p(q(z)). */
export function discCompose(p: DiscMotion, q: DiscMotion): DiscMotion {
  const a = plus(mul(p.a, q.a), mul(p.b, bar(q.b)));
  const b = plus(mul(p.a, q.b), mul(p.b, bar(q.a)));
  const n = Math.sqrt(Math.max(1e-300, a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2));
  return { a: [a[0] / n, a[1] / n], b: [b[0] / n, b[1] / n] };
}
export function discApply(m: DiscMotion, z: Complex): Complex {
  const n = plus(mul(m.a, z), m.b);
  const d = plus(mul(bar(m.b), z), bar(m.a));
  const r = d[0] ** 2 + d[1] ** 2;
  return [(n[0] * d[0] + n[1] * d[1]) / r, (n[1] * d[0] - n[0] * d[1]) / r];
}
export const discTurn = (angle: number): DiscMotion => ({ a: [Math.cos(angle / 2), Math.sin(angle / 2)], b: [0, 0] });
/** Slide the disc along the real axis by a hyperbolic distance. */
const discSlide = (distance: number): DiscMotion => ({ a: [Math.cosh(distance / 2), 0], b: [Math.sinh(distance / 2), 0] });
export const discInverse = (m: DiscMotion): DiscMotion => ({ a: bar(m.a), b: [-m.b[0], -m.b[1]] });

const discKey = (m: DiscMotion) => {
  // Up to sign, and rounded far below the distance between two elements.
  const flip = m.a[0] < -1e-6 || (Math.abs(m.a[0]) < 1e-6 && m.a[1] < 0) ? -1 : 1;
  const size = Math.max(1, Math.hypot(...m.a));
  return [...m.a, ...m.b].map((v) => Math.round((flip * v * 2000) / Math.sqrt(size)) + 0).join();
};

/**
 * Turns of the tiling by p-sided polygons, q at each corner: a is a turn by one side about the
 * middle of a tile and b a half-turn about the middle of a side. The diagram is drawn in the tiling.
 */
export function triangleGroup(p: number, q: number): InfiniteGroup<DiscMotion> {
  if ((p - 2) * (q - 2) <= 4) throw new Error('That tiling is not hyperbolic.');
  // From the middle of a tile to the middle of a side.
  const d = Math.acosh(Math.cos(Math.PI / q) / Math.sin(Math.PI / p));
  const a = discTurn((2 * Math.PI) / p);
  const b = discCompose(discCompose(discSlide(d), discTurn(Math.PI)), discSlide(-d));
  const moves = [a, discInverse(a), b];
  // Put each vertex a little off the middle of its tile, towards its own side and corner.
  const spot = discApply(discTurn(0.35 / p), discApply(discSlide(d * 0.62), [0, 0]));
  return {
    id: `t${p}${q}`, name: `{${p}, ${q}} tiling`, letters: ['a', 'A', 'b'], inverse: [1, 0, 2], identity: discTurn(0),
    step: (e, s) => discCompose(e, moves[s]), key: discKey, disc: true,
    place: (e) => {
      const z = discApply(e, spot);
      return [z[0], z[1], 0];
    },
    about: `The turns of a tiling of the hyperbolic plane by ${p}-sided tiles, ${q} at each corner.`,
  };
}

/** The group of the two-holed surface: opposite handles of an octagon glued by a b a⁻¹ b⁻¹ c d c⁻¹ d⁻¹. */
export const SURFACE_RULE = [0, 2, 1, 3, 4, 6, 5, 7] as const;
export const surfaceMotions: readonly DiscMotion[] = (() => {
  // The regular octagon with eight 45° corners. Its sides carry the letters in this order, chosen so
  // that crossing sides one after another round a corner spells the rule.
  const sides = [0, 3, 1, 2, 4, 7, 5, 6];
  const half = Math.acosh(Math.cos(Math.PI / 8) / Math.sin(Math.PI / 8));
  const out: DiscMotion[] = [];
  // Letter x glues side s(x) to side s(x⁻¹): it carries the tile across the side marked x.
  const sideOf = new Map(sides.map((x, i) => [x, i]));
  for (let x = 0; x < 8; x++) {
    const from = sideOf.get(x ^ 1)!;
    const to = sideOf.get(x)!;
    // Turn side `from` to face −1, slide across, then turn to side `to`.
    const m = discCompose(discTurn((to * Math.PI) / 4), discCompose(discSlide(2 * half), discTurn(Math.PI - (from * Math.PI) / 4)));
    out.push(m);
  }
  return out;
})();
const surface: InfiniteGroup<DiscMotion> = {
  id: 'surface', name: 'Two-holed surface', letters: ['a', 'A', 'b', 'B', 'c', 'C', 'd', 'D'], inverse: [1, 0, 3, 2, 5, 4, 7, 6], identity: discTurn(0),
  step: (e, s) => discCompose(e, surfaceMotions[s]), key: discKey, disc: true,
  place: (e) => {
    const z = discApply(e, [0, 0]);
    return [z[0], z[1], 0];
  },
  about: 'Loops on a surface with two holes. Eight octagons meet at every corner, which only hyperbolic space has room for.',
};

export const INFINITE = [free, grid, heisenberg, modular, solvable, triangleGroup(7, 3), surface] as unknown as readonly InfiniteGroup[];
