import { describe, expect, it } from 'vitest';
import { cooperators, oneDefector, stepTogether, type Grid } from '@/lib/game-theory/evolution';
import { changed, CHASE, helpers, mood, regime, SETTLED } from '@/lib/game-theory/mosaic';

const all = (size: number, v: 0 | 1): Grid => ({ size, cells: new Uint8Array(size * size).fill(v) });
const picture = ({ size, cells }: Grid) => Array.from({ length: size }, (_, r) => Array.from(cells.subarray(r * size, (r + 1) * size), (v) => (v ? '.' : 'D')).join(''));
const run = (g: Grid, b: number, steps: number) => { for (let i = 0; i < steps; i++) g = stepTogether(g, b); return g; };

/**
 * Nowak and May's rules, written again from the 1992 paper in whole numbers: b = p / q, and scores times q.
 * A tie between the two kinds never happens for the values used here.
 */
function byTheBook(rows: string[], p: number, q: number): string[] {
  const n = rows.length;
  const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j]));
  const at = <T>(m: ArrayLike<T>[], r: number, c: number) => m[(r + n) % n][(c + n) % n];
  const score = rows.map((row, r) => [...row].map((me, c) => near.filter(([i, j]) => at(rows, r + i, c + j) === '.').length * (me === '.' ? q : p)));
  return rows.map((row, r) => [...row].map((_, c) => {
    const [i, j] = near.reduce((best, k) => (at(score, r + k[0], c + k[1]) > at(score, r + best[0], c + best[1]) ? k : best));
    return at(rows, r + i, c + j);
  }).join(''));
}

describe('the floor of the Game Theory room', () => {
  it('agrees with the paper’s rules, worked out again in whole numbers', () => {
    let rows = picture(oneDefector(41));
    let g = oneDefector(41);
    for (let i = 0; i < 60; i++) {
      rows = byTheBook(rows, 37, 20);
      g = stepTogether(g, 1.85);
      expect(picture(g)).toEqual(rows);
    }
  });

  it('starts the way it does by hand', () => {
    // The defector earns 8 × 1.85 = 14.8, more than any 9, so all eight neighbours copy it
    const first = run(oneDefector(9), 1.85, 1);
    expect(picture(first)).toEqual(['.........', '.........', '.........', '...DDD...', '...DDD...', '...DDD...', '.........', '.........', '.........']);
    // A corner of that block earns 5 × 1.85 = 9.25 and spreads. The middle of a side earns 3 × 1.85 = 5.55 and does not,
    // but every place beside the block, the middle ones too, touches a corner.
    expect(picture(run(first, 1.85, 1))).toEqual(['.........', '.........', '..DDDDD..', '..DDDDD..', '..DDDDD..', '..DDDDD..', '..DDDDD..', '.........', '.........']);
  });

  it('keeps all eight symmetries of the square, for hundreds of generations', () => {
    const g = run(oneDefector(129), 1.85, 300);
    const rows = picture(g);
    expect([...rows].reverse()).toEqual(rows);
    expect(rows.map((_, c) => rows.map((row) => row[c]).join(''))).toEqual(rows);
  });

  it('neither repeats a picture nor loses either side in 1500 generations, on the room’s floor of 55', () => {
    const seen = new Set<string>();
    let g = oneDefector(55);
    let least = 1;
    for (let i = 0; i < 1500; i++) {
      seen.add(String.fromCharCode(...g.cells));
      g = stepTogether(g, 1.85);
      if (i > 40) least = Math.min(least, cooperators(g));
    }
    expect(seen.size).toBe(1500);
    expect(least).toBeGreaterThan(0.08);
  });

  it('depends on the size of the floor, because the edges join up: on 65, cooperation ends', () => {
    expect(cooperators(run(oneDefector(65), 1.85, 32))).toBeGreaterThan(0);
    expect(cooperators(run(oneDefector(65), 1.85, 33))).toBe(0);
  });

  it('changes character at 9/5 and 2, and nowhere between', () => {
    const start = oneDefector(65);
    const same = run(start, 1.81, 50).cells;
    for (const b of [1.85, 1.93, 1.99]) expect(run(start, b, 50).cells).toEqual(same);
    expect(run(start, 1.79, 50).cells).not.toEqual(same);
    expect(run(start, 2.01, 50).cells).not.toEqual(same);
    // Scores compare i against j × b with i and j at most 9. No ratio i / j falls strictly between the two.
    for (let i = 1; i <= 9; i++) for (let j = 1; j <= 9; j++) expect(i / j > CHASE.from && i / j < CHASE.to).toBe(false);
    expect([1.79, 1.8, 1.81, 1.99, 2].map(regime)).toEqual(['cooperators', 'cooperators', 'chase', 'chase', 'defectors']);
  });

  it('a full carpet turns the way the words say when b moves', () => {
    const carpet = run(oneDefector(55), 1.85, 75);
    const share = (b: number, steps = 60) => cooperators(run(carpet, b, steps));
    expect(share(1.7)).toBeGreaterThan(0.6);
    expect(share(1.8)).toBeGreaterThan(0.6);
    expect(share(1.3)).toBeGreaterThan(0.8);
    expect(share(1.9)).toBeGreaterThan(0.2);
    expect(share(1.9)).toBeLessThan(0.55);
    expect(share(2)).toBeLessThan(0.2);
    expect(share(2.1)).toBeLessThan(0.2);
    expect(share(2.1)).toBeGreaterThan(0);
    expect(share(3.1)).toBe(0);
    // And it shows within ten generations, about five seconds in the room
    expect(share(1.7, 10)).toBeGreaterThan(cooperators(carpet) + 0.15);
    expect(share(2.1, 10)).toBeLessThan(cooperators(carpet) - 0.15);
  });

  it('nine cooperators grow among defectors when b is under 2, and one does not', () => {
    const [nothing, m] = [all(31, 0), 15];
    expect(cooperators(run(changed(nothing, m, m, 1), 1.2, 1))).toBe(0);
    const nine = changed(nothing, m, m, 1, 1);
    expect(nine.cells.reduce((s, v) => s + v, 0)).toBe(9);
    expect(run(nine, 1.95, 1).cells.reduce((s, v) => s + v, 0)).toBe(25);
    for (const b of [2, 2.05, 2.4, 3.1]) expect(cooperators(run(nine, b, 5))).toBeLessThanOrEqual(cooperators(nine));
  });

  it('counts cooperating neighbours without the player, across the joined edges', () => {
    expect(helpers(all(9, 1), 4, 4)).toBe(8);
    expect(helpers(oneDefector(9), 4, 4)).toBe(8);
    expect(helpers(oneDefector(9), 3, 5)).toBe(7);
    expect(helpers(changed(all(9, 1), 8, 8, 0), 0, 0)).toBe(7);
  });

  it('remembers how long a player has kept its mind', () => {
    let m = 5;
    const seen = [0, 0, 0, 1, 1].map((v) => (m = mood(m, v)));
    expect(seen).toEqual([-1, -2, -3, 1, 2]);
    expect(mood(SETTLED, 1)).toBe(SETTLED);
    expect(mood(-SETTLED, 0)).toBe(-SETTLED);
  });
});
