import { describe, expect, it } from 'vitest';
import {
  addNotes, addShape, buildVessel, energy, loudest, notesOf, NARROW, pluckNotes, pureNote, TOP_NOTE, type Notes, type Vessel,
} from '@/lib/string-theory/worldsheet';

const TURN = 2 * Math.PI;
const CELLS = 256;
const at = (k: number, cells = CELLS) => (TURN * (k + 0.5)) / cells;

/** The shape and the velocity of a loop at a time */
function look(notes: Notes, t: number, cells = CELLS) {
  const [shape, rate] = [new Float64Array(cells), new Float64Array(cells)];
  addShape(notes, t, cells, shape, 0, 1, rate);
  return { shape, rate };
}
const gap = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.max(...Array.from(a, (x, k) => Math.abs(x - b[k])));
const chord = () => addNotes(addNotes(pureNote(3, 0.2, 0.05, 0.4), pureNote(5, 0, 0.1, 1.1)), pluckNotes(2, 0.4, 0.3));

describe('a free closed string', () => {
  it('obeys the wave equation', () => {
    const notes = chord();
    const h = 1e-3;
    const u = (sigma: number, t: number) => {
      let sum = 0;
      for (let n = 1; n <= TOP_NOTE; n++) {
        sum += notes.rc[n - 1] * Math.cos(n * (sigma - t)) + notes.rs[n - 1] * Math.sin(n * (sigma - t))
          + notes.lc[n - 1] * Math.cos(n * (sigma + t)) + notes.ls[n - 1] * Math.sin(n * (sigma + t));
      }
      return sum;
    };
    for (const t of [0, 0.7, 4]) {
      // The fast sum gives the same shape as the plain one
      expect(gap(look(notes, t).shape, Array.from({ length: CELLS }, (_, k) => u(at(k), t)))).toBeLessThan(1e-12);
      for (const s of [0.1, 2, 5]) {
        const tt = (u(s, t + h) - 2 * u(s, t) + u(s, t - h)) / h ** 2;
        const ss = (u(s + h, t) - 2 * u(s, t) + u(s - h, t)) / h ** 2;
        expect(tt).toBeCloseTo(ss, 3);
      }
    }
  });

  it('comes back after one trip round the loop, and note n after an nth of it', () => {
    const { shape } = look(chord(), 0.3);
    expect(gap(look(chord(), 0.3 + TURN).shape, shape)).toBeLessThan(1e-12);
    expect(gap(look(chord(), 0.3 + TURN / 2).shape, shape)).toBeGreaterThan(0.1);
    const pure = pureNote(5, 0.2, 0.1);
    expect(gap(look(pure, 0.3 + TURN / 5).shape, look(pure, 0.3).shape)).toBeLessThan(1e-12);
  });

  it('keeps its energy, which is that of its motion and its stretching together', () => {
    const notes = chord();
    const moving: number[] = [];
    for (const t of [0, 0.5, 1.9, 40]) {
      const { shape, rate } = look(notes, t);
      let sum = 0;
      let motion = 0;
      for (let k = 0; k < CELLS; k++) {
        const slope = (shape[(k + 1) % CELLS] - shape[k]) * (CELLS / TURN);
        motion += 0.5 * rate[k] ** 2 * (TURN / CELLS);
        sum += 0.5 * (rate[k] ** 2 + slope ** 2) * (TURN / CELLS);
      }
      moving.push(motion);
      expect(Math.abs(sum / energy(notes) - 1)).toBeLessThan(0.01);
    }
    // While energy passes from one kind to the other
    expect(Math.max(...moving) / Math.min(...moving)).toBeGreaterThan(1.2);
  });

  it('a pure note stays pure', () => {
    for (const t of [0, 1, 17]) {
      const { shape, rate } = look(pureNote(4, 0.2, 0.07, 0.5), t);
      const notes = notesOf(shape, rate);
      expect(loudest(notes, 1)).toEqual([4]);
      expect(energy(notes) - Math.PI * 16 * ((0.2 ** 2) + (0.07 ** 2))).toBeCloseTo(0, 10);
    }
  });

  it('knows the notes in a pluck, as direct integration finds them', () => {
    const [where, height, width] = [1.3, 0.4, 0.35];
    const bump = (s: number) => [-2, -1, 0, 1, 2].reduce((sum, k) => sum + height * Math.exp(-((s - where + k * TURN) ** 2) / (2 * width ** 2)), 0);
    const notes = pluckNotes(where, height, width);
    for (const n of [1, 2, 3, 7, 12]) {
      let [a, b] = [0, 0];
      const many = 4000;
      for (let k = 0; k < many; k++) {
        const s = (TURN * k) / many;
        a += bump(s) * Math.cos(n * s) * (2 / many);
        b += bump(s) * Math.sin(n * s) * (2 / many);
      }
      expect(notes.rc[n - 1] + notes.lc[n - 1]).toBeCloseTo(a, 9);
      expect(notes.rs[n - 1] + notes.ls[n - 1]).toBeCloseTo(b, 9);
    }
    // The bump itself, less its mean, and at rest
    const { shape, rate } = look(notes, 0);
    const mean = (height * width) / Math.sqrt(TURN);
    expect(gap(shape, Array.from({ length: CELLS }, (_, k) => bump(at(k)) - mean))).toBeLessThan(1e-6);
    expect(Math.max(...rate.map(Math.abs))).toBeLessThan(1e-12);
    // It parts into two bumps of half the height, a quarter of the way round on either side
    const later = look(notes, TURN / 4).shape;
    const top = later.indexOf(Math.max(...later));
    expect(Math.max(...later)).toBeCloseTo(height / 2 - mean, 2);
    expect(Math.abs(Math.cos(at(top) - where))).toBeLessThan(0.05);
  });

  it('is rebuilt from the waves running right and left', () => {
    const { shape, rate } = look(chord(), 2.2);
    const notes = notesOf(shape, rate);
    const again = look(notes, 0);
    expect(gap(again.shape, shape)).toBeLessThan(1e-12);
    expect(gap(again.rate, rate)).toBeLessThan(1e-11);
    // And from then on it moves in the same way
    expect(gap(look(notes, 1.5).shape, look(chord(), 3.7).shape)).toBeLessThan(1e-12);
  });
});

