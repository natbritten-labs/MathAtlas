import { describe, expect, it } from 'vitest';
import {
  at, blend, BRASS, carried, carry, CHARACTERS, KINDS, kindOf, legendre, notesOf, overlap, partOf, sampled, type Shape, strike, traces,
} from '@/lib/representation-theory/plate';

const notes = notesOf(BRASS, 1480);
const firsts = (poisson: number, highest: number, kind?: number) =>
  notesOf(poisson, highest).filter((n) => kind === undefined || n.kind === kind).flatMap((n) => n.shapes.map(() => n.frequency));
const places = [[0.13, 0.71], [-0.52, 0.34], [0.9, -0.27], [-0.08, -0.95], [1, 1], [0.4, 0.4]];

describe('notes of the free square plate against published tables', () => {
  // Y. Narita, Natural Frequencies of Isotropic Rectangular Plates in Improved Accuracy, EPI Int. J. Eng. 5 (2022), Table 1, 12 × 12 terms
  it('Narita, ν = 0.3', () => {
    [13.468, 19.596, 24.270, 34.801, 34.801].forEach((f, i) => expect(Math.abs(firsts(0.3, 40)[i] - f)).toBeLessThan(0.0011));
  });
  // The same paper, Table 2: Narita, and D. J. Gorman by another method (superposition)
  it('Narita and Gorman, ν = 0.333', () => {
    const found = firsts(0.333, 40);
    [13.169, 19.224, 24.423, 34.233, 34.233].forEach((f, i) => expect(Math.abs(found[i] - f)).toBeLessThan(0.0011));
    [13.17, 19.22, 24.42, 34.23, 34.23].forEach((f, i) => expect(Math.abs(found[i] - f)).toBeLessThan(0.0051));
  });
  // R. Porter, Bristol 2017, Table 1: fourth powers for a plate of half the side, which come down slowly as he takes more terms
  it('Porter, ν = 0.225, within each way of being even or odd', () => {
    const all = notesOf(0.225, 220).map((n) => ({ kind: n.kind, value: (n.frequency / 4) ** 2 }));
    const of = (...kinds: number[]) => all.filter((n) => kinds.includes(n.kind)).map((n) => n.value);
    const close = (found: number[], table: number[]) => table.forEach((v, i) => { expect(found[i]).toBeLessThan(v); expect(found[i] / v).toBeGreaterThan(0.998); });
    close(of(0, 2), [25.9900, 35.6495, 269.437, 876.747]);
    close(of(4), [80.9341, 235.500, 730.513, 1104.26]);
    close(of(1, 3), [12.4552, 320.969, 375.420, 1526.65, 2687.15]);
  });
});

