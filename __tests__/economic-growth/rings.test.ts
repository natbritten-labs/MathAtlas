import { describe, expect, it } from 'vitest';
import { MPD_SERIES } from '@/lib/economic-growth/data/maddison';
import { WAVES, ahead, drawnAt, growTree, incomeAt, reachIn, resinWidth, ringAt } from '@/lib/economic-growth/rings';
import { COUNTRIES, OPENING, dollars, halfway, placeIn, tellAhead, tellPause, tellRing, tellTree } from '@/components/EconomicGrowth/Room/words';
import { ERAS, toneOf } from '@/components/EconomicGrowth/Room/wood';

const trees = COUNTRIES.map(({ code }) => growTree(code));
const [japan, china, britain, india, korea, usa] = trees;

/** The figures straight from the data file, without the module's own helpers */
const raw = (code: string) => {
  const { early, gdppc } = MPD_SERIES[code];
  return gdppc.flatMap((value, i) => (value == null ? [] : [{ year: i < early.length ? early[i] : 1950 + i - early.length, value }]));
};
const at = (code: string, year: number) => raw(code).find((p) => p.year === year)!.value;

describe('radii against the raw figures', () => {
  it.each(trees.map((t) => [t.code, t] as const))('%s: the wood reaches the highest figure so far', (code, tree) => {
    let high = 0;
    for (const { year, value } of raw(code)) {
      if (year < tree.start) continue;
      high = Math.max(high, value);
      expect(reachIn(tree, year)).toBeCloseTo(high, 6);
      expect(tree.incomes[year - tree.start]).toBeCloseTo(value, 6);
    }
    expect(tree.reach).toBe(high);
    expect(tree.heart).toBe(at(code, tree.start));
  });

  it.each(trees.map((t) => [t.code, t] as const))('%s: rings join without gaps, and every year is a ring or a wait', (code, tree) => {
    let edge = tree.heart;
    for (const ring of tree.rings) {
      expect(ring.inner).toBe(edge);
      expect(ring.outer).toBeGreaterThan(ring.inner);
      edge = ring.outer;
    }
    expect(edge).toBe(tree.reach);
    const waits = tree.pauses.reduce((n, p) => n + p.to - p.from + 1, 0);
    expect(tree.rings.length + waits).toBe(tree.end - tree.start);
    const years = new Set(raw(code).map((p) => p.year));
    for (const ring of tree.rings) expect(ring.estimate).toBe(years.has(ring.year));
  });

  it('grows part of a ring in part of a year', () => {
    const ring = britain.rings.find((r) => r.year === 2017)!;
    expect(reachIn(britain, 2016.5)).toBeCloseTo((ring.inner + ring.outer) / 2, 6);
    expect(reachIn(britain, 1252)).toBe(1320);
    expect(reachIn(britain, 1500)).toBe(1967);
  });
});

describe('years without new wood', () => {
  const waits = (tree: typeof usa, year: number) => tree.pauses.find((p) => p.from <= year && year <= p.to);

  it('finds the setbacks the figures show', () => {
    for (const tree of [britain, japan, usa]) {
      expect(waits(tree, 2009)).toBeDefined();
      expect(waits(tree, 2020)).toBeDefined();
    }
    expect(waits(korea, 2009)).toMatchObject({ from: 2009, to: 2009 });
    expect(waits(india, 2020)).toMatchObject({ from: 2020, to: 2020 });
    expect(waits(china, 2009)).toBeUndefined();
    expect(waits(china, 2020)).toBeUndefined();
    expect(waits(britain, 2009)!.depth).toBeCloseTo(1 - 34402 / 36817, 9);
  });

  it('does not show the 1930s for Britain or the United States, whose figures here are ten years apart', () => {
    expect(waits(usa, 1932)).toBeUndefined();
    expect(waits(britain, 1931)).toBeUndefined();
    expect(waits(korea, 1932)).toBeDefined();
  });

  it('finds the long waits', () => {
    expect(waits(britain, 1500)).toMatchObject({ since: 1392, from: 1393, level: 1967 });
    expect(at('GBR', 1660)).toBeLessThan(1967);
    expect(at('GBR', 1680)).toBeGreaterThan(1967);
    expect(waits(china, 1900)).toMatchObject({ since: 1700, level: 1543 });
    expect(at('CHN', 1974)).toBeLessThan(1543);
    expect(at('CHN', 1975)).toBeGreaterThan(1543);
  });

  it('draws more resin for a longer or deeper wait, never more than the wood it lies in', () => {
    for (const tree of trees) {
      const sorted = [...tree.pauses].sort((a, b) => a.loss - b.loss);
      sorted.forEach((p, i) => { if (i) expect(resinWidth(p)).toBeGreaterThanOrEqual(resinWidth(sorted[i - 1])); });
      for (const p of tree.pauses) expect(p.level - resinWidth(p)).toBeGreaterThan(0);
    }
  });
});

