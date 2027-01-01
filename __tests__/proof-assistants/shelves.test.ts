import { beforeAll, describe, expect, it } from 'vitest';
import { type Library, loadLibrary, reach, total } from '@/lib/proof-assistants/mathlib';
import * as Raw from '@/lib/proof-assistants/mathlib-data';
import { COUNTS, FIRST_BOOK, PLAIN, PYTHAGORAS } from '@/components/ProofAssistants/Room/words';
import { arrange, BAY, BAYS, PILLAR, RINGS, type Shelves, SUBJECTS, TALLEST } from '@/lib/proof-assistants/shelves';

let lib: Library;
let shelves: Shelves;
beforeAll(async () => { lib = await loadLibrary(); shelves = arrange(lib); });
const at = (name: string) => lib.names.indexOf(name);

/** The raw text of the data file, read here without the library's own code */
const rawEdges = Raw.EDGES.split(' ').map((s) => (s === '-' ? [] : s.split(',').map((x) => parseInt(x, 36))));

describe('the shelves', () => {
  it('puts every file on a shelf once', () => {
    const { ring, x, y, thick, tall, turn } = shelves;
    for (const list of [ring, x, y, thick, tall, turn]) expect(list.length).toBe(8791);
    expect([...x, ...y].every(Number.isFinite)).toBe(true);
    expect(new Set(ring).size).toBe(RINGS);
    expect(new Set(lib.names).size).toBe(8791);
    expect(shelves.depths[0][0]).toBe(0);
    shelves.depths.slice(1).forEach(([from], r) => expect(from).toBe(shelves.depths[r][1]));
  });

  it('never rests a book on one from a higher shelf, and so not from a higher gallery', () => {
    let same = 0;
    rawEdges.forEach((down, i) => down.forEach((j) => {
      if (shelves.ring[j] > shelves.ring[i]) throw new Error(`${lib.names[i]} is below ${lib.names[j]}`);
      if (shelves.ring[j] === shelves.ring[i]) same++;
    }));
    expect(same).toBeGreaterThan(0); // books on one shelf can rest on each other, as the notes say
  });

  it('agrees with depths found by peeling the graph, a layer at a time', () => {
    // A file is in layer k when all its imports are in earlier layers and one is in layer k − 1
    const layer = new Int32Array(rawEdges.length).fill(-1);
    let rest = rawEdges.map((_, i) => i);
    for (let k = 0; rest.length; k++) {
      const now = rest.filter((i) => rawEdges[i].every((j) => layer[j] >= 0));
      expect(now.length).toBeGreaterThan(0);
      now.forEach((i) => { layer[i] = k; });
      rest = rest.filter((i) => layer[i] < 0);
    }
    layer.forEach((d, i) => {
      const [from, to] = shelves.depths[shelves.ring[i]];
      expect(d).toBe(lib.depth[i]);
      if (d < from || d >= to) throw new Error(lib.names[i]);
    });
  });

  it('keeps the books apart, between the pillars and under the next shelf', () => {
    const corners = (i: number) => {
      const [c, s, w, h] = [Math.cos(shelves.turn[i]), Math.sin(shelves.turn[i]), shelves.thick[i] / 2, shelves.tall[i] / 2];
      return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [shelves.x[i] + a * c - b * s, shelves.y[i] + a * s + b * c]);
    };
    const apart = (p: number[][], q: number[][]) => [[p, q], [q, p]].some(([a, b]) => a.some((_, k) => {
      const [[x0, y0], [x1, y1]] = [a[k], a[(k + 1) % 4]];
      return b.every(([x, y]) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0) <= 1e-4);
    }));
    const bays = new Map<number, number[]>();
    lib.names.forEach((_, i) => {
      const bay = Math.floor(shelves.x[i] / BAY);
      for (const [x, y] of corners(i)) {
        expect(x).toBeGreaterThan(bay * BAY + PILLAR - 1e-4);
        expect(x).toBeLessThan((bay + 1) * BAY - PILLAR + 1e-4);
        expect(y).toBeGreaterThan(-1e-4);
        expect(y).toBeLessThan(TALLEST);
      }
      const key = shelves.ring[i] * BAYS + bay;
      bays.set(key, [...(bays.get(key) ?? []), i]);
    });
    for (const books of bays.values())
      books.forEach((i, k) => books.slice(k + 1).forEach((j) => {
        if (!apart(corners(i), corners(j))) throw new Error(`${lib.names[i]} and ${lib.names[j]} overlap`);
      }));
  });

  it('knows where the first book will stand before the library arrives', () => {
    const i = at(PYTHAGORAS);
    expect(shelves.turn[i]).toBe(0);
    for (const k of ['ring', 'x', 'y', 'thick', 'tall'] as const) expect(shelves[k][i]).toBeCloseTo(FIRST_BOOK[k], 2);
  });

  it('sorts each shelf by subject, and makes longer files thicker', () => {
    for (let r = 0; r < RINGS; r++) {
      const row = lib.names.map((_, i) => i).filter((i) => shelves.ring[i] === r).sort((a, b) => Math.floor(shelves.x[a] / BAY) - Math.floor(shelves.x[b] / BAY));
      for (let k = 1; k < row.length; k++)
        if (Math.floor(shelves.x[row[k]] / BAY) > Math.floor(shelves.x[row[k - 1]] / BAY)) expect(shelves.subject[row[k]]).toBeGreaterThanOrEqual(shelves.subject[row[k - 1]]);
    }
    expect(SUBJECTS[shelves.subject[at('Topology.Basic')]].name).toBe('Geometry and topology');
    const byLines = lib.names.map((_, i) => i).sort((a, b) => lib.lines[a] - lib.lines[b]);
    byLines.slice(1).forEach((i, k) => expect(shelves.thick[i]).toBeGreaterThanOrEqual(shelves.thick[byLines[k]]));
  });
});