describe('the shapes', () => {
  it('uses polynomials whose products integrate to 0 or 1', () => {
    // Simpson's rule on a fine grid, which knows nothing of Legendre
    const n = 2000;
    for (const [i, k] of [[0, 0], [3, 3], [3, 7], [12, 12], [4, 12]]) {
      let sum = 0;
      for (let s = 0; s <= n; s++) { const p = legendre((2 * s) / n - 1); sum += p[i] * p[k] * (s === 0 || s === n ? 1 : s % 2 ? 4 : 2); }
      expect((sum * 2) / n / 3).toBeCloseTo(i === k ? 1 : 0, 6);
    }
  });

  it('are at right angles to one another and of size 1', () => {
    const shapes = notes.slice(0, 40).flatMap((n) => n.shapes);
    shapes.forEach((a, i) => shapes.forEach((b, j) => expect(overlap(a, b)).toBeCloseTo(i === j ? 1 : 0, 7)));
  });

  it('obey the equation of the plate inside, Δ²w = k⁴w, by finite differences', () => {
    const h = 0.02;
    for (const i of [2, 6, 10, 14]) {
      const { frequency, shapes: [s] } = notes[i];
      const w = (x: number, y: number) => at(s, x, y);
      for (const [x, y] of [[0.1, 0.2], [-0.4, 0.3], [0.5, -0.55]]) {
        const twice = 20 * w(x, y)
          - 8 * (w(x + h, y) + w(x - h, y) + w(x, y + h) + w(x, y - h))
          + 2 * (w(x + h, y + h) + w(x + h, y - h) + w(x - h, y + h) + w(x - h, y - h))
          + w(x + 2 * h, y) + w(x - 2 * h, y) + w(x, y + 2 * h) + w(x, y - 2 * h);
        const k4 = (frequency / 4) ** 2;
        expect(Math.abs(twice / h ** 4 - k4 * w(x, y))).toBeLessThan(0.02 * k4);
      }
    }
  });

  it('leave the edge free: no bending moment there, to a small part of the moment inside', () => {
    const h = 0.01;
    const bend = (s: Shape, x: number, y: number) =>
      (at(s, x + h, y) - 2 * at(s, x, y) + at(s, x - h, y) + BRASS * (at(s, x, y + h) - 2 * at(s, x, y) + at(s, x, y - h))) / h ** 2;
    for (const i of [2, 5, 10]) {
      const s = notes[i].shapes[0];
      const inside = Math.max(...[-0.6, -0.3, 0, 0.3, 0.6].map((x) => Math.abs(bend(s, x, 0.3))));
      // Polynomials go on past the edge, so differences across it are fine
      expect(Math.abs(bend(s, 1, 0.3))).toBeLessThan(0.02 * inside);
    }
  });

  it('sampled on a grid, they agree with single places', () => {
    const s = notes[30].shapes[0], n = 21, grid = sampled(s, n);
    for (const [i, j] of [[0, 0], [20, 20], [3, 17], [10, 5]]) expect(grid[j * n + i]).toBeCloseTo(at(s, i / 10 - 1, j / 10 - 1), 5);
  });
});

describe('kinds', () => {
  it('has a proper character table: rows at right angles, squares of sizes adding to 8', () => {
    CHARACTERS.forEach((a, i) => CHARACTERS.forEach((b, j) => expect(a.reduce((s, v, g) => s + v * b[g], 0)).toBe(i === j ? 8 : 0)));
    expect(CHARACTERS.reduce((s, row) => s + row[0] ** 2, 0)).toBe(8);
    expect(KINDS.length).toBe(5);
  });

  it('every note matches one row, measured from values at places and not from weights', () => {
    const seen = new Set<number>();
    for (const n of notes) {
      const row = CHARACTERS[n.kind];
      traces(n.shapes).forEach((t, g) => expect(t).toBeCloseTo(row[g], 7));
      if (n.kind < 4) {
        const w = (x: number, y: number) => at(n.shapes[0], x, y);
        for (let g = 0; g < 8; g++) for (const [x, y] of places.slice(0, 3)) expect(carried(w, g)(x, y)).toBeCloseTo(row[g] * w(x, y), 7);
      }
      expect(n.shapes.length).toBe(row[0]);
      seen.add(n.kind);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(kindOf([1, 1, 1, 1, 1, 1, 1, -1])).toBe(-1);
  });

  it('weights and places agree on what a symmetry does', () => {
    const s = blend(notes[3].shapes[0], 0.6, notes[0].shapes[0], 0.8);
    for (let g = 0; g < 8; g++) for (const [x, y] of places) expect(at(carry(s, g), x, y)).toBeCloseTo(carried((u, v) => at(s, u, v), g)(x, y), 9);
  });

  it('a pair turns by a two by two rotation, and mirrors reflect it', () => {
    for (const n of notes.filter((m) => m.kind === 4).slice(0, 12)) {
      const [a, b] = n.shapes as [Shape, Shape];
      const table = (g: number) => [a, b].map((row) => [a, b].map((col) => overlap(carry(col, g), row)));
      const close = (m: number[][], want: number[][]) => m.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(want[i][j], 8)));
      close(table(1), [[0, -1], [1, 0]]);
      close(table(2), [[-1, 0], [0, -1]]);
      for (let g = 4; g < 8; g++) {
        const [[p, q], [r, s]] = table(g);
        expect(p * s - q * r).toBeCloseTo(-1, 8);
        // Nothing leaks out of the pair
        expect(p * p + r * r).toBeCloseTo(1, 8);
      }
    }
  });

  it('a wild motion splits into five parts that add up to it and are at right angles', () => {
    const wild = (x: number, y: number) => Math.exp(x - 0.4 * y) + Math.sin(3 * x * y + y) + (x > 0.2 ? y : 0);
    const parts = KINDS.map((_, k) => partOf(wild, k));
    for (const [x, y] of places) expect(parts.reduce((s, p) => s + p(x, y), 0)).toBeCloseTo(wild(x, y), 10);
    const n = 40, mid = (i: number) => (2 * i + 1) / n - 1;
    for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) {
      let sum = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) sum += parts[i](mid(a), mid(b)) * parts[j](mid(a), mid(b));
      expect(Math.abs(sum) / (n * n)).toBeLessThan(1e-10);
    }
    for (let k = 0; k < 5; k++) for (const [x, y] of places) expect(partOf(parts[k], k)(x, y)).toBeCloseTo(parts[k](x, y), 9);
  });
});

