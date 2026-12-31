import { smooth } from '@/components/shared/room/stage';
import { openRing, sliceMiddle } from '@/lib/calculus/equal-slices';
import type { Slab } from './slab';
import { TIMES } from './words';

/** The most slices the slider gives, and the opening ends with */
export const MOST = 64;
/** The slice of 64 that crosses by itself in the opening */
const FIRST = 47;
/** The room between slices that rest on each other: just enough for a dark line */
const HAIR = 0.0012;

/** Where the ball and the cylinder stand. The ball is nearer, and stands a little in front of the cylinder. */
const homes = (small: boolean) => (small ? { ball: { x: -0.8, z: 0.76 }, tin: { x: 0.8, z: -0.76 } } : { ball: { x: -1.02, z: 0.42 }, tin: { x: 1.02, z: -0.42 } });

/** What the eye looks at, how much height and width it has to take in, how high it stands and how far round */
export interface Shot { x: number; y: number; tall: number; wide: number; up: number; round: number }

interface Column {
  x: number;
  z: number;
  lift: number;
  /** Room between two slices */
  gap: number;
  curved: number;
  /** 0 for the ball, 1 for the bored cylinder */
  open: number;
  /** While the number doubles: how far each new pair has come apart, from 0 to 1, and the room there was before */
  split?: number;
  before?: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (t: number, from: number, long: number) => smooth((t - from) / long);

/** Stack n slices */
function stack(n: number, c: Column): Slab[] {
  const half = 1 / n;
  const split = c.split ?? 1;
  const slabs: Slab[] = [];
  let y = c.lift;
  for (let i = 0; i < n; i++) {
    const h = sliceMiddle(i, n);
    if (i) y += i % 2 ? split * c.gap : mix(c.before ?? c.gap, c.gap, split);
    slabs.push({
      x: c.x, y: y + half, z: c.z, h, half, q: mix(sliceMiddle(i >> 1, n / 2), h, split), open: c.open, curved: c.curved,
      bevel: smooth(c.gap / HAIR), lit: 0, cone: false, lean: 0, bank: 0, turned: 0, above: 9, below: 9, edgeAbove: 0, edgeBelow: 0,
    });
    y += 2 * half;
  }
  return slabs;
}

/** Tell every slice how much room it has and how wide its neighbours are. A neighbour that has moved aside covers little. */
function meet(slabs: Slab[]) {
  const edge = (s: Slab, h: number) => openRing(mix(s.q, h, s.curved), s.open)[1];
  slabs.forEach((s, i) => {
    const [up, down] = [slabs[i + 1], slabs[i - 1]];
    const gone = (o?: Slab) => (o ? Math.min(9, 1.6 * Math.hypot(o.x - s.x, o.z - s.z)) : 9);
    if (s.bank) {
      // In the fan, what counts is how far apart the slices are, whichever way they face
      const far = (o?: Slab) => (o ? Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) : 9);
      [s.above, s.below] = [far(up), far(down)];
    } else {
      s.above = (up ? Math.max(0, up.y - up.half - s.y - s.half) : 0) + gone(up);
      s.below = (down ? Math.max(0, s.y - s.half - down.y - down.half) : 0) + gone(down);
    }
    s.edgeAbove = up ? edge(up, up.h - up.half) : 0;
    s.edgeBelow = down ? edge(down, down.h + down.half) : 0;
  });
  return slabs;
}

/** When the number of slices doubles, on the way from 4 to 64, and how much room is left between 4, 8, 16, 32 and 64 of them */
const DOUBLING = [0.3, 1.9, 3.3, 4.5].map((t) => TIMES.refine + t);
const ROOM = [0.27, 0.1, 0.022, HAIR, HAIR];

/** How many straight-sided slices the words are about at this moment, or none */
export function countAt(t: number): number {
  if (t < TIMES.cut + 4 || t > TIMES.one - 0.4) return 0;
  return 4 * 2 ** DOUBLING.filter((at) => t > at + 0.55).length;
}

/** The slices leave the ball one after another, from the top, for this long, and each is this long on its way */
const DEAL = { from: TIMES.all + 0.3, span: 7, each: 2.2 };

/**
 * A slice on its way: it turns over like a page, so the first one off the ball is the foot of the cylinder.
 * The slices keep their order in the fan, and never pass through each other.
 */
function deal(slab: Slab, i: number, u: number, small: boolean): Slab {
  const { ball, tin } = homes(small);
  const turn = Math.PI * smooth(u);
  const go = (1 - Math.cos(turn)) / 2;
  const end = sliceMiddle(MOST - 1 - i, MOST) + 1 + (MOST - 1 - i) * HAIR;
  return {
    ...slab,
    x: mix(ball.x, tin.x, go),
    z: mix(ball.z, tin.z, go),
    y: mix(slab.y, end, go) + 0.88 * Math.sin(turn),
    open: smooth((u - 0.3) / 0.62),
    bank: -(turn - 0.075 * Math.sin(2 * turn)),
    turned: go,
  };
}

