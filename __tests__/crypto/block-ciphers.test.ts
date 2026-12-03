import { describe, expect, it, vi } from 'vitest';
import { createCipheriv } from 'node:crypto';
import { encryptBlockTrace, expandKey, mixColumns, SBOX } from '@/lib/crypto/aes';
import { fromHex, hammingDistance, toHex } from '@/lib/crypto/bytes';
import { randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import {
  AFFINE_SBOX,
  aesTrace,
  avalanche,
  avalancheByRounds,
  binomialHalf,
  constantBitPositions,
  counterBlock,
  counterOutputs,
  differentialUniformity,
  exhaustiveSearchSeconds,
  finalDifferences,
  formatDuration,
  groupDigits,
  keyScheduleWords,
  mean,
  mixColumnProducts,
  nonlinearity,
  onesFraction,
  reducedRoundAes,
  sboxProperties,
  scientific,
  SECONDS_PER_YEAR,
  TOY_SBOX,
  toyKeySchedule,
  toyKeySearch,
  toyPermute,
  toySpnEncrypt,
  xorAll,
} from '@/lib/crypto/block-ciphers';

vi.setConfig({ testTimeout: 30_000 });

// FIPS 197, Appendix B.
const KEY = fromHex('2b7e151628aed2a6abf7158809cf4f3c')!;
const PLAIN = fromHex('3243f6a8885a308d313198a2e0370734')!;
const CIPHER = '3925841d02dc09fbdc118597196a0b32';

function differingBytes(a: Uint8Array, b: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
}

describe('aesTrace and reduced rounds', () => {
  it('with 10 rounds is real AES-128 (FIPS 197 Appendix B) and matches the library trace', () => {
    const t = aesTrace(PLAIN, KEY)!;
    expect(toHex(t[t.length - 1].state)).toBe(CIPHER);
    const ref = encryptBlockTrace(PLAIN, KEY);
    expect(t.map((e) => [e.round, e.step, toHex(e.state)])).toEqual(ref.map((e) => [e.round, e.step, toHex(e.state)]));
  });

  it('agrees with Node for random blocks and keys', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 20; i++) {
      const block = randomBytes(rng, 16);
      const key = randomBytes(rng, 16);
      const c = createCipheriv('aes-128-ecb', key, null).setAutoPadding(false).update(block);
      expect(toHex(reducedRoundAes(block, key, 10)!)).toBe(c.toString('hex'));
    }
  });

  it('reduced rounds: the last round has no MixColumns, and bad input gives null', () => {
    const t1 = aesTrace(PLAIN, KEY, { rounds: 1 })!;
    expect(t1.map((e) => e.step)).toEqual(['input', 'AddRoundKey', 'SubBytes', 'ShiftRows', 'AddRoundKey']);
    expect(aesTrace(PLAIN, KEY, { rounds: 3 })!.filter((e) => e.step === 'MixColumns')).toHaveLength(2);
    expect(reducedRoundAes(PLAIN, KEY, 0)).toBeNull();
    expect(reducedRoundAes(PLAIN, KEY, 11)).toBeNull();
    expect(reducedRoundAes(PLAIN, KEY, 2.5)).toBeNull();
    expect(reducedRoundAes(PLAIN.slice(0, 15), KEY, 4)).toBeNull();
    expect(reducedRoundAes(PLAIN, new Uint8Array(24), 4)).toBeNull();
  });
});

