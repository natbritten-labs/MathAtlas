import { describe, expect, it } from 'vitest';
import { checkCertificate, follows } from '@/lib/coloring-plane/certificate';
import { golombPoints, pointsH, pointsJ, pointsK, spindlePoints } from '@/lib/coloring-plane/constructions';
import { chromaticNumber, independenceNumber, searchOrder, traceSearch, tryEverything } from '@/lib/coloring-plane/exhaustive';
import { isProper, unitDistanceGraph } from '@/lib/coloring-plane/graph';
import { hexagonsOf, middleProblem, namedGraph, noTripleProblem, TRIPLE_COLORINGS } from '@/lib/coloring-plane/jobs';
import { seeded } from '@/lib/coloring-plane/near';
import { clausesOf, ColoringSolver, solveColoring, symmetryBreak, type ColoringProblem } from '@/lib/coloring-plane/solver';

const SPINDLE = unitDistanceGraph(spindlePoints());
const GOLOMB = unitDistanceGraph(golombPoints());

const randomGraph = (n: number, share: number, random: () => number) => {
  const edges: [number, number][] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (random() < share) edges.push([a, b]);
  return { n, edges };
};

describe('two methods that share no code', () => {
  it('agree on every small graph tried', () => {
    const random = seeded(7);
    for (let t = 0; t < 250; t++) {
      const g = randomGraph(4 + Math.floor(random() * 7), 0.25 + 0.6 * random(), random);
      for (const k of [2, 3, 4]) {
        const quick = solveColoring({ ...g, k });
        const slow = tryEverything(g, k, { stopAtFirst: true });
        expect(quick.status).toBe(slow.first ? 'colorable' : 'impossible');
        if (quick.colors) expect(isProper(g, quick.colors, k)).toBe(true);
        const trace = traceSearch(g, k, symmetryBreak({ ...g, k }), 100_000);
        expect(!!trace.answer).toBe(!!slow.first);
      }
    }
  });

  it('counts colorings correctly on graphs with a known formula', () => {
    const cycle = (n: number) => ({ n, edges: Array.from({ length: n }, (_, i): [number, number] => [i, (i + 1) % n]) });
    // A cycle has 2^n ± 2 three-colorings; dividing by the six ways to name three colors leaves those that use all three.
    for (const n of [3, 5, 7, 9]) expect(tryEverything(cycle(n), 3).count).toBe((2 ** n - 2) / 6);
    expect(tryEverything(cycle(4), 2).count).toBe(1);
  });

  it('visits each vertex once, in any order it chooses', () => {
    expect([...searchOrder(GOLOMB)].sort((a, b) => a - b)).toEqual(Array.from({ length: 10 }, (_, i) => i));
  });

  it('says when a search was cut short', () => {
    const cut = tryEverything(GOLOMB, 5, { maxSteps: 20 });
    expect(cut.finished).toBe(false);
    expect(traceSearch(namedGraph('J'), 3, [], 10).finished).toBe(false);
  });
});

describe('the small graphs of the story', () => {
  it('need four colors', () => {
    expect(chromaticNumber(SPINDLE)).toBe(4);
    expect(chromaticNumber(GOLOMB)).toBe(4);
    expect(solveColoring({ ...SPINDLE, k: 3 }).status).toBe('impossible');
    expect(solveColoring({ ...GOLOMB, k: 3 }).status).toBe('impossible');
    expect(chromaticNumber(unitDistanceGraph(pointsH()))).toBe(3);
  });

  it('lose that as soon as any vertex of the spindle is removed', () => {
    for (let v = 0; v < 7; v++) expect(tryEverything({ n: 7, edges: SPINDLE.edges.filter(([a, b]) => a !== v && b !== v) }, 3, { stopAtFirst: true }).first).not.toBeNull();
  });

  it('allow at most two (spindle) and four (Golomb) vertices of one color', () => {
    expect(independenceNumber(SPINDLE)).toBe(2);
    expect(independenceNumber(GOLOMB)).toBe(4);
  });

  it('colors a hexagon and its center in exactly four ways, up to turning, flipping and renaming', () => {
    const classes = new Set<string>();
    tryEverything(namedGraph('H'), 4, {
      onColoring: ([, ...ring]) => {
        const forms: string[] = [];
        for (let r = 0; r < 6; r++)
          for (const flip of [1, -1]) {
            const names = new Map<number, number>();
            forms.push(Array.from({ length: 6 }, (_, i) => {
              const c = ring[(((r + flip * i) % 6) + 6) % 6];
              if (!names.has(c)) names.set(c, names.size);
              return names.get(c);
            }).join(''));
          }
        classes.add(forms.sort()[0]);
      },
    });
    expect(classes.size).toBe(4);
  });
});

