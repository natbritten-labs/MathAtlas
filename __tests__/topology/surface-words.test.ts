import { describe, expect, it } from 'vitest';
import { analyse, classify, formatWord, parseFaces, vertexClasses, type Word } from '@/lib/topology/surfaceWords';
import { blocksOf, cutAndGlue, runNormalForm } from '@/lib/topology/normalForm';

const faces = (s: string): Word[] => {
  const r = parseFaces(s);
  if (!r.ok) throw new Error(r.error);
  return r.faces;
};
const info = (s: string) => analyse(faces(s));

describe('parsing polygon words', () => {
  it('accepts the usual ways of writing an inverse', () => {
    for (const s of ['aba⁻¹b⁻¹', 'a b a^-1 b^-1', "aba'b'", 'abAB', 'ab a^{-1} b^-1']) expect(formatWord(faces(s)[0])).toBe('aba⁻¹b⁻¹');
  });
  it('reads subscript digits', () => {
    expect(faces('a₁a₁a₂a₂')[0].map((x) => x.label)).toEqual(['a1', 'a1', 'a2', 'a2']);
  });
  it('splits faces and rejects bad input', () => {
    expect(faces('abc, c⁻¹b⁻¹a⁻¹')).toHaveLength(2);
    expect(parseFaces('aaa').ok).toBe(false);
    expect(parseFaces('ab+').ok).toBe(false);
    expect(parseFaces('').ok).toBe(false);
    expect(parseFaces('a'.repeat(30)).ok).toBe(false);
  });
});

describe('the standard words give the standard surfaces', () => {
  const table: [string, number, boolean, number, string][] = [
    // word, χ, orientable, boundary circles, name
    ['aa⁻¹', 2, true, 0, 'sphere'],
    ['abb⁻¹a⁻¹', 2, true, 0, 'sphere'],
    ['aba⁻¹b⁻¹', 0, true, 0, 'torus'],
    ['aa', 1, false, 0, 'projective plane'],
    ['abab', 1, false, 0, 'projective plane'],
    ['abab⁻¹', 0, false, 0, 'Klein bottle'],
    ['aabb', 0, false, 0, 'Klein bottle'],
    ['aba⁻¹b⁻¹cdc⁻¹d⁻¹', -2, true, 0, 'connected sum of 2 tori (genus 2)'],
    ['aabbcc', -1, false, 0, 'connected sum of 3 projective planes'],
    ['abcb', 0, false, 1, 'Möbius band'],
    ['abcb⁻¹', 0, true, 2, 'annulus (cylinder)'],
    ['ab', 1, true, 1, 'disc'],
    ['abcd', 1, true, 1, 'disc'],
    ['aba⁻¹b⁻¹c', -1, true, 1, 'torus with a hole'],
  ];
  for (const [w, chi, orientable, boundary, name] of table) {
    it(`${w} is a ${name}`, () => {
      const a = info(w);
      expect(a.chi).toBe(chi);
      expect(a.orientable).toBe(orientable);
      expect(a.boundary).toBe(boundary);
      expect(a.name).toBe(name);
    });
  }

  it('counts the vertex classes of the square words', () => {
    expect(new Set(vertexClasses(faces('aba⁻¹b⁻¹'))[0]).size).toBe(1);
    expect(new Set(vertexClasses(faces('abab'))[0]).size).toBe(2);
    expect(new Set(vertexClasses(faces('abab⁻¹'))[0]).size).toBe(1);
    expect(new Set(vertexClasses(faces('aa⁻¹'))[0]).size).toBe(2);
  });

  it('handles several faces: the tetrahedron and two squares making a torus', () => {
    // Boundary of a tetrahedron: four triangles.
    const tet = info('abc, aed⁻¹, bfe⁻¹, c⁻¹fd⁻¹');
    expect([tet.V, tet.E, tet.F, tet.chi, tet.orientable, tet.name]).toEqual([4, 6, 4, 2, true, 'sphere']);
    const torus = info('abcd, c⁻¹b⁻¹a⁻¹d⁻¹');
    expect(torus.F).toBe(2);
    expect(torus.pieces).toBe(1);
    expect(info('ab, cd').pieces).toBe(2);
  });

  it('finds a twisted letter in a non-orientable word', () => {
    expect(info('abab⁻¹').twistedLetter).toBe('a');
    expect(info('aba⁻¹b⁻¹').twistedLetter).toBeNull();
  });

  it('names genus correctly from χ', () => {
    expect(classify(-4, true, 0).genus).toBe(3);
    expect(classify(-4, false, 0).genus).toBe(6);
    expect(classify(-1, true, 3).name).toBe('pair of pants (sphere with 3 holes)');
  });
});