const cone = (x: number, y: number, z: number, h: number): Slab => ({
  x, y, z, h, half: 0.5, q: h, open: 0, curved: 1, bevel: 0, lit: 0, cone: true, lean: 0, bank: 0, turned: 0, above: 9, below: 9, edgeAbove: 0, edgeBelow: 0,
});

/** The opening, as the slices and the view at t seconds */
export function opening(t: number, small: boolean): { slabs: Slab[]; shot: Shot } {
  const { ball, tin } = homes(small);
  const slabs: Slab[] = [];
  const apart = between(t, TIMES.cut, 2.6);
  const straight = between(t, TIMES.cut + 2.4, 1.8);
  const away = between(t, TIMES.one - 1, 2.4); // the ball makes room for the cylinder
  const levels = DOUBLING.reduce((sum, at) => sum + between(t, at, 1.1), 0);
  const level = Math.ceil(levels);
  const split = 1 - (level - levels);
  const smoothed = between(t, DEAL.from + DEAL.span + DEAL.each, 1.2);
  const room = (small ? 1.25 : 1) * (level ? mix(ROOM[level - 1], ROOM[level], split) : ROOM[0]) * apart;
  // One slice comes out through a gap, goes over, waits, and goes home
  const out = between(t, TIMES.one + 0.2, 1.4) * (1 - between(t, TIMES.one + 5.9, 1.3));
  const over = between(t, TIMES.one + 1.2, 2.5) * (1 - between(t, TIMES.one + 4.5, 2));
  const dealt = (i: number) => (t - DEAL.from - (DEAL.span * (MOST - 1 - i)) / MOST) / DEAL.each;
  const raise = between(t, TIMES.cones - 1, 1.6) * (1 - between(t, TIMES.cones + 4.2, 1.6))
    + between(t, TIMES.over - 3.6, 1.3) * (1 - between(t, TIMES.over - 1.3, 1.3));
  const height = 1.14;

  if (t < DEAL.from) {
    const n = 4 * 2 ** level;
    const whole = stack(n, {
      x: ball.x * away, z: ball.z * away, lift: Math.min(0.1, 0.5 * room), curved: 1 - straight, open: 0, split,
      gap: (small ? 1.25 : 1) * ROOM[level] * apart, before: (small ? 1.25 : 1) * ROOM[Math.max(0, level - 1)] * apart,
    });
    if (out > 0) {
      whole.forEach((s, i) => { if (i > FIRST) s.y += 0.72 * out; else if (i === FIRST) s.y += 0.34 * out; });
      const s = whole[FIRST];
      s.x = mix(s.x, tin.x - 0.12, over);
      s.z = mix(s.z, tin.z + 0.35, over) + 0.5 * Math.sin(Math.PI * over);
      s.open = over;
      s.lit = out;
      s.lean = 0.42 * smooth(over * 1.6);
      s.bank = 0.16 * Math.sin(Math.PI * over);
    }
    slabs.push(...meet(whole));
  } else {
    const [left, landed] = [
      stack(MOST, { x: ball.x, z: ball.z, lift: 0, gap: HAIR, curved: 0, open: 0 }),
      stack(MOST, { x: tin.x, z: tin.z, lift: height * raise, gap: HAIR * (1 - smoothed), curved: smoothed, open: 1 }),
    ];
    const waiting = left.filter((_, i) => dealt(i) <= 0);
    slabs.push(...meet(waiting), ...meet(landed.filter((_, j) => dealt(MOST - 1 - j) >= 1)));
    const flying = left.flatMap((s, i) => (dealt(i) > 0 && dealt(i) < 1 ? [deal(s, i, dealt(i), small)] : []));
    slabs.push(...meet(flying));
  }
  if (t > TIMES.cones - 0.6) {
    const [come, fit] = [between(t, TIMES.cones - 0.6, 2), between(t, TIMES.cones + 2.4, 1.7)];
    const leave = between(t, TIMES.over - 1.7, 1.6);
    const x = tin.x + 5.5 * (1 - come) + 6.5 * leave;
    const middle = 1 + height * raise;
    const off = 1.1 * (1 - fit) + 1.1 * between(t, TIMES.over - 2.8, 1.2);
    slabs.push(cone(x, middle + 0.5 + off, tin.z, 0.5), cone(x, middle - 0.5 - off, tin.z, -0.5));
    // Another ball like the first comes in, slice by slice
    const other = stack(MOST, { x: ball.x, z: ball.z, lift: 0, gap: 0, curved: 1, open: 0 });
    other.forEach((s, i) => {
      const there = between(t, TIMES.cones + 2.4 + (2.2 * i) / MOST, 2);
      s.x -= (1 - there) * 7;
      s.bevel = smooth((1 - there) * 20);
    });
    if (t > TIMES.cones + 2.4) slabs.push(...meet(other));
  }

  const pull = between(t, 0.4, 5.6);
  const dealing = between(t, TIMES.all - 0.6, 2);
  const carried = between(t, DEAL.from + 2.6, 5);   // the eye goes over with the slices
  const built = between(t, DEAL.from + DEAL.span + 0.8, 2.2);
  const last = between(t, TIMES.cones + 1.4, 2.6);
  const back = Math.max(raise, 0.45 * between(t, TIMES.cones, 1) * (1 - between(t, TIMES.over - 1.3, 1.3)));
  const top = 2 + room * (4 * 2 ** level - 1);
  const pair = 2 * (tin.x + 1);
  const shot: Shot = {
    x: mix(mix(ball.x * (small ? 0 : 0.3) * dealing, tin.x * (small ? 0.35 : 0.45), carried), tin.x, built) * (1 - last),
    y: mix(mix(1.1, 1, pull), top / 2, apart * (1 - away)) + (0.24 + 0.16 * dealing) * away * (1 - built) + 1.08 * back,
    tall: mix(mix(mix(small ? 1.7 : 1.15, 2.1, pull), top + 0.3 - 0.15 * Math.min(1, levels / 3), apart), 2.7, away * (1 - built)) + (0.35 + 0.1 * dealing) * away * (1 - built) + 2.45 * back,
    wide: mix(mix(small ? 1.3 : 0, 2.2, pull), pair + 0.2, Math.max(away * (1 - built), last)),
    up: mix(mix(mix(0.13, 0.24, apart), 0.33, away), 0.46, built * (1 - last)),
    round: mix(-0.35, 0.1, between(t, 0, 9)) * (1 - away) + 0.42 * dealing * (1 - built) + 0.05 * Math.sin(t * 0.13),
  };
  return { slabs, shot };
}