/** Corners, edges and faces of a piece of the mesh, and how many closed edges it has */
function count(index: Uint32Array) {
  const [corners, edges] = [new Set<number>(), new Map<number, number>()];
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const [a, b] = [index[i + k], index[i + ((k + 1) % 3)]];
    corners.add(a);
    const key = Math.min(a, b) * 2 ** 24 + Math.max(a, b);
    edges.set(key, (edges.get(key) ?? 0) + 1);
  }
  const rim = [...edges].filter(([, n]) => n === 1).map(([key]) => [Math.floor(key / 2 ** 24), key % 2 ** 24]);
  return { euler: corners.size - edges.size + index.length / 3, worst: [...edges.values()].reduce((a, b) => Math.max(a, b)), rims: loops(rim) };
}
/** How many closed lines a set of edges makes, given that two edges meet at every point */
function loops(edges: (readonly [number, number] | number[])[]) {
  const to = new Map<number, number[]>();
  for (const [a, b] of edges) { to.set(a, [...(to.get(a) ?? []), b]); to.set(b, [...(to.get(b) ?? []), a]); }
  for (const ends of to.values()) expect(ends.length).toBe(2);
  const met = new Set<number>();
  let many = 0;
  for (const start of to.keys()) {
    if (met.has(start)) continue;
    many++;
    const wait = [start];
    while (wait.length) { const v = wait.pop()!; if (!met.has(v)) { met.add(v); wait.push(...to.get(v)!); } }
  }
  return many;
}
/** Cut the drawn surface at a time, and count the closed lines in the cut */
function slice(v: Vessel, row: number) {
  const lines: [number, number][] = [];
  const time = (p: number) => v.points[3 * p + 2] - row;
  for (let i = 0; i < v.index.length; i += 3) {
    const cut = [0, 1, 2].map((k) => [v.index[i + k], v.index[i + ((k + 1) % 3)]]).filter(([a, b]) => time(a) < 0 !== time(b) < 0)
      .map(([a, b]) => Math.min(a, b) * 2 ** 24 + Math.max(a, b));
    if (cut.length) lines.push([cut[0], cut[1]]);
  }
  return loops(lines);
}