describe('cut and paste keeps the surface', () => {
  it('cutting a square along its diagonal and gluing back along b gives the Klein bottle as aabb', () => {
    // abab⁻¹: cut from corner 1 to corner 3, glue along a.
    const w = faces('abab⁻¹')[0];
    const r = cutAndGlue(w, 1, 3, 'c', 'a');
    const a = analyse([r]);
    expect(a.name).toBe('Klein bottle');
    expect(r).toHaveLength(4);
  });
});

/** All words of length 2n made of n letters, each used twice, up to n = 3. */
function allWords(n: number): Word[] {
  const labels = 'abcdef'.slice(0, n).split('');
  const out: Word[] = [];
  const slots = 2 * n;
  const rec = (w: Word, used: Map<string, number>) => {
    if (w.length === slots) {
      out.push(w.slice());
      return;
    }
    // Canonical: introduce letters in order to avoid relabelled copies.
    const next = labels.find((l) => !used.has(l));
    for (const l of labels) {
      const u = used.get(l) ?? 0;
      if (u >= 2) continue;
      if (!used.has(l) && l !== next) continue;
      for (const e of [1, -1] as const) {
        if (u === 0 && e === -1) continue;
        used.set(l, u + 1);
        w.push({ label: l, e });
        rec(w, used);
        w.pop();
        if (u === 0) used.delete(l);
        else used.set(l, u);
      }
    }
  };
  rec([], new Map());
  return out;
}

describe('the normal form', () => {
  const expectNormal = (w: Word[]) => {
    const before = analyse(w);
    const run = runNormalForm(w);
    expect(run.error).toBeNull();
    for (const s of run.steps) {
      if (s.kind === 'join') continue;
      const a = analyse([s.after]);
      expect(a.chi, `${formatWord(s.before)} → ${formatWord(s.after)}`).toBe(before.chi);
      expect(a.orientable).toBe(before.orientable);
    }
    const r = analyse([run.result]);
    expect(r.chi).toBe(before.chi);
    expect(r.orientable).toBe(before.orientable);
    if (before.orientable) {
      expect(run.crosscaps).toBe(0);
      expect(run.handles).toBe((2 - before.chi) / 2);
    } else {
      expect(run.handles).toBe(0);
      expect(run.crosscaps).toBe(2 - before.chi);
    }
    if (run.handles + run.crosscaps > 0) expect(blocksOf(run.result)).not.toBeNull();
    return run;
  };

  it('reduces the standard words', () => {
    expect(formatWord(expectNormal(faces('aba⁻¹b⁻¹')).result)).toBe('a₁b₁a₁⁻¹b₁⁻¹');
    expect(formatWord(expectNormal(faces('abab⁻¹')).result)).toBe('a₁a₁a₂a₂');
    expect(formatWord(expectNormal(faces('abab')).result)).toBe('a₁a₁');
    expect(formatWord(expectNormal(faces('abb⁻¹a⁻¹')).result)).toBe('aa⁻¹');
    expect(expectNormal(faces('aabcb⁻¹c⁻¹')).crosscaps).toBe(3);
  });

  it('reduces every closed word with up to four letters', () => {
    let count = 0;
    for (let n = 1; n <= 4; n++) {
      for (const w of allWords(n)) {
        expectNormal([w]);
        count++;
      }
    }
    // 1 + 6 + 60 + 840 words, counting each relabelling once.
    expect(count).toBeGreaterThan(800);
  });

  it('joins several faces first', () => {
    const run = expectNormal(faces('abc, aed⁻¹, bfe⁻¹, c⁻¹fd⁻¹'));
    expect(run.steps[0].kind).toBe('join');
    expect(formatWord(run.result)).toBe('aa⁻¹');
  });

  it('refuses words with boundary', () => {
    expect(runNormalForm(faces('abcb')).error).toMatch(/boundary/);
  });

  it('stays fast on long words', () => {
    const t = performance.now();
    expectNormal(faces('abcdefghijkl a⁻¹ c b⁻¹ e d⁻¹ g f⁻¹ i h⁻¹ k j⁻¹ l'.replace(/ /g, '')));
    expectNormal(faces('abcdefabcdef'));
    expectNormal(faces('abcdefghijklfedcbalkjihg'));
    expect(performance.now() - t).toBeLessThan(500);
  });
});