describe('avalanche', () => {
  it('one flipped bit: 1 byte after SubBytes and ShiftRows of round 1, one column of 4 after MixColumns', () => {
    for (let bit = 0; bit < 128; bit++) {
      const a = avalanche(PLAIN, KEY, bit)!;
      const at = (round: number, step: string) => {
        const i = a.original.findIndex((e) => e.round === round && e.step === step);
        return [a.original[i].state, a.flipped[i].state] as const;
      };
      expect(a.diffs[0]).toBe(1);
      expect(differingBytes(...at(1, 'SubBytes'))).toBe(1);
      expect(differingBytes(...at(1, 'ShiftRows'))).toBe(1);
      const [x, y] = at(1, 'MixColumns');
      expect(differingBytes(x, y)).toBe(4);
      const cols = new Set<number>();
      for (let i = 0; i < 16; i++) if (x[i] !== y[i]) cols.add(Math.floor(i / 4));
      expect(cols.size).toBe(1);
    }
  });

  it('all 16 bytes differ after round 2’s MixColumns, for every one of the 128 input bits', () => {
    for (let bit = 0; bit < 128; bit++) {
      const a = avalanche(PLAIN, KEY, bit)!;
      const i = a.original.findIndex((e) => e.round === 2 && e.step === 'MixColumns');
      expect(differingBytes(a.original[i].state, a.flipped[i].state)).toBe(16);
    }
  });

  it('after 10 rounds about half the bits differ: mean between 60 and 68 over 300 random flips', () => {
    const rng = seededRng(2024);
    const diffs: number[] = [];
    for (let t = 0; t < 300; t++) {
      const flipKey = t % 2 === 1;
      const a = avalanche(randomBytes(rng, 16), randomBytes(rng, 16), randomInt(rng, 128), { flipKey })!;
      diffs.push(a.perRound[10]);
      expect(a.perRound).toHaveLength(11);
    }
    const m = mean(diffs)!;
    expect(m).toBeGreaterThan(60);
    expect(m).toBeLessThan(68);
  });

  it('without MixColumns a flipped block bit stays in exactly one byte at every step, all the way', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 50; t++) {
      const a = avalanche(randomBytes(rng, 16), randomBytes(rng, 16), randomInt(rng, 128), { skipMixColumns: true })!;
      a.original.forEach((e, i) => expect(differingBytes(e.state, a.flipped[i].state)).toBe(1));
      expect(a.diffs[a.diffs.length - 1]).toBeLessThanOrEqual(8);
    }
  });

  it('binomialHalf: sums to 1, symmetric, peaks at 64 for n = 128, zero outside the range', () => {
    let total = 0;
    for (let k = 0; k <= 128; k++) total += binomialHalf(128, k);
    expect(total).toBeCloseTo(1, 10);
    expect(binomialHalf(128, 60)).toBeCloseTo(binomialHalf(128, 68), 12);
    expect(binomialHalf(128, 64)).toBeCloseTo(0.0702, 3);
    expect(binomialHalf(4, 2)).toBeCloseTo(6 / 16, 12);
    expect(binomialHalf(128, 129)).toBe(0);
    expect(binomialHalf(128, -1)).toBe(0);
  });

  it('finalDifferences agrees with avalanche; degenerate input gives null or empty, not NaN', () => {
    const a = avalanche(PLAIN, KEY, 5)!;
    expect(finalDifferences(PLAIN, KEY, [5])).toEqual([a.diffs[a.diffs.length - 1]]);
    expect(hammingDistance(a.original[a.original.length - 1].state, a.flipped[a.flipped.length - 1].state)).toBe(a.perRound[10]);
    expect(avalanche(PLAIN, KEY, 128)).toBeNull();
    expect(avalanche(PLAIN, KEY, -1)).toBeNull();
    expect(finalDifferences(PLAIN, KEY, [200])).toEqual([]);
    expect(mean([])).toBeNull();
    // An all-zero key and a key equal to the block are just keys.
    expect(avalanche(new Uint8Array(16), new Uint8Array(16), 0)!.perRound[10]).toBeGreaterThan(30);
    expect(avalanche(PLAIN, PLAIN, 0)!.perRound[10]).toBeGreaterThan(30);
  });

  it('avalancheByRounds: under 8 bits after 1 round, about 64 after 10', () => {
    const by = avalancheByRounds(seededRng(3), 200);
    expect(by).toHaveLength(10);
    expect(by[0]).toBeLessThanOrEqual(8);
    expect(by[1]).toBeLessThan(32);
    expect(by[9]).toBeGreaterThan(60);
    expect(by[9]).toBeLessThan(68);
  });
});

