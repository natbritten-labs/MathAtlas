import { describe, expect, it } from 'vitest';
import { FACTS } from '@/components/Optimization/Room/words';
import { seededRng } from '@/lib/crypto/random';
import { bankingCrane, soaringCrane } from '@/lib/optimization/crane';
import { banking, soaring } from '@/lib/optimization/marks';
import { digitsOfRoutes, meet, nearestFirst, Route } from '@/lib/optimization/tour';
import prices from './prices.json';

const rng = seededRng(2026);
const scatter = (n: number, size = 1000) => {
  const taken = new Set<string>();
  const [x, y]: number[][] = [[], []];
  while (x.length < n) {
    const p = [Math.floor(rng() * size), Math.floor(rng() * size)];
    if (taken.has(p.join())) continue;
    taken.add(p.join());
    x.push(p[0]);
    y.push(p[1]);
  }
  return { x, y };
};
const lengthOf = (x: ArrayLike<number>, y: ArrayLike<number>, order: ArrayLike<number>) => {
  let sum = 0;
  for (let i = 0; i < order.length; i++) { const [a, b] = [order[i], order[(i + 1) % order.length]]; sum += Math.hypot(x[a] - x[b], y[a] - y[b]); }
  return sum;
};
/** Every mark once, neighbours that agree with each other, and the length as claimed */
const isTour = (r: Route) => {
  const order = r.visit();
  expect(order.length).toBe(r.n);
  expect(new Set(order).size).toBe(r.n);
  expect(Math.max(...order)).toBe(r.n - 1);
  expect(order.every((a, i) => r.next(a) === order[(i + 1) % r.n] && r.prev(order[(i + 1) % r.n]) === a)).toBe(true);
  expect(r.length).toBeCloseTo(lengthOf(r.x, r.y, order), 4);
};
/** Crossings found the slow way, by asking every pair, with whole-number arithmetic */
const crossingsOf = (x: ArrayLike<number>, y: ArrayLike<number>, order: ArrayLike<number>) => {
  const n = order.length;
  const side = (a: number, b: number, c: number) => { const v = BigInt(x[b] - x[a]) * BigInt(y[c] - y[a]) - BigInt(y[b] - y[a]) * BigInt(x[c] - x[a]); return v > BigInt(0) ? 1 : v < BigInt(0) ? -1 : 0; };
  const within = (a: number, b: number, c: number) => Math.min(x[a], x[b]) <= x[c] && x[c] <= Math.max(x[a], x[b]) && Math.min(y[a], y[b]) <= y[c] && y[c] <= Math.max(y[a], y[b]);
  let count = 0;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    const [a, b, c, d] = [order[i], order[i + 1], order[j], order[(j + 1) % n]];
    if (d === a || Math.max(x[a], x[b]) < Math.min(x[c], x[d]) || Math.max(x[c], x[d]) < Math.min(x[a], x[b]) || Math.max(y[a], y[b]) < Math.min(y[c], y[d]) || Math.max(y[c], y[d]) < Math.min(y[a], y[b])) continue;
    const [p, q, r, s] = [side(a, b, c), side(a, b, d), side(c, d, a), side(c, d, b)];
    if ((p * q < 0 && r * s < 0) || (!p && within(a, b, c)) || (!q && within(a, b, d)) || (!r && within(c, d, a)) || (!s && within(c, d, b))) count++;
  }
  return count;
};
/** The shortest route of all, by trying every one */
const shortest = (x: number[], y: number[]) => {
  let best = Infinity;
  const rest = x.map((_, i) => i).slice(1);
  const walk = (here: number, left: number[], gone: number) => {
    if (gone >= best) return;
    if (!left.length) { best = Math.min(best, gone + Math.hypot(x[here] - x[0], y[here] - y[0])); return; }
    left.forEach((next, i) => walk(next, left.filter((_, j) => j !== i), gone + Math.hypot(x[here] - x[next], y[here] - y[next])));
  };
  walk(0, rest, 0);
  return best;
};
/** A tree through all marks but the first, by Prim, with the two shortest ways to the first: with prices added at both ends, and taken off twice, it is no longer than any route */
const treeBound = (x: ArrayLike<number>, y: ArrayLike<number>, price: ArrayLike<number>) => {
  const n = price.length;
  const cost = (a: number, b: number) => Math.sqrt((x[a] - x[b]) ** 2 + (y[a] - y[b]) ** 2) + price[a] + price[b];
  const reach = new Float64Array(n).fill(Infinity);
  const inside = new Uint8Array(n);
  let [here, sum] = [1, 0];
  inside[1] = 1;
  for (let k = 2; k < n; k++) {
    let [next, least] = [-1, Infinity];
    for (let j = 1; j < n; j++) {
      if (inside[j]) continue;
      const c = cost(here, j);
      if (c < reach[j]) reach[j] = c;
      if (reach[j] < least) { least = reach[j]; next = j; }
    }
    inside[next] = 1;
    sum += least;
    here = next;
  }
  const home = Array.from({ length: n - 1 }, (_, i) => cost(0, i + 1)).sort((a, b) => a - b);
  let paid = 0;
  for (let i = 0; i < n; i++) paid += price[i];
  return sum + home[0] + home[1] - 2 * paid;
};

