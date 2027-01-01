import { describe, expect, it } from 'vitest';
import { LETTERS, ball, inverse, matrixOf, orbit, reduce, turn, type Letter, type Vec } from '@/lib/measure-theory/freegroup';
import { cutInTwo, layers, placeAt, placesOf, turnMatrix, WHOLE, wordAt, wordTable } from '@/lib/measure-theory/doubling';
import { arriving, homes, leaving, lowest, parting, type Spot3 } from '@/components/MeasureTheory/Room/course';
import { createDust, STARTS, WALK } from '@/components/MeasureTheory/Room/dust';

/** As deep as the picture goes on a large screen, and on a phone */
const DEEPEST = 9;
const PHONE = 8;
const table = wordTable(DEEPEST);

describe('the words of the dust', () => {
  it('names the same words as the lesson’s free group, in the same order', () => {
    const { words } = ball(5);
    const t = wordTable(5);
    expect(t.count).toBe(words.length);
    words.forEach((w, i) => expect(wordAt(t, i)).toEqual(w));
  });
  it('holds whole numbers that agree with exact big integers', () => {
    for (let i = 0; i < table.count; i += 977) expect(Array.from(table.turns.slice(9 * i, 9 * i + 9), BigInt)).toEqual(matrixOf(wordAt(table, i)));
  });
  it('has a different turn for every word, up to the depth shown', () => {
    const seen = new Set<string>();
    for (let i = 0; i < table.count; i++) {
      const m = Array.from(table.turns.subarray(9 * i, 9 * i + 9));
      // Not all divisible by 5, so 5^length cannot be cancelled, and words of different lengths differ too
      if (i) expect(m.some((v) => v % 5 !== 0)).toBe(true);
      seen.add(`${table.length[i]}:${m.join()}`);
    }
    expect(seen.size).toBe(2 * 3 ** DEEPEST - 1);
  });
});

describe('the covering', () => {
  it('turns each piece onto every shorter place but those of its reverse, each once', () => {
    for (let depth = 1; depth <= 6; depth++) {
      const { words } = ball(depth);
      for (const l of LETTERS) {
        const moved = words.filter((w) => w[0] === l).map((w) => reduce([inverse(l), ...w]).join(''));
        const want = ball(depth - 1).words.filter((w) => w[0] !== inverse(l)).map((w) => w.join(''));
        expect(moved).toHaveLength((3 ** depth - 1) / 2);
        expect(new Set(moved)).toEqual(new Set(want));
        expect(moved).toHaveLength(want.length);
      }
    }
  });
  it('does so at the full depth, place by place', () => {
    for (const l of LETTERS) {
      const hit = new Uint8Array(table.count);
      for (let i = 1; i < table.count; i++) if (table.first[i] === l) hit[table.rest[i]]++;
      for (let i = 0; i < table.count; i++) expect(hit[i]).toBe(table.length[i] < DEEPEST && table.first[i] !== inverse(l) ? 1 : 0);
    }
  });
  it('is told rightly for every choice of colours shown and turned', () => {
    const depth = 4;
    const { words } = ball(depth);
    for (let k = 0; k < 256; k++) {
      const shown = LETTERS.map((l) => !!(k & (1 << l)));
      const turned = LETTERS.map((l) => !!(k & (16 << l)));
      const hits = new Map<string, number>();
      for (const w of words) {
        if (!w.length || !shown[w[0]]) continue;
        const at = (turned[w[0]] ? w.slice(1) : w).join('');
        hits.set(at, (hits.get(at) ?? 0) + 1);
      }
      const on = layers(shown, turned);
      for (const w of ball(depth - 1).words) expect(hits.get(w.join('')) ?? 0).toBe(on[w.length ? w[0] : 4]);
    }
    expect(placesOf(depth).reduce((a, b) => a + b)).toBe(ball(depth - 1).words.length);
  });
});

describe('the grains', () => {
  it('lie on the sphere where the lesson’s own turns put them, with the colour of the last turn', () => {
    for (const start of STARTS) {
      const t = wordTable(6);
      const there = orbit(ball(6), start);
      for (let i = 0; i < t.count; i++) {
        const p = placeAt(t, i, start);
        expect(Math.abs(Math.hypot(...p) - 1)).toBeLessThan(1e-12);
        expect(Math.hypot(...p.map((v, k) => v - there[i][k]))).toBeLessThan(1e-12);
        if (!i) continue;
        const back = turn(inverse(t.first[i] as Letter), p);
        expect(Math.hypot(...back.map((v, k) => v - there[t.rest[i]][k]))).toBeLessThan(1e-12);
      }
    }
  });
  it.each([[DEEPEST, 3], [PHONE, 4.5]])('show all four colours in every patch, at depth %i within %f degrees', (depth, degrees) => {
    const { geometry, total } = createDust(depth);
    const place = geometry.getAttribute('position').array, word = geometry.getAttribute('aWord').array;
    expect(total).toBe(8 * (2 * 3 ** depth - 1));
    const near = Math.cos((degrees * Math.PI) / 180);
    const patches = Array.from({ length: 300 }, (_, i) => {
      const h = 1 - (2 * i + 1) / 300, r = Math.sqrt(1 - h * h), a = i * 2.399963;
      return [r * Math.cos(a), r * Math.sin(a), h];
    });
    const found = patches.map(() => new Set<number>());
    let off = 0;
    for (let i = 0; i < total; i++) {
      const [x, y, z] = [place[3 * i], place[3 * i + 1], place[3 * i + 2]];
      off = Math.max(off, Math.abs(Math.hypot(x, y, z) - 1));
      for (let k = 0; k < 300; k++) if (x * patches[k][0] + y * patches[k][1] + z * patches[k][2] > near) found[k].add(word[4 * i]);
    }
    expect(off).toBeLessThan(2e-7);
    for (const colours of found) for (const l of LETTERS) expect(colours.has(l)).toBe(true);
  });
  it('follows a way that uses all four turns', () => {
    expect(reduce(WALK)).toHaveLength(WALK.length);
    expect(new Set(WALK).size).toBe(4);
  });
});

