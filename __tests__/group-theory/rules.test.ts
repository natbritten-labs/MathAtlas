import { describe as suite, expect, it } from 'vitest';
import { alternating, symmetric } from '@/lib/group-theory/catalogue';
import { dehn, shorten } from '@/lib/group-theory/dehn';
import { PRESETS, enumerate, invertWord, parseRule, parseWord, reduceWord, wordText } from '@/lib/group-theory/enumerate';
import { INFINITE, SURFACE_RULE, ball, discApply, surfaceMotions, discCompose, discTurn, triangleGroup } from '@/lib/group-theory/growing';
import { seeded } from '@/lib/group-theory/perm';

const rulesOf = (gens: string, rules: readonly string[]) => rules.map((r) => {
  const p = parseRule(r, gens);
  if ('error' in p) throw new Error(p.error);
  return p.word;
});

suite('words', () => {
  it('are read with powers, brackets and inverses', () => {
    expect(parseWord('(ab)^2A', 'ab')).toEqual({ word: [0, 2, 0, 2, 1] });
    expect(parseWord('a^-2 b⁻¹', 'ab')).toEqual({ word: [1, 1, 3] });
    expect(parseRule('aba^-1 = b^2', 'ab')).toEqual({ word: [0, 2, 1, 3, 3] });
    expect(wordText([0, 0, 3, 1], 'ab')).toBe('a^{2}b^{−1}a^{−1}');
    for (const bad of ['(ab', 'ab)', 'x', 'a^', 'a^x', 'a^999']) expect(parseWord(bad, 'ab'), bad).toHaveProperty('error');
    expect(parseRule('a=b=a', 'ab')).toHaveProperty('error');
  });
});

suite('coset enumeration', () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))('%s has the order it should', (_n, p) => {
    const r = enumerate(p.gens.length, rulesOf(p.gens, p.rules), { cap: 600 });
    expect(r.complete).toBe(p.order !== null);
    if (p.order) expect(r.size).toBe(p.order);
  });
  it('handles larger groups and cosets of subgroups', () => {
    const order = (gens: string, rules: string[], cap = 20000) => {
      const r = enumerate(gens.length, rulesOf(gens, rules), { cap, record: false });
      return r.complete ? r.size : null;
    };
    expect(order('ab', ['a^7', 'b^2', '(ab)^3', '(aba^-1b)^4'])).toBe(168);
    expect(order('abcd', ['a^2', 'b^2', 'c^2', 'd^2', '(ab)^3', '(bc)^3', '(cd)^3', '(ac)^2', '(ad)^2', '(bd)^2'])).toBe(symmetric(5).n);
    expect(order('ab', ['a^5', 'b^3', '(ab)^2'])).toBe(alternating(5).n);
    // Dicyclic and Fibonacci: F(2, 5) is cyclic of order 11.
    expect(order('abcde', ['ab=c', 'bc=d', 'cd=e', 'de=a', 'ea=b'])).toBe(11);
    // The turns of a cube, eight cosets of the turns about a corner.
    const r = enumerate(2, rulesOf('ab', ['a^4', 'b^2', '(ab)^3']), { sub: rulesOf('ab', ['ab']) });
    expect([r.complete, r.size]).toEqual([true, 8]);
  });
  it('replays to the final table from its steps', () => {
    const r = enumerate(2, rulesOf('ab', ['aba^-1=b^2', 'bab^-1=a^2']), { cap: 600 });
    const alive = new Set([0]);
    for (const s of r.steps) {
      if (s.kind === 'define') alive.add(s.to);
      if (s.kind === 'merge') {
        expect(alive.has(s.kept) && alive.delete(s.gone)).toBe(true);
      }
    }
    expect([...alive]).toEqual(r.names);
    expect(r.peak).toBeGreaterThan(1);
  });
  it('never claims to have finished an infinite group, whatever the cap', () => {
    for (const cap of [5, 17, 60, 200]) {
      expect(enumerate(2, rulesOf('ab', ['ab=ba']), { cap }).complete).toBe(false);
      expect(enumerate(2, rulesOf('ab', ['a^2', 'b^3', '(ab)^7']), { cap }).complete).toBe(false);
    }
  });
});