describe('routes', () => {
  it('meet: a crossing, a touch, an overlap and a miss', () => {
    expect(meet([0, 0], [4, 4], [0, 4], [4, 0])).toBe(true);
    expect(meet([0, 0], [4, 0], [2, 0], [2, 5])).toBe(true);
    expect(meet([0, 0], [4, 0], [2, 0], [9, 0])).toBe(true);
    expect(meet([0, 0], [4, 0], [5, 0], [9, 0])).toBe(false);
    expect(meet([0, 0], [4, 0], [2, 1], [2, 5])).toBe(false);
  });

  it('swapping two stretches that cross always makes them shorter', () => {
    let crossed = 0;
    for (let i = 0; i < 20000; i++) {
      const { x, y } = scatter(4, 60);
      const [a, b, c, d] = [0, 1, 2, 3].map((k): [number, number] => [x[k], y[k]]);
      const turn = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      if (turn(a, b, c) * turn(a, b, d) >= 0 || turn(c, d, a) * turn(c, d, b) >= 0) continue;
      crossed++;
      expect(meet(a, b, c, d)).toBe(true);
      const far = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      expect(far(a, c) + far(b, d)).toBeLessThan(far(a, b) + far(c, d));
      expect(far(a, d) + far(b, c)).toBeLessThan(far(a, b) + far(c, d));
    }
    expect(crossed).toBeGreaterThan(2000);
  });

  it('nearestFirst goes to the nearest mark that is left, each time', () => {
    const { x, y } = scatter(120);
    const order = nearestFirst(x, y);
    expect(new Set(order).size).toBe(120);
    order.forEach((a, i) => {
      if (i + 1 >= order.length) return;
      const far = (b: number) => Math.hypot(x[a] - x[b], y[a] - y[b]);
      expect(far(order[i + 1])).toBe(Math.min(...Array.from(order.slice(i + 1), far)));
    });
  });

  it('is a closed route through every mark after every single swap, and each move shortens it', () => {
    const { x, y } = scatter(150);
    const r = new Route(x, y, nearestFirst(x, y));
    let swaps = 0;
    r.onSwap = () => { swaps++; isTour(r); };
    r.wakeAll(rng);
    r.lineUp(r.tangles());
    for (let before = r.length, more = true; more; before = r.length) {
      more = r.tidy();
      if (more) expect(r.length).toBeLessThan(before);
    }
    expect(swaps).toBeGreaterThan(20);
    for (let i = 0; i < 300; i++) { const before = r.length; const won = r.shake(rng); expect(won ? r.length < before : r.length === before).toBe(true); }
    isTour(r);
  });

  it('counts crossings as the slow way does, and leaves none', () => {
    for (let k = 0; k < 12; k++) {
      // A small lattice, so that many marks stand in one straight line
      const { x, y } = scatter(90, k < 6 ? 14 : 700);
      const r = new Route(x, y, nearestFirst(x, y));
      expect(r.tangles().length).toBe(crossingsOf(r.x, r.y, r.visit()));
      r.wakeAll(rng);
      while (r.tidy());
      isTour(r);
      expect(r.tangles().length).toBe(crossingsOf(r.x, r.y, r.visit()));
      if (k >= 6) expect(r.tangles().length).toBe(0);
    }
  });

  it('is never shorter than the shortest of all routes, and finds that one after some shaking', () => {
    for (let k = 0; k < 8; k++) {
      const { x, y } = scatter(k % 2 ? 9 : 8);
      const best = shortest(x, y);
      expect(treeBound(x, y, x.map(() => 0))).toBeLessThanOrEqual(best + 1e-9);
      let found = Infinity;
      for (let start = 0; start < x.length; start++) {
        const r = new Route(x, y, nearestFirst(x, y, x.length, start));
        r.wakeAll(rng);
        while (r.tidy());
        expect(r.length).toBeGreaterThanOrEqual(best - 1e-9);
        found = Math.min(found, r.length);
      }
      expect(found / best).toBeLessThan(1.02);
    }
    const { x, y } = scatter(13);
    const r = new Route(x, y, nearestFirst(x, y));
    for (let i = 0; i < 3000; i++) r.shake(rng);
    expect(r.length).toBeCloseTo(shortest(x, y), 6);
  });

  it('stays a true route when marks are added and pushed about', () => {
    const { x, y } = scatter(200);
    const r = new Route(x, y, nearestFirst(x, y), 260);
    while (r.tidy());
    for (let i = 0; i < 60; i++) {
      const before = r.length;
      const order = r.visit();
      const [px, py] = [Math.floor(rng() * 1000), Math.floor(rng() * 1000)];
      const cheapest = Math.min(...order.map((a, k) => { const b = order[(k + 1) % order.length]; return Math.hypot(r.x[a] - px, r.y[a] - py) + Math.hypot(r.x[b] - px, r.y[b] - py) - r.d(a, b); }));
      const { mark, from, to } = r.insert(px, py);
      expect([r.prev(mark), r.next(mark)]).toEqual([from, to]);
      expect(r.length - before).toBeCloseTo(cheapest, 6);
      isTour(r);
      while (r.tidy());
    }
    for (let i = 0; i < 40; i++) { r.x[i] += Math.round(rng() * 200 - 100); r.y[i] += Math.round(rng() * 200 - 100); }
    r.moved(Array.from({ length: 40 }, (_, i) => i));
    isTour(r);
    while (r.tidy());
    isTour(r);
  });

  it('counts the digits of the number of routes', () => {
    for (const n of [5, 9, 14, 60, 400]) {
      let count = BigInt(1);
      for (let k = 3; k < n; k++) count *= BigInt(k); // 3 · 4 · … · (n − 1) is (n − 1)!/2
      expect(digitsOfRoutes(n)).toBe(count.toString().length);
    }
  });
});

