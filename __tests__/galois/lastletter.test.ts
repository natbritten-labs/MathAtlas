import { describe, expect, it } from 'vitest';
import { firstPairing, LETTER_PRIMES, letterOrder, linked, moveOf, MOVES, movePairing, pairUp, shapes, squareRoot, squares } from '@/lib/galois/lastletter';

/** Every way of pairing up n signs. */
function* pairings(n: number): Generator<number[]> {
  const out = new Array<number>(n).fill(-1);
  function* go(): Generator<number[]> {
    const x = out.indexOf(-1);
    if (x < 0) { yield [...out]; return; }
    for (let y = x + 1; y < n; y++) if (out[y] === -1) { [out[x], out[y]] = [y, x]; yield* go(); [out[x], out[y]] = [-1, -1]; }
  }
  yield* go();
}
describe('the last letter', () => {
  it.each(LETTER_PRIMES)('p = %i: the three moves generate a group of the right size', (p) => {
    const steps = MOVES.map((m) => moveOf(p, m));
    for (const s of steps) expect([...s].sort((a, b) => a - b)).toEqual(Array.from({ length: p + 1 }, (_, i) => i));
    const seen = new Set([Array.from({ length: p + 1 }, (_, i) => i).join()]);
    const queue = [Array.from({ length: p + 1 }, (_, i) => i)];
    for (let i = 0; i < queue.length; i++) for (const s of steps) { const q = queue[i].map((x) => s[x]); if (!seen.has(q.join())) { seen.add(q.join()); queue.push(q); } }
    expect(queue.length).toBe(letterOrder(p));
  });
  it.each([5, 7, 11])('p = %i: the pairing in the letter takes exactly p shapes', (p) => {
    const a = firstPairing(p);
    a.forEach((y, x) => { expect(y).not.toBe(x); expect(a[y]).toBe(x); });
    expect(shapes(p, a).list).toHaveLength(p);
  });
  it('the fewest shapes of any pairing are p for 5, 7 and 11, and far more for 13', () => {
    const least = (p: number) => {
      const done = new Set<string>();
      let few = Infinity;
      for (const a of pairings(p + 1)) if (!done.has(a.join())) { const { list } = shapes(p, a); list.forEach((b) => done.add(b.join())); few = Math.min(few, list.length); }
      return few;
    };
    expect([5, 7, 11, 13].map(least)).toEqual([5, 7, 11, 78]);
  });
  it.each(LETTER_PRIMES)('p = %i: moves carry shapes to shapes', (p) => {
    const a = firstPairing(p);
    const { list, go } = shapes(p, a);
    expect(new Set(list.map((b) => b.join())).size).toBe(list.length);
    for (const m of MOVES) { expect([...go[m]].sort((x, y) => x - y)).toEqual(list.map((_, i) => i)); list.forEach((b, i) => expect(movePairing(b, moveOf(p, m))).toEqual(list[go[m][i]])); }
    expect(letterOrder(p) % list.length).toBe(0);
    expect(squares(p)).toContain(squareRoot(p));
  });
  it('keeps every sign in one pair when the reader changes one', () => {
    let a = firstPairing(11);
    for (let k = 0; k < 200; k++) { a = pairUp(a, (k * 7) % 12, (k * 5 + 3) % 12); a.forEach((y, x) => { expect(y).not.toBe(x); expect(a[y]).toBe(x); }); }
  });
});