describe('de Grey’s two steps, really run', () => {
  it('L cannot be four-colored without a triple', () => {
    expect(hexagonsOf('J')).toHaveLength(13);
    expect(hexagonsOf('L')).toHaveLength(52);
    expect(new ColoringSolver(noTripleProblem('L')).run().status).toBe('impossible');
    // The two smaller pieces are not enough.
    expect(new ColoringSolver(noTripleProblem('J')).run().status).toBe('colorable');
    expect(new ColoringSolver(noTripleProblem('K')).run().status).toBe('colorable');
  });

  it('M cannot be four-colored around a hexagon with a triple', () => {
    for (const { colors } of TRIPLE_COLORINGS) expect(new ColoringSolver(middleProblem(colors)).run().status).toBe('impossible');
  });

  it('M can be four-colored around the two hexagons without one', () => {
    for (const colors of [[0, 1, 2, 3, 1, 2, 3], [0, 1, 2, 1, 3, 2, 3]]) {
      const r = new ColoringSolver(middleProblem(colors), { maxConflicts: 20_000 }).run();
      expect(r.status).toBe('colorable');
      expect(isProper(namedGraph('M'), r.colors!, 4)).toBe(true);
    }
  });
});

describe('giving up', () => {
  it('is neither an answer nor an error', () => {
    const r = new ColoringSolver(noTripleProblem('L'), { maxConflicts: 50 }).run();
    expect(r.status).toBe('gave-up');
    expect(r.colors).toBeNull();
  });

  it('can be run in slices with the same result', () => {
    const s = new ColoringSolver(noTripleProblem('L'));
    let r = s.run(100);
    let slices = 1;
    while (r.status === 'running') {
      r = s.run(100);
      slices++;
    }
    expect(r.status).toBe('impossible');
    expect(slices).toBeGreaterThan(5);
  });
});

describe('certificates', () => {
  const proofOf = (p: ColoringProblem) => {
    const s = new ColoringSolver(p, { logProof: true });
    expect(s.run().status).toBe('impossible');
    return { clauses: clausesOf(p), lines: s.proof };
  };

  it.each([
    ['spindle', SPINDLE],
    ['Golomb', GOLOMB],
  ])('check out for the %s graph', (_, g) => {
    const p = { ...g, k: 3 };
    const plain = proofOf(p);
    expect(checkCertificate(plain.clauses, plain.lines)).toEqual({ ok: true, checked: plain.lines.length });
    const broken = proofOf({ ...p, fixed: symmetryBreak(p) });
    expect(checkCertificate(broken.clauses, broken.lines).ok).toBe(true);
    expect(broken.lines.length).toBeLessThan(plain.lines.length);
  });

  it('fail when a line says too much or the ending is missing', () => {
    const { clauses, lines } = proofOf({ ...SPINDLE, k: 3 });
    expect(checkCertificate(clauses, lines.slice(0, -1))).toMatchObject({ ok: false, reason: 'no-ending' });
    // "Vertex 0 has color 1" does not follow: the colors can be renamed.
    expect(checkCertificate(clauses, [[0], ...lines])).toMatchObject({ ok: false, line: 0 });
    expect(checkCertificate(clauses, [[]])).toMatchObject({ ok: false, line: 0 });
  });

  it('cannot be made for a graph that has a coloring', () => {
    const p = { n: 3, edges: [[0, 1], [1, 2]] as [number, number][], k: 2 };
    expect(checkCertificate(clausesOf(p), [[]]).ok).toBe(false);
    expect(follows(clausesOf(p), [0, 1])).toBe(true);
  });
});

it('J has a three-coloring, so gluing hexagons on a lattice cannot be enough', () => {
  const g = unitDistanceGraph(pointsJ());
  const r = solveColoring({ ...g, k: 3 });
  expect(isProper(g, r.colors!, 3)).toBe(true);
  expect(solveColoring({ ...unitDistanceGraph(pointsK()), k: 4 }).status).toBe('colorable');
});
