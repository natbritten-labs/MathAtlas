import { COINS } from '@/lib/emergent-economies/coin-table';

/**
 * How somebody's coins stand on the table. Every coin has its place, and the next coin
 * always goes to the next place: first one stack, then a ring of six stacks round it,
 * then a wider ring, each ring starting lower than the one inside it. So a pile is
 * as large as the fortune, coin by coin, and nothing has to be scaled down.
 */

/** Thickness of a coin, whose diameter is 1 */
export const THICK = 0.1;
/** The first stack is this many coins high before the next ring begins */
export const STEP = 26;
const APART = 1.035;

export interface Slot {
  x: number;
  z: number;
  /** Coins below it in its stack */
  level: number;
  /** Rings from the middle */
  ring: number;
  /** Leaning against the first stack instead of lying in one, in this direction */
  leans: boolean;
}

/** A pile is one of these, turned round by some angle */
export const KINDS = 10;

function random(seed: number) {
  let s = seed * 7919 + 13;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function places(kind: number): Slot[] {
  const next = random(kind + 1);
  for (let i = 0; i < 5; i++) next();
  // In some piles the third coin has slid off, and leans on the stack or lies beside it
  const stray = kind % 5 === 1 ? 'leans' : kind % 5 === 3 ? 'lies' : null;
  const columns: { x: number; z: number; ring: number; base: number }[] = [];
  for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
    const ring = (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
    if (ring > 5 || (stray && ring === 1 && q === 1 && r === 0)) continue;
    const base = ring === 0 ? 0 : STEP * ring - 6 + 12 * next();
    columns.push({ x: APART * (q + r / 2) + (ring ? 0.05 * (next() - 0.5) : 0), z: APART * r * Math.sqrt(0.75) + (ring ? 0.05 * (next() - 0.5) : 0), ring, base });
  }
  const slots: (Slot & { order: number })[] = [];
  for (const c of columns) {
    // Nobody stacks coins quite straight
    let [dx, dz] = [0, 0];
    for (let level = 0; level + c.base < 420 && level < COINS; level++) {
      slots.push({ x: c.x + dx, z: c.z + dz, level, ring: c.ring, leans: false, order: level + c.base + next() * 1e-3 });
      dx = dx * 0.93 + 0.042 * (next() - 0.5);
      dz = dz * 0.93 + 0.042 * (next() - 0.5);
    }
  }
  if (stray) slots.push({ x: stray === 'lies' ? 1.06 : 1, z: stray === 'lies' ? 0.1 : 0, level: 0, ring: 0, leans: stray === 'leans', order: 2.5 });
  return slots.sort((a, b) => a.order - b.order).slice(0, COINS + 1);
}

let made: Slot[][] | null = null;
/** For each kind of pile, where its first, second, third coin goes and so on */
export const slotsOf = (kind: number): Slot[] => (made ??= Array.from({ length: KINDS }, (_, k) => places(k)))[kind];

/** How far a pile of this many coins reaches from its middle */
export function reachOf(coins: number): number {
  let reach = 0.52;
  // The coins it takes before each ring starts to fill
  for (const [ring, from] of [[1, 24], [2, 180], [3, 640], [4, 1560], [5, 3080]] as const) {
    reach += APART * Math.min(1, Math.max(0, (coins - from * 0.85) / (from * 0.25 + ring)));
  }
  return reach;
}
