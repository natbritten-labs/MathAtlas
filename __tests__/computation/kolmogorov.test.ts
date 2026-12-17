import { describe, expect, it } from 'vitest';
import { binaryCounting, decode, descriptionSize, encode, gamma, gammaLength, programSize, randomBits, runProgram, shortestDescription, showProgram, thueMorse, type Program } from '@/lib/computation/describe';
import { OmegaSearch, binaryDigits, countTerms, decodeDb, encodeDb, judge, showDb, stepDb, unrank } from '@/lib/computation/blc';
import { lzBits, lzCompress, lzDecompress } from '@/lib/computation/lz77';

/** Every program whose code has at most `maxBits` bits, by brute force over the grammar. */
function allPrograms(maxBits: number): Program[] {
  const bySize: Program[][] = Array.from({ length: maxBits + 1 }, () => []);
  for (let size = 1; size <= maxBits; size++) {
    for (let L = 1; 2 + gammaLength(L) + L <= size; L++)
      if (2 + gammaLength(L) + L === size) for (let v = 0; v < 2 ** L; v++) bySize[size].push({ k: 'lit', bits: v.toString(2).padStart(L, '0') });
    for (let a = 1; a < size - 2; a++) for (const pa of bySize[a]) for (const pb of bySize[size - 2 - a]) bySize[size].push({ k: 'cat', a: pa, b: pb });
    for (let k = 2; 1 + gammaLength(k - 1) < size; k++) for (const body of bySize[size - 1 - gammaLength(k - 1)] ?? []) bySize[size].push({ k: 'rep', times: k, body });
  }
  return bySize.flat();
}

describe('the toy description language', () => {
  it('codes are prefix-free and decode back, and sizes match', () => {
    expect(gamma(1)).toBe('1');
    expect(gamma(5)).toBe('00101');
    const progs = allPrograms(15);
    const codes = progs.map(encode);
    for (const [i, p] of progs.entries()) {
      expect(codes[i].length).toBe(programSize(p));
      expect(decode(codes[i])?.end).toBe(codes[i].length);
      expect(runProgram(decode(codes[i])!.program)).toBe(runProgram(p));
    }
    const set = new Set(codes);
    for (const c of codes) for (let k = 1; k < c.length; k++) expect(set.has(c.slice(0, k))).toBe(false);
  });

  it('the dynamic programme finds the true shortest description (checked by brute force)', () => {
    const best = new Map<string, number>();
    for (const p of allPrograms(17)) {
      const out = runProgram(p);
      if (out.length > 8) continue;
      best.set(out, Math.min(best.get(out) ?? Infinity, programSize(p)));
    }
    for (let n = 1; n <= 6; n++)
      for (let v = 0; v < 2 ** n; v++) {
        const s = v.toString(2).padStart(n, '0');
        const d = shortestDescription(s);
        expect(runProgram(d)).toBe(s);
        expect(programSize(d)).toBe(descriptionSize(s));
        if (best.has(s)) expect(programSize(d), s).toBe(best.get(s));
        else expect(programSize(d)).toBeGreaterThan(17);
      }
  });

  it('structured strings have short descriptions; random ones do not', () => {
    expect(showProgram(shortestDescription('01'.repeat(32)))).toBe('32×“01”');
    expect(descriptionSize('0'.repeat(256))).toBeLessThan(25);
    expect(descriptionSize(randomBits(128, 3))).toBeGreaterThan(128);
    expect(thueMorse(8)).toBe('01101001');
    expect(binaryCounting(10)).toBe('1101110010');
    expect(() => shortestDescription('')).toThrow();
    expect(() => shortestDescription('012')).toThrow();
    expect(() => shortestDescription('0'.repeat(300))).toThrow();
  });

  it('counting: fewer than 2^(n−c) strings of length n have descriptions shorter than n − c bits', () => {
    const n = 10;
    const sizes: number[] = [];
    for (let v = 0; v < 2 ** n; v++) sizes.push(descriptionSize(v.toString(2).padStart(n, '0')));
    for (let c = 0; c <= n; c++) {
      const short = sizes.filter((k) => k < n - c).length;
      expect(short).toBeLessThan(2 ** (n - c));
    }
    // Most strings cost more than writing them out.
    expect(sizes.filter((k) => k >= n).length / sizes.length).toBeGreaterThan(0.9);
  });

  it('LZ77 bounds random strings poorly and repetitive ones well', () => {
    const rep = '0110'.repeat(64);
    const rnd = randomBits(256, 9);
    const bits = (s: string) => lzBits(lzCompress(s), { literalBits: 1, window: 255, maxMatch: 255 });
    expect(bits(rep)).toBeLessThan(80);
    expect(bits(rnd)).toBeGreaterThan(256);
    expect(lzDecompress(lzCompress(rnd))).toBe(rnd);
  });
});

describe('binary lambda calculus and Ω', () => {
  it('countTerms agrees with decoding every bit string', () => {
    for (let n = 1; n <= 18; n++) {
      let closed = 0;
      for (let v = 0; v < 2 ** n; v++) if (decodeDb(v.toString(2).padStart(n, '0'))) closed++;
      expect(Number(countTerms(n)), `n = ${n}`).toBe(closed);
    }
  });

  it('unrank lists each term of a length once, round-tripping through the code', () => {
    for (let n = 4; n <= 16; n++) {
      const seen = new Set<string>();
      for (let k = BigInt(0); k < countTerms(n); k += BigInt(1)) {
        const code = encodeDb(unrank(n, 0, k));
        expect(code.length).toBe(n);
        expect(decodeDb(code)).not.toBeNull();
        seen.add(code);
      }
      expect(seen.size).toBe(Number(countTerms(n)));
    }
  });

  it('reduces in normal order, spotting exact loops', () => {
    const id = decodeDb('0010')!;
    expect(showDb(id)).toBe('λ1');
    const omega = decodeDb('01' + '00011010' + '00011010')!;
    expect(judge(omega).verdict).toBe('loops');
    // K I Ω reduces to I in normal order, though Ω loops.
    const K = '0000110';
    const kio = decodeDb('01' + '01' + K + '0010' + '01' + '00011010' + '00011010')!;
    expect(judge(kio)).toEqual({ verdict: 'halts', steps: 2 });
    expect(stepDb(id)).toBeNull();
    // (λλ2) applied to a free-variable-free argument under a binder: substitution shifts correctly.
    const t = decodeDb('00' + '01' + '0000110' + '10')!; // λ(K 1)
    expect(showDb(stepDb(t)!)).toBe('λλ2');
  });

  it('the lower bound on Ω climbs and stays below 1', () => {
    const s = new OmegaSearch(20, 200);
    let p = s.advance(10);
    expect(p.done).toBe(false);
    while (!p.done) p = s.advance(5000);
    expect(p.terms).toBe([...Array(21).keys()].reduce((a, n) => a + Number(countTerms(n)), 0));
    expect(p.halting + p.looping + p.undecided).toBe(p.terms);
    expect(p.lower).toBeGreaterThan(0.1);
    expect(p.lower + p.loopMass + p.undecidedMass).toBeLessThan(1);
    expect(binaryDigits(0.625, 4)).toBe('1010');
  });
});