describe('counter pictures and the 3-round integral property', () => {
  it('counter blocks are big-endian', () => {
    expect(toHex(counterBlock(0))).toBe('00'.repeat(16));
    expect(toHex(counterBlock(258))).toBe('00'.repeat(14) + '0102');
  });

  it('the XOR of the 256 outputs (last byte running through 0…255) is zero for up to 3 rounds, not for 4', () => {
    const rng = seededRng(99);
    for (let t = 0; t < 5; t++) {
      const key = randomBytes(rng, 16);
      for (let r = 1; r <= 3; r++) expect(toHex(xorAll(counterOutputs(key, r, 256)))).toBe('00'.repeat(16));
      expect(toHex(xorAll(counterOutputs(key, 4, 256)))).not.toBe('00'.repeat(16));
      expect(toHex(xorAll(counterOutputs(key, 10, 256)))).not.toBe('00'.repeat(16));
    }
  });

  it('constant bit positions over 128 counters: at least 120 after 1 round, 96 after 2, none from 3 rounds on', () => {
    const rng = seededRng(42);
    for (let t = 0; t < 5; t++) {
      const key = randomBytes(rng, 16);
      expect(constantBitPositions(counterOutputs(key, 1, 128))).toBeGreaterThanOrEqual(120);
      expect(constantBitPositions(counterOutputs(key, 2, 128))).toBeGreaterThanOrEqual(96);
      for (let r = 3; r <= 10; r++) expect(constantBitPositions(counterOutputs(key, r, 128))).toBe(0);
      const f = onesFraction(counterOutputs(key, 10, 128))!;
      expect(Math.abs(f - 0.5)).toBeLessThan(0.02);
    }
    expect(constantBitPositions([])).toBe(0);
    expect(constantBitPositions([KEY])).toBe(128);
    expect(onesFraction([])).toBeNull();
    expect(onesFraction([Uint8Array.from([0xff, 0x00])])).toBe(0.5);
  });

  it('one round of counters changes only the one byte the counter sits in', () => {
    const outs = counterOutputs(KEY, 1, 128);
    for (const o of outs) expect(differingBytes(o, outs[0])).toBeLessThanOrEqual(1);
    expect(counterOutputs(KEY, 0, 4)).toEqual([]);
    expect(toHex(xorAll([]))).toBe('00'.repeat(16));
  });
});

describe('S-box measures', () => {
  it('AES’s S-box: a permutation with differential uniformity 4 and nonlinearity 112', () => {
    expect(sboxProperties()).toEqual({ bits: 8, isPermutation: true, differentialUniformity: 4, nonlinearity: 112 });
  });

  it('bad S-boxes: the identity and the affine map alone have uniformity 256 and nonlinearity 0', () => {
    const identity = Array.from({ length: 256 }, (_, i) => i);
    expect(differentialUniformity(identity)).toBe(256);
    expect(nonlinearity(identity)).toBe(0);
    expect(sboxProperties(AFFINE_SBOX)).toEqual({ bits: 8, isPermutation: true, differentialUniformity: 256, nonlinearity: 0 });
    // The affine map is exactly AES's S-box without the inversion: they agree at 0 and 1, where x⁻¹ = x.
    expect(AFFINE_SBOX[0]).toBe(SBOX[0]);
    expect(AFFINE_SBOX[1]).toBe(SBOX[1]);
  });

  it('the toy S-box is a 4-bit permutation; malformed S-boxes give null', () => {
    const p = sboxProperties(TOY_SBOX)!;
    expect(p.bits).toBe(4);
    expect(p.isPermutation).toBe(true);
    // Heys’s difference table has a largest entry of 8 (for example Δx = B, Δy = 2).
    expect(p.differentialUniformity).toBe(8);
    expect(sboxProperties([1, 2, 3])).toBeNull();
    expect(nonlinearity([])).toBeNull();
  });
});

describe('the toy SPN', () => {
  it('the permutation matches Heys’s table (1→1, 2→5, 3→9, …) and is its own inverse', () => {
    const table = [1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15, 4, 8, 12, 16];
    table.forEach((to, from) => expect(toyPermute(1 << (16 - (from + 1)))).toBe(1 << (16 - to)));
    for (let x = 0; x < 0x10000; x += 97) expect(toyPermute(toyPermute(x))).toBe(x);
  });

  it('encryption is a permutation of the 65,536 blocks for a fixed key', () => {
    const keys = toyKeySchedule(0xbeef);
    const seen = new Uint8Array(0x10000);
    for (let x = 0; x < 0x10000; x++) seen[toySpnEncrypt(x, keys)] = 1;
    expect(seen.every((v) => v === 1)).toBe(true);
    expect(toyKeySchedule(0x1234)).toHaveLength(5);
  });

  it('exhaustive search recovers a planted key from three known pairs, and the key is among the candidates for two', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 12; t++) {
      const master = randomInt(rng, 0x10000);
      const keys = toyKeySchedule(master);
      const pairs = [0, 1, 2].map(() => {
        const plaintext = randomInt(rng, 0x10000);
        return { plaintext, ciphertext: toySpnEncrypt(plaintext, keys) };
      });
      expect(toyKeySearch(pairs, 0, 0x10000)).toEqual([master]);
      const two = toyKeySearch(pairs.slice(0, 2), 0, 0x10000);
      expect(two).toContain(master);
      expect(two.length).toBeLessThanOrEqual(3);
    }
    expect(toyKeySearch([], 10, 13)).toEqual([10, 11, 12]);
    expect(toyKeySearch([{ plaintext: 0, ciphertext: 0 }], 70000, 80000)).toEqual([]);
  });
});

