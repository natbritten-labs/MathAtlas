import { choose, compare, cut, headSpots, type Hydra, type Spot, type Strategy } from './hydra';
import { mulberry32 } from './random';

/** A hydra whose necks have names, so that a picture can follow each one from cut to cut. Without kids, it is a head. */
export interface Knot {
  id: number;
  kids: readonly Knot[];
}
type Names = () => number;

export const named = (h: Hydra, next: Names): Knot => ({ id: next(), kids: h.map((c) => named(c, next)) });
export const bare = (k: Knot): Hydra => k.kids.map(bare);
/** How many necks it has. The root has none below it. */
export const necks = (k: Knot): number => k.kids.reduce((n, c) => n + 1 + necks(c), 0);

/** The same cut as `cut` in hydra.ts. Whatever is left keeps its names, and the copies get new ones. */
export function sever(k: Knot, spot: Spot, copies: number, next: Names): Knot {
  const [i, j] = spot;
  const put = (...now: Knot[]) => ({ id: k.id, kids: [...k.kids.slice(0, i), ...now, ...k.kids.slice(i + 1)] });
  if (spot.length === 1) return put();
  if (spot.length > 2) return put(sever(k.kids[i], spot.slice(1), copies, next));
  const left: Knot = { id: k.kids[i].id, kids: k.kids[i].kids.filter((_, n) => n !== j) };
  const shape = bare(left);
  return put(left, ...Array.from({ length: copies }, () => named(shape, next)));
}

/** One neck of the picture, with the joint or the head at its top */
export interface Neck {
  id: number;
  /** The neck it grows from, or −1 on the ground */
  parent: number;
  depth: number;
  /** Heads above it that are drawn, 1 for a head itself */
  heads: number;
  /** How many more necks stand on top of one another above it, 0 for a head */
  tall: number;
  spot: Spot;
}

/**
 * What to draw: every neck once, each after the one it grows from. If there are more than `most`, whole branches
 * are left out, one by one from the back, and a joint is only drawn if something that grows on it is drawn too.
 */
export function drawing(root: Knot, most: number): Neck[] {
  const out: Neck[] = [];
  const sizes = new Map<Knot, number>();
  const size = (k: Knot): number => { let n = sizes.get(k); if (n === undefined) { n = 1 + k.kids.reduce((s, c) => s + size(c), 0); sizes.set(k, n); } return n; };
  /** Draws at most `room` necks above this knot, of which there is at least enough for one chain */
  const go = (k: Knot, depth: number, room: number, path: Spot): { used: number; heads: number; tall: number } => {
    let [used, heads, tall] = [0, 0, 0];
    k.kids.forEach((c, i) => {
      // Every branch gets a fair part of what is left
      const fair = size(k) - 1 <= room ? size(c) : Math.floor((room - used) / (k.kids.length - i));
      const give = Math.max(Math.min(size(c), fair), Math.min(size(c), chain(c)));
      if (used + give > room) return;
      const at = out.length;
      out.push({ id: c.id, parent: k.id, depth, heads: 1, tall: 0, spot: [...path, i] });
      const above = go(c, depth + 1, give - 1, [...path, i]);
      if (c.kids.length) Object.assign(out[at], { heads: above.heads, tall: above.tall });
      used += 1 + above.used;
      heads += c.kids.length ? above.heads : 1;
      tall = Math.max(tall, above.tall + 1);
    });
    return { used, heads, tall };
  };
  const chain = (k: Knot): number => (k.kids.length ? 1 + Math.min(...k.kids.map(chain)) : 1);
  go(root, 1, most, []);
  return out.map((n) => (n.parent === root.id ? { ...n, parent: -1 } : n));
}

/** One more neck of the same kind each time: the rule of the opening */
export const COPIES = 1;
const H = (...c: Hydra[]): Hydra => c;
const HEAD = H();
const TALL = H(H(H(HEAD), HEAD));
/** The hydra of the opening: ten heads, at most four necks high */
export const SMALL: Hydra = H(TALL, H(H(HEAD, HEAD), H(HEAD), HEAD), TALL, TALL);
/** The beast that is left for the visitor */
export const GREAT: Hydra = (() => {
  const [two, three] = [H(HEAD, HEAD), H(HEAD, HEAD, HEAD)];
  return H(
    H(three, two, H(two, HEAD)), H(H(three, HEAD), two, three), H(two, H(two, two), three, HEAD), H(three, H(HEAD, two), two),
    H(two, three, HEAD), H(three, two), H(two, H(HEAD, two)),
  );
})();

/**
 * The same as `choose` in hydra.ts, but fast enough for a large hydra. Branches that are copies of each other are one
 * and the same object, so the greedy strategy needs to try each kind of head only once.
 */
export function pick(h: Hydra, strategy: Strategy, copies: number): Spot | null {
  if (strategy !== 'greedy') return choose(h, strategy, copies);
  const kinds = (x: Hydra, path: Spot): Spot[] => {
    if (!x.length) return path.length ? [path] : [];
    const seen = new Set<Hydra>();
    let head = false;
    return x.flatMap((c, i) => {
      if (c.length ? seen.has(c) : head) return [];
      if (c.length) seen.add(c); else head = true;
      return kinds(c, [...path, i]);
    });
  };
  let best: { spot: Spot; left: Hydra } | null = null;
  for (const spot of kinds(h, [])) {
    const left = cut(h, spot, copies);
    if (!best || compare(left, best.left) < 0) best = { spot, left };
  }
  return best && best.spot;
}

/** With one copy a time, this many low heads come from a neck in the end, whatever grows on it */
const worth = (h: Hydra): number => (h.length ? 2 ** h.reduce((s, c) => s + worth(c), 0) : 1);
/** About as many heads as it may have in the opening */
const MOST = 300;

/**
 * One whole game against the small hydra, every cut from first to last. Ordinary games soon have more heads than
 * anyone could draw. This one was looked for: the beast grows until no neck on the ground is worth more than eight
 * low heads. Then the highest heads are cut, except while that would give it more than `MOST`.
 */
export function wholeGame(): Spot[] {
  const random = mulberry32(7);
  const any = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const highest = (list: Spot[]) => { const top = Math.max(...list.map((s) => s.length)); return list.filter((s) => s.length === top); };
  const spots: Spot[] = [];
  let h = SMALL;
  const play = (s: Spot) => { spots.push(s); h = cut(h, s, COPIES); };
  // First a cut that shows the rule well: a whole neck with three heads left on it is copied
  play([1, 2]);
  for (;;) {
    const costs = h.map(worth);
    const dear = Math.max(...costs);
    if (dear <= 8) break;
    const i = any(costs.flatMap((c, n) => (c === dear ? [n] : [])));
    const here = headSpots(h[i], [i]);
    const top = highest(here);
    const low = here.filter((s) => s.length === 2);
    play(any(top[0].length < 4 && low.length && random() < 0.75 ? low : top));
  }
  while (h.length) {
    const all = headSpots(h);
    const ground = all.filter((s) => s.length === 1);
    if (all.length < MOST - 1) { play(any(highest(all))); continue; }
    if (ground.length) { play(any(ground)); continue; }
    // A neck with one head gives two low ones, which go next
    const second = all.filter((s) => s.length === 2);
    const least = Math.min(...second.map((s) => h[s[0]].length));
    play(any(second.filter((s) => h[s[0]].length === least)));
  }
  return spots;
}
