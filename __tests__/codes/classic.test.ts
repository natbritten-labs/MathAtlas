import { describe, expect, it } from 'vitest';
import { SCHEMES, inputProblem, rateWeights, repairCheck, schemeOf, trySlips } from '@/lib/codes/check-digits';
import { addressOf, checksFor, encodeByPosition, secDedDecode, secDedEncode } from '@/lib/codes/hamming';
import { cosetLeaders, dualRows, macWilliams, minWeight, popcount, rank, span, syndromeOf, undetectedChance, weightCounts } from '@/lib/codes/linear';
import { ballSize, greedyCode, hammingBound, largestCode, perfectKind, smallestDistance } from '@/lib/codes/distance';
import { CRC_POLYNOMIALS, burstMissRate, crc32, divide, forgeSuffix, internetChecksum, remainderOf, withCrc } from '@/lib/codes/crc';
import { golayGenerators } from '@/lib/sphere-packing/golay';
import { makeRng, randomBits } from '@/lib/codes/random';

const bytes = (s: string) => Array.from(new TextEncoder().encode(s));

describe('check digits', () => {
  it('accepts every sample and computes its check digit', () => {
    for (const s of SCHEMES) {
      expect(inputProblem(s, s.sample), s.id).toBeNull();
      expect(s.valid(s.sample), s.id).toBe(true);
      expect(repairCheck(s, s.sample), s.id).toBe(s.sample);
    }
  });

  it('catches every single-digit slip in every scheme', () => {
    for (const s of SCHEMES) if (s.id !== 'iban') expect(trySlips(s, s.sample).missedChangeCount, s.id).toBe(0);
  });

  it('misses only the swaps theory says it must', () => {
    const rng = makeRng(3);
    for (const s of SCHEMES) for (let t = 0; t < 60; t++) {
      const n = s.sample.length;
      const raw = s.id === 'iban' ? s.sample.slice(0, 8) + Array.from({ length: n - 8 }, () => Math.floor(rng() * 10)).join('') : Array.from({ length: n }, () => Math.floor(rng() * 10)).join('');
      const number = repairCheck(s, raw)!;
      expect(s.valid(number)).toBe(true);
      trySlips(s, number).swaps.forEach((v, i) => {
        const [a, b] = [Number(number[i]), Number(number[i + 1])];
        if (v !== 'missed') return;
        if (s.id === 'isbn13') expect(Math.abs(a - b)).toBe(5);
        else if (s.id === 'luhn') expect([a, b].sort()).toEqual([0, 9]);
        else throw new Error(`${s.id} missed a swap in ${number}`);
      });
    }
  });

  it('shows that weights mod 10 cannot catch all slips and all swaps, and mod 11 can', () => {
    // Catching every digit change needs weights prime to 10; their differences are then even.
    const units = [1, 3, 7, 9];
    for (const a of units) for (const b of units) expect(rateWeights([a, b], 10).swaps).toBeLessThan(1);
    expect(rateWeights([10, 9, 8, 7, 6, 5, 4, 3, 2, 1], 11)).toMatchObject({ changes: 1, swaps: 1, badPlaces: [], badPairs: [] });
    expect(rateWeights([0, 2, 5], 10).badPlaces).toEqual([0, 1, 2]);
  });

  it('explains bad input', () => {
    expect(inputProblem(schemeOf('isbn10'), '03064061X2')).toContain('X');
    expect(inputProblem(schemeOf('isbn13'), '')).toContain('13');
  });
});

describe('Hamming codes', () => {
  it('finds a single flip anywhere, for every size', () => {
    const rng = makeRng(1);
    for (let k = 1; k <= 60; k++) {
      const w = encodeByPosition(randomBits(k, rng));
      expect(w).toHaveLength(k + checksFor(k));
      expect(addressOf(w)).toBe(0);
      w.forEach((_, i) => expect(addressOf(w.map((b, j) => (i === j ? b ^ 1 : b)))).toBe(i + 1));
    }
  });

  it('protects 64 bits with 8, repairing every single flip and reporting every double', () => {
    const w = secDedEncode(randomBits(64, makeRng(2)));
    expect(w).toHaveLength(72);
    for (let i = 0; i < 72; i++) {
      const one = w.map((b, k) => (k === i ? b ^ 1 : b));
      expect(secDedDecode(one)).toMatchObject({ verdict: 'repaired', flipped: i, word: w });
      for (let j = 0; j < i; j++) expect(secDedDecode(one.map((b, k) => (k === j ? b ^ 1 : b))).verdict).toBe('two errors: do not trust');
    }
  });
});