/** What the visitor has made of it */
export interface Hand {
  count: number;
  /** The place in the column that is parted, counted in slices */
  at: number;
  /** 0 with the disc at home, 1 with it on its ring */
  over: number;
  /** 0 to 1, how far the pair has come out */
  out: number;
  /** 0 to 1, from the smooth shapes that the opening ends with to the stacks */
  begun: number;
}

export function inHand(hand: Hand, small: boolean): { slabs: Slab[]; shot: Shot; pair: [Slab, Slab] } {
  const n = hand.count;
  const { ball: near, tin } = homes(small);
  // A few thick slices stand apart, and many thin ones rest on each other
  const gap = (HAIR + 0.26 * Math.exp(-(((n - 2) / 5) ** 2))) * hand.begun;
  const column = (home: { x: number; z: number }, open: number) => stack(n, { ...home, lift: Math.min(0.08, gap), gap, curved: 1 - hand.begun, open });
  const [ball, bored] = [column(near, 0), column(tin, 1)];
  const thin = 1 - 2 / n;
  for (const [slabs, way] of [[ball, -1], [bored, 1]] as const) slabs.forEach((s, i) => {
    // From −1, still in the lower part, through 0, drawn out, to 1, lifted off with the upper part
    const r = Math.min(1, Math.max(-1, i - hand.at));
    const picked = smooth(1 - Math.abs(r)) * hand.out;
    const lid = smooth(r) * hand.out;
    s.y += 0.40 * picked + (small ? 1.02 : 0.8) * lid;
    s.x += way * (small ? 0.02 : 0.20) * picked;
    s.z += 0.24 * picked - 0.30 * lid;
    s.lean = 0.30 * picked * thin;
    s.lit = picked;
  });
  const pick = Math.round(hand.at);
  const pair: [Slab, Slab] = [ball[pick], bored[pick]];
  meet(ball);
  meet(bored);
  if (hand.over > 0) {
    const [disc, ring] = pair;
    const go = smooth(hand.over);
    disc.x = mix(disc.x, ring.x, go);
    // It comes to rest on top of its ring
    const above = go * (2 * disc.half + 0.03);
    disc.y += above * Math.cos(disc.lean) + 0.10 * Math.sin(Math.PI * go);
    disc.z = mix(disc.z, ring.z, go) + 0.35 * Math.sin(Math.PI * go) + above * Math.sin(disc.lean);
    disc.open = go;
    disc.above = disc.below = 9;
  }
  const top = 2 + (n - 1) * gap + (small ? 0.95 : 0.72) * hand.out;
  return {
    slabs: [...ball, ...bored], pair,
    shot: { x: 0, y: top / 2 + (small ? 0 : 0.18), tall: top + (small ? 0.15 : 0.38), wide: 2 * (tin.x + 1) + (small ? 0.12 : 0.6), up: small ? 0.40 : 0.36, round: 0 },
  };
}