// As it is drawn on a wide screen, and on a phone held upright
describe.each([['wide', 40, 1], ['upright', 20, NARROW]])('the glass vessel, %s', (_, fine, spread) => {
  const vessel = buildVessel(fine, spread);
  const { cells, rows, junctions, strands, points, index, starts } = vessel;

  it('has one smooth piece with three holes at every junction', () => {
    expect(junctions).toHaveLength(14);
    for (const j of junctions) {
      const row = Math.floor(j.row);
      const piece = index.slice(starts[row - 2], starts[row + 3]).filter((_, i, all) => {
        // Only the loops that take part
        const t = 3 * Math.floor(i / 3);
        const cell = [0, 1, 2].map((k) => all[t + k]).find((p) => p < cells * (rows + 1))! % cells;
        return cell >= j.first && cell < j.first + 2 * j.cells;
      });
      expect(count(piece)).toEqual({ euler: -1, worst: 2, rims: 3 });
    }
  });

  it('is closed everywhere but at its first and last moments', () => {
    const { euler, worst, rims } = count(index);
    expect(worst).toBe(2);
    expect(rims).toBe(2); // it begins and ends as one loop
    expect(euler).toBe(-junctions.length);
    // So it has (14 + 2 − 2) / 2 handles
    expect((2 - rims - euler) / 2).toBe(7);
  });

  it('shows two loops before a joining and one after it, when cut at a time', () => {
    for (const j of junctions) {
      const [before, after] = [slice(vessel, j.row - 1.03), slice(vessel, j.row + 1.03)];
      expect(after - before).toBe(j.join ? -1 : 1);
    }
    expect(slice(vessel, 2.2)).toBe(1);
  });

  it('keeps all of the string: the loops of any moment have the same length together', () => {
    for (let row = 0; row < rows; row += 7) {
      const now = strands.flatMap((s) => [0, rows].filter((d) => s.start - d < row && s.end - d > row).map(() => s.cells));
      expect(now.reduce((a, b) => a + b, 0)).toBe(cells);
    }
  });

  it('repeats without a seam, and has no tear or fold', () => {
    const last = 3 * cells * rows;
    for (let i = 0; i < 3 * cells; i++) expect(points[last + i] - (i % 3 === 2 ? rows : 0)).toBeCloseTo(points[i], 3);
    const unit = TURN / cells; // one cell of the widest loop
    for (let i = 0; i < index.length; i++) {
      const [a, b] = [index[i], index[i % 3 === 2 ? i - 2 : i + 1]];
      const far = Math.hypot(points[3 * a] - points[3 * b], points[3 * a + 1] - points[3 * b + 1]);
      expect(far).toBeLessThan(8 * unit);
    }
  });

  // As wide as they are at first, and as thin as old glass is drawn
  it.each([1, 0.36])('keeps loops apart that do not take part in a junction, drawn %d times as wide', (thin) => {
    const { hearts } = vessel;
    const at = (v: number, q: number) => hearts[4 * v + q] + thin * (points[3 * v + q] - hearts[4 * v + q]);
    for (let row = 0; row < rows; row += 4) {
      const now = strands.flatMap((s) => [0, rows].filter((d) => s.start - d < row - 3 && s.end - d > row + 3).map(() => s));
      now.forEach((s, i) => now.slice(i + 1).forEach((r) => {
        let least = 9;
        for (let a = s.first; a < s.first + s.cells; a += 2) for (let b = r.first; b < r.first + r.cells; b += 2) {
          const [p, q] = [row * cells + a, row * cells + b];
          least = Math.min(least, Math.hypot(at(p, 0) - at(q, 0), at(p, 1) - at(q, 1)));
        }
        expect(least).toBeGreaterThan(0.03 * thin);
      }));
    }
  });
});
