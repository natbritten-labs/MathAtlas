import { describe, expect, it } from 'vitest';
import { read, show, freeVars, same, type Formula } from '@/lib/logic/formula';
import { checkProofCode, decideByCounting, decode, diagonal, encode, encodeProof, primeCode, primeDecode, probablyPrime, proveSum, Q, race, selfReference, strict, strokes, PRIME_SIGNS } from '@/lib/logic/godel';
import { choose, compare, cut, headSpots, heads, HYDRAS, nodes, ordinal, type Hydra } from '@/lib/logic/hydra';
import { audit, isTrue, printMore, SELF, SENTENCES } from '@/lib/logic/printer';
import { oddLoop, settle, sortings, type Saying } from '@/lib/logic/liar';
import { accepts, decide, machineFor, witness } from '@/lib/logic/presburger';
import { mulberry32 } from '@/lib/logic/random';

describe('codes', () => {
  it('go there and back', () => {
    for (const s of ['Even(x)', '∀x∃y x < y + 1', '¬Prov(D(x))', '(x = y ∨ y = z) → ¬(x < y ↔ Prime(z))', 'S(0) + S(0) = S(S(0))', '∃y x = y + y']) {
      const f = read(s);
      const d = decode(encode(f));
      expect(d.ok && same(d.formula, f), s).toBe(true);
      expect(d.ok && d.text).toBe(strict(f));
    }
    for (const n of ['1', '123', '1010', '9810', '3737']) expect(decode(n).ok, n).toBe(false);
  });
  it('factor back into signs', () => {
    const signs = ['∀', 'x', '¬', 'S', 'x', '=', '0'];
    const n = primeCode(signs);
    expect(primeDecode(n)).toMatchObject({ signs, left: BigInt(1) });
    expect(primeDecode(BigInt(127)).left).toBe(BigInt(127));
    expect(primeDecode(BigInt(0)).left).toBe(BigInt(0));
    expect(primeCode(['0', '=', '0'])).toBe(BigInt(2) * BigInt(3) ** BigInt(5) * BigInt(5));
    expect(PRIME_SIGNS.length).toBe(12);
  });
});

describe('sentences about themselves', () => {
  it('work for any property the reader writes', () => {
    for (const s of ['Even(x)', '¬Prov(x)', 'Prime(x)', 'x < 1000', '∃y x = y + y', 'Long(x) ∧ ¬Even(x)', '∀x Even(x) → Prov(x)', '0 = 0', 'x = x · x', '∃x (Even(x) ∧ x = 0) ∨ Even(x)']) {
      const r = selfReference(read(s));
      expect(r.value, s).toBe(r.code);
      expect(freeVars(r.sentence).size).toBe(0);
      expect(encode(r.half)).toBe(r.m);
    }
    const g = selfReference(read('Even(x)'));
    // Its code ends with the code of “)”, which is 33.
    expect(g.code % BigInt(100)).toBe(BigInt(33));
    expect(decideByCounting(g.sentence)).toBe(false);
    expect(decideByCounting(selfReference(read('Long(x)')).sentence)).toBe(g.code >= BigInt(10) ** BigInt(100));
    expect(decideByCounting(selfReference(read('¬Prov(x)')).sentence)).toBeNull();
    expect(diagonal(encode(read('Even(2)')))).toBe(encode(read('Even(2)')));
    expect(diagonal(BigInt(12))).toBeNull();
    expect(diagonal(BigInt(98))).toBeNull();
  });
  it('tests primes', () => {
    const small = [...Array(500).keys()].filter((n) => n > 1 && [...Array(n).keys()].slice(2).every((d) => n % d));
    for (let n = 0; n < 500; n++) expect(probablyPrime(BigInt(n))).toBe(small.includes(n));
    expect(probablyPrime(BigInt(2) ** BigInt(127) - BigInt(1))).toBe(true);
    expect(probablyPrime(BigInt(561) * BigInt(1105))).toBe(false);
  });
});

