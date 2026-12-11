import { describe, expect, it } from 'vitest';
import { analyseLetters, canonicalForm, graphOf, homeomorphismClasses, homotopyClasses, letterDrawings, smooth } from '@/lib/topology/letters';

const sorted = (classes: string[][]) => classes.map((c) => c.join('')).sort();

describe('letters up to homeomorphism', () => {
  it('draws all 26 capitals as connected graphs', () => {
    const letters = analyseLetters();
    expect(letters.map((l) => l.letter).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  });

  it('sorts the alphabet into the eight classes of the stated sans-serif style', () => {
    expect(sorted(homeomorphismClasses())).toEqual(['AR', 'B', 'CGIJLMNSUVWZ', 'DO', 'EFTY', 'H', 'KX', 'PQ'].sort());
  });

  it('separates Q from P when its tail crosses the ring', () => {
    expect(sorted(homeomorphismClasses('crossing'))).toEqual(['AR', 'B', 'CGIJLMNSUVWZ', 'DO', 'EFTY', 'H', 'KX', 'P', 'Q'].sort());
  });

  it('sorts by holes up to homotopy: none, one, two', () => {
    expect(sorted(homotopyClasses())).toEqual(['ADOPQR', 'B', 'CEFGHIJKLMNSTUVWXYZ'].sort());
  });

  it('reduces skeletons to the expected shapes', () => {
    const by = Object.fromEntries(analyseLetters().map((a) => [a.letter, a]));
    expect(by.O.skeleton.vertices.length).toBe(1);
    expect(by.O.skeleton.edges).toEqual([[0, 0]]);
    expect(by.X.skeleton.degrees.slice().sort()).toEqual([1, 1, 1, 1, 4]);
    expect(by.H.skeleton.degrees.slice().sort()).toEqual([1, 1, 1, 1, 3, 3]);
    expect(by.B.loops).toBe(2);
    expect(by.I.ends).toBe(2);
  });

  it('canonical forms do not depend on how the strokes are listed', () => {
    const t = letterDrawings().find((d) => d.letter === 'T')!;
    const reversed = { letter: 'T', strokes: t.strokes.map((s) => s.slice().reverse()).reverse() };
    expect(canonicalForm(smooth(graphOf(reversed)))).toBe(canonicalForm(smooth(graphOf(t))));
  });
});