describe('the waver of the wood', () => {
  const incomes = [300, 598, 1320, 3343, 11061, 39113, 58487, 250000];

  it('leaves the mean distance of a ring exactly its income', () => {
    for (const r of incomes) for (const seed of [0, 2, 5]) {
      let sum = 0;
      for (let i = 0; i < 360; i++) sum += drawnAt(r, (i / 360) * 2 * Math.PI, seed);
      expect(sum / 360 / r).toBeCloseTo(1, 10);
    }
  });

  it('never lets one ring touch the next', () => {
    for (const [seed, tree] of trees.entries()) for (let a = 0; a < 240; a++) {
      const angle = (a / 240) * 2 * Math.PI;
      let last = drawnAt(tree.heart, angle, seed);
      for (const ring of tree.rings) {
        const next = drawnAt(ring.outer, angle, seed);
        // A ring is never squeezed by more than a tenth or so
        expect(next - last).toBeGreaterThan(0.8 * (ring.outer - ring.inner));
        last = next;
      }
    }
    // The same for all incomes: the shape cannot change faster than the ring grows
    expect(WAVES.reduce((s, [, size, , drift]) => s + size * (1 + Math.abs(drift)), 0)).toBeLessThan(0.2);
  });

  it('is undone when a finger asks which income lies under it', () => {
    for (const r of incomes) for (let a = 0; a < 50; a++) {
      const angle = a * 0.1257 - 3;
      expect(Math.abs(incomeAt(drawnAt(r, angle, 2), angle, 2) / r - 1)).toBeLessThan(1e-6);
    }
    for (const [seed, tree] of trees.entries()) tree.rings.forEach((ring, i) => {
      const middle = (ring.inner + ring.outer) / 2;
      expect(ringAt(tree, incomeAt(drawnAt(middle, i, seed), i, seed))).toBe(i);
    });
    expect(ringAt(britain, 1000)).toBe(-1);
    expect(britain.rings[ringAt(britain, 1e6)].year).toBe(2019);
  });
});