describe('proofs as numbers', () => {
  it('prove sums and nothing false', () => {
    for (let a = 0; a <= 4; a++)
      for (let b = 0; b <= 4; b++) {
        const lines = proveSum(a, b);
        const r = checkProofCode(encodeProof(lines));
        expect(r.ok, `${a}+${b}: ${r.lines.find((l) => !l.ok)?.text}`).toBe(true);
        expect(same(r.proves!, { k: 'atom', p: '=', args: [{ t: 'fn', name: '+', args: [strokes(a), strokes(b)] }, strokes(a + b)] })).toBe(true);
      }
    for (const q of Q) expect(checkProofCode(encodeProof([q.f])).ok).toBe(true);
    expect(checkProofCode(encodeProof([read('S(0) = 0')])).ok).toBe(false);
    expect(checkProofCode(encodeProof([read('∀x x = 0 → S(0) = 0')])).ok).toBe(true);
    expect(checkProofCode(encodeProof([read('∀x x + x = 0 → S(0) + 0 = 0')])).ok).toBe(false);
  });
  it('notice a changed digit almost always, and never then prove a false equation', () => {
    const code = String(encodeProof(proveSum(1, 1)));
    const rand = mulberry32(3);
    let still = 0;
    for (let i = 0; i < 300; i++) {
      const at = Math.floor(rand() * code.length);
      const d = String(Math.floor(rand() * 10));
      if (d === code[at]) continue;
      const r = checkProofCode(code.slice(0, at) + d + code.slice(at + 1));
      if (r.ok) {
        still++;
        expect(decideByCounting(r.proves!) === false).toBe(false);
      }
    }
    expect(still).toBeLessThan(20);
  });
  it('need consistency for one half and more than that for the other, until Rosser', () => {
    for (const p of [null, 3, 7]) for (const q of [null, 5]) {
      const g = race('godel', { proof: p, refutation: q });
      const r = race('rosser', { proof: p, refutation: q });
      expect(g.inconsistent).toBe(p !== null);
      expect(g.omegaInconsistent).toBe(p === null && q !== null);
      expect(r.inconsistent).toBe(p !== null || q !== null);
      expect(r.omegaInconsistent).toBe(false);
      expect(g.sentenceTrue).toBe(p === null);
    }
  });
});

describe('the hydra', () => {
  it('always loses, and its ordinal falls with every cut', () => {
    for (const { hydra } of [HYDRAS.young]) for (const strategy of ['nearest', 'furthest', 'greedy'] as const) {
      let h: Hydra = hydra;
      let n = 0;
      while (h.length && n < 3000) {
        const s = choose(h, strategy, 2)!;
        const next = cut(h, s, 2);
        expect(compare(next, h)).toBe(-1);
        h = next;
        n++;
      }
      expect(h.length, strategy).toBe(0);
    }
  });
  it('falls for any cut and any number of copies', () => {
    for (const { hydra } of Object.values(HYDRAS))
      for (const s of headSpots(hydra)) for (const c of [0, 1, 5]) {
        expect(compare(cut(hydra, s, c), hydra)).toBe(-1);
      }
    expect(headSpots(HYDRAS.old.hydra).length).toBe(heads(HYDRAS.old.hydra));
    expect(nodes([[], [[]]])).toBe(4);
    expect(ordinal([[], [], [[]]])).toEqual([{ power: [{ power: null, times: 1 }], times: 1 }, { power: null, times: 2 }]);
  });
});

describe('the printing machine', () => {
  it('can never be honest and complete', () => {
    expect(SENTENCES.length).toBe(4 * 84);
    expect(SENTENCES).toContain(SELF);
    const rand = mulberry32(5);
    for (let i = 0; i < 50; i++) {
      const printed = new Set(SENTENCES.filter(() => rand() < 0.3));
      const a = audit(printed);
      expect(a.lies.length + a.missed.length).toBeGreaterThan(0);
      expect(isTrue(SELF, printed)).toBe(!printed.has(SELF));
    }
    const best = printMore(new Set());
    expect(audit(best).lies).toEqual([]);
    expect(audit(best).missed).toContain(SELF);
    expect(best.size).toBeGreaterThan(100);
  });
});