describe('what the captions count', () => {
  /** A plain search over the raw text: keep adding the imports of what has been found, until nothing is new */
  const below = (name: string) => {
    let found = new Set<number>();
    let edge = new Set(rawEdges[at(name)]);
    while (edge.size) {
      found = new Set([...found, ...edge]);
      edge = new Set([...edge].flatMap((i) => rawEdges[i]).filter((i) => !found.has(i)));
    }
    return found;
  };
  /** The other way round: files whose own search downwards meets this one, remembered from file to file */
  const above = (name: string) => {
    const goal = at(name);
    const known = new Map<number, boolean>([[goal, true]]);
    const meets = (i: number): boolean => {
      if (!known.has(i)) known.set(i, rawEdges[i].some(meets));
      return known.get(i)!;
    };
    return rawEdges.filter((_, i) => meets(i) && i !== goal).length;
  };
  it('matches a plain search', () => {
    expect(COUNTS.files).toBe(rawEdges.length);
    expect(COUNTS.readOn).toBe(Raw.READ_ON);
    expect(below(PYTHAGORAS).size).toBe(COUNTS.pythagoras);
    expect(below('Probability.CentralLimitTheorem').size).toBe(3038);
    expect(below('Data.Nat.Prime.Infinite').size).toBe(344);
    expect(above(PLAIN)).toBe(COUNTS.plain);
    for (const name of [PYTHAGORAS, 'NumberTheory.LSeries.PrimesInAP', PLAIN]) {
      expect(total(reach(lib.imports, at(name)))).toBe(below(name).size);
      expect(total(reach(lib.usedBy, at(name)))).toBe(above(name));
    }
  });

  it('has one file that imports nothing, on the lowest shelf, under all the others', () => {
    const ground = rawEdges.flatMap((down, i) => (down.length ? [] : [i]));
    expect(ground).toHaveLength(1);
    expect(shelves.ring[ground[0]]).toBe(0);
    expect(above(lib.names[ground[0]])).toBe(8790);
  });

  it('lights sets that are closed: whatever a lit book imports is lit', () => {
    for (const i of [...lib.hundred.map(([, , , file]) => file), 0, 4000, 8790]) {
      const lit = reach(lib.imports, i);
      rawEdges.forEach((down, k) => { if (lit[k]) down.forEach((j) => { if (!lit[j]) throw new Error(lib.names[j]); }); });
      const over = reach(lib.usedBy, i);
      rawEdges.forEach((down, k) => { if (!over[k] && k !== i) down.forEach((j) => { if (over[j]) throw new Error(lib.names[k]); }); });
    }
  });
});
