import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BRIDGES, finish, LANDS, oddLands, openBridges, standing, STUCK_WALKS, wander } from '@/lib/graph-theory/konigsberg';
import type { Link } from '@/lib/graph-theory/routes';
import { makeSeededRandom } from '@/lib/ramsey/colouring';

const seven = BRIDGES.map((b) => b.ends);

/** Every walk there is from one land, found by trying everything, without using the library */
function everyWalk(links: readonly Link[], start: number): number[][] {
  const found: number[][] = [];
  const go = (at: number, used: number[]) => {
    let stuck = true;
    links.forEach(([a, b], k) => {
      if (used.includes(k) || (a !== at && b !== at)) return;
      stuck = false;
      go(a === at ? b : a, [...used, k]);
    });
    if (stuck) found.push(used);
  };
  go(start, []);
  return found;
}
const longest = (links: readonly Link[]) => Math.max(...LANDS.flatMap((_, s) => everyWalk(links, s).map((w) => w.length)));

describe('the seven bridges', () => {
  it('are the ones in the lesson, with the same names and the same ends', () => {
    const lesson = readFileSync('components/GraphTheory/Paths/EulerianPathFinder.tsx', 'utf8');
    for (const land of LANDS) expect(lesson).toContain(`'${land}'`);
    const slots = [...lesson.matchAll(/\[(\d), (\d)\][^\n]*?'([A-Z][a-z]+)'/g), ...lesson.matchAll(/ends: \[(\d), (\d)\][^\n]*name: '([A-Z][a-z]+)'/g)];
    const theirs = new Map(slots.map(([, a, b, name]) => [name, [+a, +b]]));
    for (const { name, ends } of BRIDGES) expect(theirs.get(name), name).toEqual([...ends]);
  });

  it('leave an odd number at every piece of land: 3, 3, 5 and 3', () => {
    expect(LANDS.map((_, land) => seven.filter((e) => e.includes(land)).length)).toEqual([3, 3, 5, 3]);
    expect(oddLands(seven)).toEqual([0, 1, 2, 3]);
  });

  it('cannot all be crossed once each: the longest walk crosses six', () => {
    expect(longest(seven)).toBe(6);
    for (let start = 0; start < 4; start++) {
      expect(finish(seven, { start, crossed: [] })).toBeNull();
      for (const crossed of everyWalk(seven, start)) expect(openBridges(seven, { start, crossed })).toEqual([]);
    }
  });

  it('can all be crossed once each after adding any one bridge between two pieces of land', () => {
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
      const eight: Link[] = [...seven, [a, b]];
      expect(longest(eight)).toBe(8);
      const odd = [0, 1, 2, 3].filter((v) => v !== a && v !== b);
      expect(oddLands(eight)).toEqual(odd);
      for (let start = 0; start < 4; start++) {
        expect(everyWalk(eight, start).some((w) => w.length === 8)).toBe(odd.includes(start));
        expect(finish(eight, { start, crossed: [] })?.length ?? 0).toBe(odd.includes(start) ? 8 : 0);
      }
    }
  });
});

describe('the walks in the opening', () => {
  it('are walks that get stuck with one bridge still dark, a different one each time', () => {
    const dark = STUCK_WALKS.map(({ start, crossed }) => {
      expect(everyWalk(seven, start)).toContainEqual([...crossed]);
      expect(crossed).toHaveLength(6);
      return seven.findIndex((_, k) => !crossed.includes(k));
    });
    expect(new Set(dark).size).toBe(2);
    expect(dark.map((k) => BRIDGES[k].name)).toEqual(['Shopkeeper', 'High']);
    expect(STUCK_WALKS.map((w) => LANDS[standing(seven, w)])).toEqual(['the south bank', 'Kneiphof']);
  });
});

describe('the rule for any bridges', () => {
  it('agrees with trying every walk, on many small towns', () => {
    const random = makeSeededRandom(1736);
    let possible = 0;
    for (let n = 0; n < 400; n++) {
      const links = Array.from({ length: 1 + Math.floor(random() * 7) }, (): Link => {
        const a = Math.floor(random() * 4);
        return [a, (a + 1 + Math.floor(random() * 3)) % 4];
      });
      for (let start = 0; start < 4; start++) {
        const all = everyWalk(links, start);
        const can = all.some((w) => w.length === links.length);
        const way = finish(links, { start, crossed: [] });
        expect(way !== null).toBe(can);
        if (!way) continue;
        possible++;
        expect(all).toContainEqual(way);
        expect([0, 2]).toContain(oddLands(links).length);
        // From half way along a walk that works, the rest can still be done
        expect(finish(links, { start, crossed: way.slice(0, links.length >> 1) })).not.toBeNull();
      }
      const walk = wander(links, n % 4, random);
      expect(everyWalk(links, n % 4)).toContainEqual([...walk.crossed]);
    }
    expect(possible).toBeGreaterThan(100);
  });
});