describe.each([
  ['soaring', soaring(), soaringCrane(), FACTS.soaring, prices.soaring],
  ['banking', banking(), bankingCrane(), FACTS.banking, prices.banking],
] as const)('the %s crane', (_, { x, y, bound }, dots, facts, packed) => {
  const order = x.map((_, i) => i);
  const length = lengthOf(x, y, order);

  it('has the marks of the drawing, each once', () => {
    const name = (a: number, b: number) => `${a},${b}`;
    const stored = new Set(x.map((v, i) => name(v, y[i])));
    expect(stored.size).toBe(x.length);
    expect(x.length).toBe(facts.marks);
    // Sines may differ in the last digit from one engine to another, so a mark may be a centimetre off
    expect(dots.length).toBe(x.length);
    expect(dots.every(([a, b]) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => stored.has(name(Math.round(a * 10) + i, Math.round(b * 10) + j)))))).toBe(true);
  });

  it('is drawn by a line that never crosses or touches itself', () => {
    expect(crossingsOf(x, y, order)).toBe(0);
    expect(new Route(x, y, order).tangles()).toEqual([]);
  });

  it('is as close to the shortest route as the caption says', () => {
    const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
    const price = Array.from(new Int16Array(bytes.buffer), (p) => p / 4);
    expect(price.length).toBe(x.length);
    expect(treeBound(x, y, price)).toBeGreaterThanOrEqual(bound);
    expect(length / bound - 1).toBeLessThanOrEqual(facts.percent / 100);
    expect(length / bound - 1).toBeGreaterThan(facts.percent / 100 - 0.001);
  });

  it('has as many routes as the caption says', () => {
    expect(digitsOfRoutes(facts.marks)).toBe(facts.digits);
  });

  it('comes back from the hasty route without a crossing', () => {
    const r = new Route(x, y, nearestFirst(x, y));
    const hasty = r.length;
    expect(r.tangles().length).toBeGreaterThan(200);
    r.wakeAll(rng);
    while (r.tidy());
    isTour(r);
    expect(crossingsOf(r.x, r.y, r.visit())).toBe(0);
    expect(r.length).toBeLessThan(hasty * 0.95);
    expect(r.length).toBeGreaterThan(bound);
  });
});