describe('a blow', () => {
  const heard = notes.filter((n) => n.frequency < 700);
  const shares = (x: number, y: number) => strike(heard, x, y, 420).shares;
  it('shares out all of its energy', () => {
    for (const [x, y] of places) { const s = shares(x, y); expect(s.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10); s.forEach((v) => expect(v).toBeGreaterThanOrEqual(0)); }
  });
  it('in the middle only starts the trivial kind, and on a mirror line never the kinds that it reverses', () => {
    expect(shares(0, 0)[0]).toBeCloseTo(1, 10);
    const [, sign, two] = shares(0.43, 0.43);
    expect(sign + two).toBeLessThan(1e-12);
    const middle = shares(0.43, 0);
    expect(middle[1] + middle[3]).toBeLessThan(1e-12);
  });
  it('is shared in the same way at all eight matching places', () => {
    const one = shares(0.31, 0.77);
    for (const [x, y] of [[-0.77, 0.31], [-0.31, -0.77], [0.77, 0.31], [-0.31, 0.77]]) shares(x, y).forEach((v, k) => expect(v).toBeCloseTo(one[k], 9));
  });
});

/** The rule by which the sand moves, on one grain: thrown where the plate shakes, towards stiller places, until it lies still */
it('a grain that is thrown about ends near a still line', () => {
  const s = notes[10].shapes[0], w = (x: number, y: number) => 2 * at(s, x, y);
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let near = 0;
  for (let i = 0; i < 60; i++) {
    let [x, y] = [1.9 * random() - 0.95, 1.9 * random() - 0.95];
    for (let hop = 0; hop < 300 && Math.abs(w(x, y)) > 0.1; hop++) {
      const e = 0.01, v = w(x, y), much = 0.05 * Math.min(1.9, Math.max(0.16, Math.abs(v)));
      const [dx, dy] = [(w(x + e, y) - w(x - e, y)) * Math.sign(v), (w(x, y + e) - w(x, y - e)) * Math.sign(v)], long = Math.hypot(dx, dy) || 1;
      const turn = 2 * Math.PI * random(), far = 2 * random();
      x = Math.min(0.985, Math.max(-0.985, x + much * (Math.cos(turn) * far - dx / long)));
      y = Math.min(0.985, Math.max(-0.985, y + much * (Math.sin(turn) * far - dy / long)));
    }
    if (Math.abs(w(x, y)) <= 0.1) near++;
  }
  expect(near).toBeGreaterThan(54);
});