suite('growing groups', () => {
  const spheres = (id: string, r: number, cap = 20000) => {
    const b = ball(INFINITE.find((g) => g.id === id)!, r, cap);
    expect(b.full).toBe(true);
    return b.spheres;
  };
  it('has the known sphere sizes', () => {
    expect(spheres('free', 7)).toEqual([1, 4, 12, 36, 108, 324, 972, 2916]);
    expect(spheres('grid', 8)).toEqual([1, 4, 8, 12, 16, 20, 24, 28, 32]);
    // https://oeis.org/A063810
    expect(spheres('heisenberg', 6)).toEqual([1, 4, 12, 36, 82, 164, 294]);
    expect(spheres('modular', 8)).toEqual([1, 3, 4, 6, 8, 12, 16, 24, 32]);
  });
  it('counts the surface group exactly (Cannon’s formula)', () => {
    // (1 + 2x + 2x² + 2x³ + x⁴)/(1 − 6x − 6x² − 6x³ + x⁴)
    const num = [1, 2, 2, 2, 1];
    const s: number[] = [];
    for (let n = 0; n <= 4; n++) s.push((num[n] ?? 0) + 6 * (s[n - 1] ?? 0) + 6 * (s[n - 2] ?? 0) + 6 * (s[n - 3] ?? 0) - (s[n - 4] ?? 0));
    expect(s.slice(0, 4)).toEqual([1, 8, 56, 392]);
    expect(spheres('surface', 4)).toEqual(s);
  });
  it('agrees with coset enumeration’s relations in the hyperbolic groups', () => {
    const g = triangleGroup(7, 3);
    const run = (w: number[]) => g.key(w.reduce((e, s) => g.step(e, s), g.identity));
    const home = g.key(g.identity);
    expect(run(Array(7).fill(0))).toBe(home);
    expect(run([2, 2])).toBe(home);
    expect(run([0, 2, 0, 2, 0, 2])).toBe(home);
    expect(run([0, 2, 0, 2])).not.toBe(home);
    const s = INFINITE.find((x) => x.id === 'surface')!;
    expect(s.key(SURFACE_RULE.reduce((e: unknown, x) => s.step(e, x), s.identity))).toBe(s.key(s.identity));
  });
  it('climbs by the area in the Heisenberg group', () => {
    const h = INFINITE.find((g) => g.id === 'heisenberg')!;
    const walk = [0, 0, 0, 2, 2, 1, 1, 1, 3, 3].reduce((e: unknown, s) => h.step(e, s), h.identity);
    expect(h.key(walk)).toBe('0,0,6');
  });
  it('shifts and halves, and says so truly', () => {
    const g = INFINITE.find((x) => x.id === 'halving')!;
    const run = (w: number[]) => g.key(w.reduce((e: unknown, s) => g.step(e, s), g.identity));
    // b a b⁻¹ = a²
    expect(run([2, 0, 3])).toBe(run([0, 0]));
    expect(run([3, 0, 0, 2])).toBe(run([0]));
    expect(run([3, 0, 2])).not.toBe(run([0]));
    // The same words carried out on numbers from left to right, as the text describes them.
    const act = [(x: number) => x + 1, (x: number) => x - 1, (x: number) => x / 2, (x: number) => x * 2];
    const on = (w: number[], x: number) => w.reduce((v, s) => act[s](v), x);
    for (const x of [0, 1, 5]) {
      expect(on([2, 0, 3], x)).toBe(x + 2);
      expect(on([3, 0, 2], x)).toBe(x + 0.5);
    }
    for (const u of [[2, 0, 3], [0, 0], [3, 3, 0, 2, 2], [2, 2, 1, 3, 0], [0, 3, 0, 2]]) for (const v of [[0, 0], [2, 0, 3], [0, 2], [1, 3, 0]]) {
      expect(run(u) === run(v)).toBe([0, 1, 5].every((x) => on(u, x) === on(v, x)));
    }
  });
  it('says when the cap cuts the search short', () => expect(ball(INFINITE[0], 9, 500).full).toBe(false));
});

suite('Dehn’s algorithm', () => {
  const act = (w: readonly number[]) => {
    const m = w.reduce((e, x) => discCompose(e, surfaceMotions[x]), discTurn(0));
    return Math.hypot(...discApply(m, [0, 0])) < 1e-6;
  };
  it('agrees with walking in the hyperbolic plane, on words that are the identity and on words that are not', () => {
    const random = seeded(12);
    const any = (n: number) => reduceWord(Array.from({ length: n }, () => Math.floor(random() * 8)));
    let yes = 0;
    for (let k = 0; k < 300; k++) {
      const g = any(2);
      const h = any(1); // longer detours leave too few digits to land on the starting point
      const w = k % 3 === 0 ? any(9) : k % 3 === 1 ? [...g, ...SURFACE_RULE, ...invertWord(g)] : [...g, ...SURFACE_RULE, ...h, ...invertWord(SURFACE_RULE), ...invertWord(h), ...invertWord(g)];
      const r = dehn(w);
      expect(r.trivial).toBe(act(w));
      if (r.trivial) yes++;
      for (const s of r.swaps) expect(s.by.length).toBeLessThan(s.found.length);
    }
    expect(yes).toBeGreaterThan(150);
    expect(shorten([0, 2, 1, 3])).toBeNull();
  });
});