describe('what the words say', () => {
  const said = OPENING.map(([, line]) => line).join(' ');

  it('1252, and 500 years later', () => {
    expect(said).toContain('England begin here, in 1252');
    expect(at('GBR', 1252)).toBe(1320);
    const later = reachIn(britain, 1752) / 1320;
    expect(later).toBeGreaterThan(1.9);
    expect(later).toBeLessThan(2.15);
  });

  it('1800 is one twelfth of the way, and less than a hundredth of the wood', () => {
    const part = at('GBR', 1800) / Math.max(...raw('GBR').map((p) => p.value));
    expect(Math.round(1 / part)).toBe(12);
    expect(britain.rings.some((r) => r.year === 1800 && r.outer === 3343 && r.estimate)).toBe(true);
    // The area as it is drawn, waver and all
    const area = (r: number) => { let s = 0; for (let i = 0; i < 720; i++) s += drawnAt(r, (i / 720) * 2 * Math.PI, 2) ** 2; return s; };
    expect(area(3343) / area(britain.reach)).toBeLessThan(0.01);
  });

  it('2 per cent a year, and 35 years', () => {
    const pace = Math.exp(Math.log(at('GBR', 2000) / at('GBR', 1950)) / 50) - 1;
    expect(Math.round(100 * pace)).toBe(2);
    let years = 0;
    for (let income = 1; income < 2; income *= 1.02) years++;
    expect(Math.abs(years - 35)).toBeLessThanOrEqual(1);
    expect(tellAhead(0.02)).toContain('about 35 years');
    expect(tellAhead(0.02)).toContain('2.7 times');
    expect(tellAhead(0.01)).toContain('about 70 years');
    expect(tellAhead(0.03)).toContain('about 23 years');
    let grown = britain.latest;
    for (let i = 0; i < 50; i++) grown *= 1.03;
    expect(ahead(britain, 0.03, 50)).toBeCloseTo(grown, 4);
  });

  it('small old hearts, different times, different widths', () => {
    for (const tree of trees) expect(tree.heart / tree.reach).toBeLessThan(0.17);
    const halves = trees.map((t) => halfway(t, t.end)!);
    expect(Math.max(...halves) - Math.min(...halves)).toBeGreaterThan(30);
    halves.forEach((year, i) => {
      const top = Math.max(...raw(trees[i].code).map((p) => p.value));
      expect(at(trees[i].code, year)).toBeGreaterThanOrEqual(top / 2);
      expect(at(trees[i].code, year - 1)).toBeLessThan(top / 2);
    });
  });

  it('names the place each part of the series is about', () => {
    expect([1252, 1699, 1700, 1869, 1870, 2022].map((y) => placeIn(2, y))).toEqual(['England', 'England', 'Great Britain', 'Great Britain', 'United Kingdom', 'United Kingdom']);
    expect(placeIn(0, 1000)).toBe('Japan');
  });

  it('gives sentences about rings, waits and trees that the figures bear out', () => {
    expect(dollars(1320)).toBe('$1,300');
    expect(dollars(39113)).toBe('$39,100');
    expect(tellTree(5, usa)).toBe(`The United States, with estimates from 1650. Since ${halfway(usa, 2022)} the wood has about doubled its reach.`);
    for (const tree of trees) expect(Math.abs(tree.reach / reachIn(tree, halfway(tree, tree.end)!) - 2)).toBeLessThan(0.15);
    const ring = britain.rings.findIndex((r) => r.year === 1960);
    const year = halfway(britain, 1960)!;
    expect(tellRing(britain, ring)).toContain(`twice as high as in about ${year}`);
    expect(reachIn(britain, year) * 2).toBeGreaterThanOrEqual(at('GBR', 1960));
    expect(reachIn(britain, year - 1) * 2).toBeLessThan(at('GBR', 1960));
    expect(tellRing(britain, britain.rings.findIndex((r) => r.year === 1905))).toContain('between two estimates');
    expect(tellPause(britain, britain.pauses.findIndex((p) => p.from === 2008))).toBe('From 2008 to 2014 income did not pass its high of 2007, and at worst was 7 per cent below it. No new wood, only resin.');
  });
});

describe('the colours of time', () => {
  const light = ([r, g, b]: readonly number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

  it('grow lighter with every era, so that a later year is never darker', () => {
    for (let i = 1; i < ERAS.length; i++) expect(light(ERAS[i][1])).toBeGreaterThan(light(ERAS[i - 1][1]));
    for (let y = 1001; y <= 2022; y++) expect(toneOf(y)).toBeGreaterThan(toneOf(y - 1));
  });

  it('put every dated colour at its own year', () => {
    ERAS.forEach(([year], i) => expect(toneOf(year)).toBeCloseTo(i / (ERAS.length - 1), 12));
    expect(toneOf(730)).toBe(0);
    expect(toneOf(2030)).toBe(1);
  });

  it('keep all wood up to 1800 near black', () => {
    expect(light(ERAS[1][1])).toBeLessThan(0.01);
    expect(toneOf(1800)).toBeLessThan(1.3 / (ERAS.length - 1));
  });
});
