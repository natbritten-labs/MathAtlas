import { describe, expect, it } from 'vitest';
import { BLOCKS, firstScreen, lightThrough, pierce, secondScreen } from '@/lib/crypto/light-screens';
import { seededRng } from '@/lib/crypto/random';

/** Every row of `n` zeros and ones */
const everyRow = (n: number) => Array.from({ length: 2 ** n }, (_, k) => Uint8Array.from({ length: n }, (_, i) => (k >> i) & 1));
const holesIn = (cells: ArrayLike<number>) => Array.from(cells).reduce((a, b) => a + b, 0);
/** The holes in one dot's block, counted straight from the grid of cells */
const inBlock = (cells: ArrayLike<number>, across: number, dot: number) => {
  const [x, y] = [2 * (dot % across), 2 * Math.floor(dot / across)];
  return cells[y * 2 * across + x] + cells[y * 2 * across + x + 1] + cells[(y + 1) * 2 * across + x] + cells[(y + 1) * 2 * across + x + 1];
};

describe('two pierced screens', () => {
  // Four dots, two by two: 16 pictures and 16 equally likely sets of coin tosses, all of them listed
  const rows = everyRow(4);

  it('pierces exactly two of the four cells of every block', () => {
    for (const bits of rows) for (let dot = 0; dot < 4; dot++) expect(inBlock(pierce(bits, 2), 2, dot)).toBe(2);
    expect(BLOCKS[0].map((c, i) => c + BLOCKS[1][i])).toEqual([1, 1, 1, 1]);
  });

  it('gives each screen alone the same distribution, whatever the picture', () => {
    for (const dark of rows) {
      const seen = new Map<string, number>();
      for (const tosses of rows) {
        const look = pierce(secondScreen(tosses, dark), 2).join('');
        seen.set(look, (seen.get(look) ?? 0) + 1);
      }
      // Each of the 16 possible second screens comes from exactly one set of tosses
      expect(seen.size).toBe(16);
      expect([...seen.values()].every((n) => n === 1)).toBe(true);
    }
  });

  it('shows the picture for every first screen, with half light or none', () => {
    for (const dark of rows) for (const tosses of rows) {
      const light = lightThrough(pierce(tosses, 2), pierce(secondScreen(tosses, dark), 2));
      dark.forEach((d, dot) => expect(inBlock(light, 2, dot)).toBe(d ? 0 : 2));
    }
  });

  it('has exactly one second screen for any first screen and any picture', () => {
    for (const dark of rows) for (const tosses of rows) {
      const wanted = Array.from(dark, (d) => (d ? 0 : 2)).join();
      const found = rows.filter((other) => {
        const light = lightThrough(pierce(tosses, 2), pierce(other, 2));
        return [0, 1, 2, 3].map((dot) => inBlock(light, 2, dot)).join() === wanted;
      });
      expect(found.map((f) => f.join())).toEqual([secondScreen(tosses, dark).join()]);
    }
  });

  it('gives two pictures away when their second screens share a first screen', () => {
    for (const one of rows) for (const two of rows) for (const tosses of rows) {
      const light = lightThrough(pierce(secondScreen(tosses, one), 2), pierce(secondScreen(tosses, two), 2));
      // No first screen is needed, and the coins have dropped out
      one.forEach((d, dot) => expect(inBlock(light, 2, dot)).toBe(d === two[dot] ? 2 : 0));
    }
  });

  it('loses the picture when one screen slides by a whole block', () => {
    // A row of four dots, the second screen slid by one dot: average over every set of tosses
    for (const dark of rows) {
      const total = [0, 0, 0];
      for (const tosses of rows) {
        const [a, b] = [pierce(tosses, 4), pierce(secondScreen(tosses, dark), 4)];
        const slid = Uint8Array.from(a, (_, i) => (i % 8 < 2 ? 0 : b[i - 2]));
        const light = lightThrough(a, slid);
        for (let dot = 1; dot < 4; dot++) total[dot - 1] += inBlock(light, 4, dot);
      }
      // A quarter of the cells everywhere, for light dots and dark dots alike
      expect(total).toEqual([16, 16, 16]);
    }
  });

  it('tosses a fair coin for each dot', () => {
    const n = 40000;
    const tosses = firstScreen(seededRng(1994), n);
    expect(new Set(tosses)).toEqual(new Set([0, 1]));
    // Five standard deviations either side of one half
    expect(Math.abs(holesIn(tosses) / n - 0.5)).toBeLessThan(5 * Math.sqrt(0.25 / n));
    expect(() => secondScreen(tosses, new Uint8Array(n + 1))).toThrow();
  });
});