describe('linear codes', () => {
  const hamming = [0b0001011, 0b0010110, 0b0101100, 0b1011000];
  it('counts weights, and MacWilliams agrees with listing the dual', () => {
    const golay = golayGenerators();
    for (const [rows, n] of [[hamming, 7], [[0b0111, 0b1110], 4], [[0b111111], 6], [golay, 24]] as const) {
      const counts = weightCounts(span(rows), n);
      const dual = dualRows(rows, n);
      expect(dual).toHaveLength(n - rank(rows));
      for (const d of dual) for (const r of rows) expect(popcount(d & r) % 2).toBe(0);
      expect(macWilliams(counts)).toEqual(weightCounts(span(dual), n));
    }
    expect(minWeight(span(golay))).toBe(8);
    expect(minWeight(span(hamming))).toBe(3);
  });

  it('builds a complete table of lightest patterns', () => {
    const checks = dualRows([0b011001, 0b101010, 0b110100], 6);
    const leaders = cosetLeaders(checks, 6);
    leaders.forEach((e, s) => expect(syndromeOf(checks, e)).toBe(s));
    expect(leaders.map(popcount).sort()).toEqual([0, 1, 1, 1, 1, 1, 1, 2]);
  });

  it('gives the chance of an unnoticed change', () => {
    const counts = weightCounts(span(hamming), 7);
    // At p = 1/2 every word is equally likely: 15 wrong codewords in 128.
    expect(undetectedChance(counts, 0.5)).toBeCloseTo(15 / 128, 12);
    expect(undetectedChance(counts, 0)).toBe(0);
  });
});

describe('distance', () => {
  it('greedy packing never beats the published maximum, and finds Hamming’s code', () => {
    for (let n = 4; n <= 8; n++) for (let d = 2; d <= 4; d++) {
      const g = greedyCode(n, d);
      expect(g.length).toBeLessThanOrEqual(largestCode(n, d));
      if (g.length > 1) expect(smallestDistance(g)).toBeGreaterThanOrEqual(d);
      if (d === 3) expect(largestCode(n, d)).toBeLessThanOrEqual(hammingBound(n, 1));
    }
    expect(greedyCode(7, 3)).toHaveLength(16);
  });

  it('finds the perfect parameters and the one false alarm', () => {
    const odd: string[] = [];
    for (let t = 1; t <= 8; t++) for (let n = t + 1; n <= 100; n++) {
      const k = perfectKind(n, t);
      if (k === 'Golay' || k === 'numbers only') odd.push(`${n},${t}:${k}`);
    }
    expect(odd).toEqual(['90,2:numbers only', '23,3:Golay']);
    expect(ballSize(90, 2)).toBe(BigInt(4096));
    expect(ballSize(23, 3)).toBe(BigInt(2048));
  });
});

describe('checksums', () => {
  it('computes the standard CRC-32 check value', () => {
    expect(crc32(bytes('123456789'))).toBe(0xcbf43926);
    expect(internetChecksum([0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf7])).toBe(0x220d);
  });

  it('divides: message with checks always leaves nothing', () => {
    const rng = makeRng(4);
    for (const { bits } of CRC_POLYNOMIALS) for (let t = 0; t < 50; t++) {
      const g = Array.from(bits, Number);
      const m = randomBits(1 + Math.floor(rng() * 24), rng);
      expect(remainderOf(withCrc(m, g), g).every((b) => b === 0)).toBe(true);
      const { steps, remainder } = divide(m, g);
      if (steps.length) expect(steps[steps.length - 1].row.slice(m.length)).toEqual(remainder);
    }
  });

  it('misses no burst up to its degree, and the predicted share of longer ones', () => {
    const g = Array.from(CRC_POLYNOMIALS[1].bits, Number);
    for (let L = 1; L <= 12; L++) {
      const inside = Math.max(0, L - 2);
      let missed = 0;
      for (let v = 0; v < 1 << inside; v++) {
        const burst = L === 1 ? [1] : [1, ...Array.from({ length: inside }, (_, i) => (v >> i) & 1), 1];
        if (remainderOf([...burst, 0, 0, 0, 0, 0], g).every((b) => b === 0)) missed++;
      }
      if (L <= 5) expect(missed).toBe(0);
      else expect(missed / (1 << inside)).toBeCloseTo(burstMissRate(L, 5), 12);
    }
  });

  it('forges any CRC-32 with four bytes', () => {
    for (const [text, target] of [['PAY 10', 0], ['', 0xffffffff], ['PAY 9000', crc32(bytes('PAY 10'))]] as const) {
      const b = bytes(text);
      expect(crc32([...b, ...forgeSuffix(b, target)])).toBe(target >>> 0);
    }
  });
});