describe('exhaustive-search arithmetic', () => {
  it('2¹²⁸ keys at 10¹² per second take about 1.1 × 10¹⁹ years', () => {
    const years = exhaustiveSearchSeconds(128, 1e12)! / SECONDS_PER_YEAR;
    expect(years).toBeGreaterThan(1.07e19);
    expect(years).toBeLessThan(1.09e19);
    expect(formatDuration(exhaustiveSearchSeconds(128, 1e12))).toBe('1.1 × 10¹⁹ years');
  });

  it('DES at 10¹² keys per second takes 20 hours; 2¹⁶ keys are instant', () => {
    expect(exhaustiveSearchSeconds(56, 1e12)).toBeCloseTo(72057.594, 2);
    expect(formatDuration(exhaustiveSearchSeconds(56, 1e12))).toBe('20 hours');
    expect(formatDuration(exhaustiveSearchSeconds(16, 1e12))).toBe('under a microsecond');
    expect(formatDuration(exhaustiveSearchSeconds(256, 1e18))).toBe('3.7 × 10⁵¹ years');
  });

  it('formatting edge cases', () => {
    expect(exhaustiveSearchSeconds(10, 0)).toBeNull();
    expect(exhaustiveSearchSeconds(10, -5)).toBeNull();
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(Infinity)).toBe('—');
    expect(formatDuration(1)).toBe('1 second');
    expect(formatDuration(0.25)).toBe('250 milliseconds');
    expect(formatDuration(90)).toBe('1.5 minutes');
    expect(formatDuration(59.99)).toBe('1 minute');
    expect(formatDuration(86399)).toBe('1 day');
    expect(formatDuration(0.0099)).toBe('9.9 milliseconds');
    expect(formatDuration(5 * SECONDS_PER_YEAR)).toBe('5 years');
    expect(formatDuration(1234 * SECONDS_PER_YEAR)).toBe('1,234 years');
    expect(groupDigits(65536)).toBe('65,536');
    expect(groupDigits(NaN)).toBe('—');
    expect(scientific(9.96e5)).toBe('1.0 × 10⁶');
    expect(scientific(0)).toBe('—');
  });
});

describe('step-by-step details', () => {
  it('the key schedule word by word matches expandKey, and FIPS 197’s w[4] = a0fafe17', () => {
    const words = keyScheduleWords(KEY)!;
    const flat = expandKey(KEY).flatMap((k) => [0, 1, 2, 3].map((j) => toHex(k.slice(4 * j, 4 * j + 4))));
    expect(words.map((w) => toHex(Uint8Array.from(w.word)))).toEqual(flat);
    expect(toHex(Uint8Array.from(words[4].word))).toBe('a0fafe17');
    // FIPS 197 Appendix A.1: for i = 4, RotWord gives cf4f3c09 and SubWord 8a84eb01, Rcon 01.
    expect(toHex(Uint8Array.from(words[4].rotated!))).toBe('cf4f3c09');
    expect(toHex(Uint8Array.from(words[4].substituted!))).toBe('8a84eb01');
    expect(words[40].rcon).toBe(0x36);
    expect(keyScheduleWords(new Uint8Array(15))).toBeNull();
  });

  it('mixColumnProducts gives the same bytes as MixColumns, and FIPS 197’s column d4 bf 5d 30 → 04 66 81 e5', () => {
    const r = [0, 1, 2, 3].map((row) => mixColumnProducts([0xd4, 0xbf, 0x5d, 0x30], row)!.result);
    expect(toHex(Uint8Array.from(r))).toBe('046681e5');
    const rng = seededRng(1);
    for (let t = 0; t < 20; t++) {
      const s = randomBytes(rng, 16);
      const m = mixColumns(s);
      for (let c = 0; c < 4; c++)
        for (let row = 0; row < 4; row++) expect(mixColumnProducts(Array.from(s.slice(4 * c, 4 * c + 4)), row)!.result).toBe(m[4 * c + row]);
    }
    expect(mixColumnProducts([1, 2, 3], 0)).toBeNull();
    expect(mixColumnProducts([1, 2, 3, 4], 4)).toBeNull();
  });
});