describe('the course of the pieces', () => {
  const points: Vec[] = Array.from({ length: 12 }, (_, i) => placeAt(table, 1 + 3001 * i, STARTS[i % 8]));
  const carry = (m: number[], [x, y, z]: Vec, at: Spot3) => [0, 1, 2].map((r) => m[3 * r] * x + m[3 * r + 1] * y + m[3 * r + 2] * z + at[r]);
  it.each([false, true])('only turns and carries them: no distance in a piece changes at any moment (phone: %s)', (small) => {
    const [[home], pair, four] = homes(small);
    for (const [from, goals] of [[home, pair], [pair[0], four.slice(0, 2)], [pair[1], four.slice(2)]] as [Spot3, Spot3[]][]) for (const l of LETTERS) for (let k = 0; k <= 200; k++) {
      const { at, part } = parting(l, k / 200, from, goals[l >> 1], small, 1);
      const now = points.map((p) => carry(turnMatrix(inverse(l), part), p, at));
      for (let i = 0; i < points.length; i++) for (let j = 0; j < i; j++) {
        const before = Math.hypot(...points[i].map((v, c) => v - points[j][c])), after = Math.hypot(...now[i].map((v, c) => v - now[j][c]));
        expect(Math.abs(before - after)).toBeLessThan(1e-12);
      }
    }
  });
  it('hands the same rigid motions to the picture', () => {
    const dust = createDust(1);
    const own = dust.clouds[0];
    for (const l of LETTERS) for (const part of [0, 0.37, 1]) {
      dust.pose(0, l, own.uTurn.value[0].clone().identity(), part, [0, 0, 0], 1, 0, 0);
      const m = own.uTurn.value[l];
      expect(m.determinant()).toBeCloseTo(1, 12);
      const e = m.clone().multiply(m.clone().transpose()).elements;
      e.forEach((v, i) => expect(v).toBeCloseTo(i % 4 ? 0 : 1, 12));
    }
  });
  it('begins with one fruit and ends with each pair together where a new one lies', () => {
    const [[home], pair] = homes(false);
    for (const l of LETTERS) {
      expect(parting(l, 0, home, pair[l >> 1], false, 1)).toMatchObject({ at: home, part: 0 });
      expect(parting(l, 1, home, pair[l >> 1], false, 1)).toMatchObject({ at: pair[l >> 1], part: l & 1 ? 0 : 1 });
    }
    expect([leaving(0), leaving(1), arriving(0), arriving(1)]).toEqual([1, 0, 0, 1]);
    for (const all of homes(false)) for (const [i, p] of all.entries()) for (const q of all.slice(0, i)) expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeGreaterThan(2);
    for (const all of homes(true)) for (const [i, p] of all.entries()) for (const q of all.slice(0, i)) expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeGreaterThan(1.99);
  });
});

describe('the honest cut', () => {
  it('gives two parts that add up exactly, and agree with slices added up one by one', () => {
    for (let k = -10; k <= 10; k++) {
      const [p, q] = cutInTwo(k);
      expect(Number.isInteger(p) && Number.isInteger(q)).toBe(true);
      expect(p + q).toBe(WHOLE);
      let sum = 0;
      const n = 20000, d = k / 10;
      for (let i = 0; i < n; i++) { const x = -1 + ((d + 1) * (i + 0.5)) / n; sum += (1 - x * x) * (d + 1) / n; }
      expect((sum * WHOLE * 3) / 4).toBeCloseTo(p, 1);
    }
  });
  it('lays each part on the stone', () => {
    for (const [fy, d] of [[0.36, -0.7], [0.36, 0.3], [0.1, 0.7], [0.1, -0.5]]) {
      let low = 0;
      for (let i = 0; i < 400000; i++) {
        const h = 1 - (2 * i + 1) / 400000, r = Math.sqrt(1 - h * h), a = i * 2.399963;
        if (h * fy + r * Math.cos(a) * Math.sqrt(1 - fy * fy) < d) low = Math.min(low, h);
      }
      // On the rim the lowest point may lie between two samples
      expect(Math.abs(low - lowest(fy, d))).toBeLessThan(0.01);
    }
  });
});