describe('sentences about each other', () => {
  const says = (...about: [number, boolean][]): Saying => ({ kind: 'says', about: about.map(([who, t]) => ({ who, true: t })) });
  it('sort in no way, one way or two', () => {
    expect(sortings([says([0, false])])).toEqual([]);
    expect(sortings([says([0, true])])).toEqual([0, 1]);
    expect(sortings([says([1, true]), says([0, false])])).toEqual([]);
    expect(sortings([says([1, false]), says([0, false])])).toEqual([1, 2]);
    expect(oddLoop([says([1, true]), says([0, false])])).toHaveLength(2);
    expect(oddLoop([says([1, false]), says([0, false])])).toBeNull();
    // The first two make an odd loop but are settled, so only the third is to blame.
    expect(oddLoop([says([0, false]), says([1, false])], (i) => i === 1)).toEqual([1]);
  });
  it('settle only what every sorting agrees on', () => {
    const rand = mulberry32(8);
    for (let i = 0; i < 300; i++) {
      const n = 1 + Math.floor(rand() * 5);
      const s: Saying[] = Array.from({ length: n }, () => (rand() < 0.3 ? { kind: 'fact', value: rand() < 0.5, about: [] } : says(...Array.from({ length: 1 + Math.floor(rand() * 2) }, (): [number, boolean] => [Math.floor(rand() * n), rand() < 0.5]))));
      const all = sortings(s);
      const last = settle(s).at(-1)!;
      last.forEach((x, j) => x !== null && all.forEach((m) => expect(((m >> j) & 1) === 1).toBe(x)));
      if (!oddLoop(s)) expect(all.length).toBeGreaterThan(0);
    }
  });
});

describe('deciding sums', () => {
  const brute = (f: Formula, env: Record<string, number>, N: number): boolean => {
    const t = (x: import('@/lib/logic/formula').Term): number => (x.t === 'var' ? env[x.name] : x.name === '+' ? t(x.args[0]) + t(x.args[1]) : x.name === '·' ? t(x.args[0]) * t(x.args[1]) : Number(x.name));
    if (f.k === 'atom') return f.p === '=' ? t(f.args[0]) === t(f.args[1]) : f.p === '<' ? t(f.args[0]) < t(f.args[1]) : t(f.args[0]) <= t(f.args[1]);
    if (f.k === 'not') return !brute(f.a, env, N);
    if (f.k === 'ex' || f.k === 'all') return Array.from({ length: N }, (_, i) => i)[f.k === 'ex' ? 'some' : 'every']((i) => brute(f.a, { ...env, [f.v]: i }, N));
    if (f.k === 'and') return brute(f.a, env, N) && brute(f.b, env, N);
    if (f.k === 'or') return brute(f.a, env, N) || brute(f.b, env, N);
    if (f.k === 'imp') return !brute(f.a, env, N) || brute(f.b, env, N);
    if (f.k === 'iff') return brute(f.a, env, N) === brute(f.b, env, N);
    throw new Error();
  };
  it('knows true from false', () => {
    const yes = ['∀x∃y (x = y + y ∨ x = y + y + 1)', '∀x∀y x + y = y + x', '∃x∀y x ≤ y', '∀x (7 < x → ∃y∃z x = 3·y + 5·z)', '¬∃y∃z 7 = 3·y + 5·z', '∀x∃y x < y', '∀x (∃y x = 6·y ↔ (∃y x = 2·y ∧ ∃z x = 3·z))'];
    const no = ['∃x∀y y ≤ x', '∀x∃y x = y + y', '∀x (6 < x → ∃y∃z x = 3·y + 5·z)', '∃x x + 1 = 0', '∀x∀y (x < y ∨ y < x)'];
    for (const s of yes) expect(decide(read(s)), s).toBe(true);
    for (const s of no) expect(decide(read(s)), s).toBe(false);
  });
  it('agrees with trying every pair', () => {
    for (const s of ['x + y = 10', '2·x + 3 < 5·y', '∃z x + 3·z = y', '∃z (x + z = 2·y ∧ z ≤ 5)', '¬(x ≤ y) ∨ ∃z y = 4·z', '∃z (x = 3·z ∨ y = 5·z + 1) ∧ x ≤ 2·y']) {
      const f = read(s);
      const m = machineFor(f).machine;
      for (let x = 0; x < 24; x++) for (let y = 0; y < 24; y++) expect(accepts(m, { x, y }), `${s} ${x} ${y}`).toBe(brute(f, { x, y }, 60));
      const w = witness(m);
      if (w) expect(brute(f, w, 60), show(f)).toBe(true);
    }
    expect(witness(machineFor(read('x + 1 = 0')).machine)).toBeNull();
  });
  it('refuses products of unknowns', () => {
    expect(() => machineFor(read('∃x x · x = 2'))).toThrow(/multiplied/);
    expect(() => machineFor(read('P(x)'))).toThrow();
  });
});
