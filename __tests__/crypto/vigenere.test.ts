import { describe, expect, it, vi } from 'vitest';
import { caesar } from '@/lib/crypto/classical';
import { ENGLISH_FREQUENCIES, SAMPLE_TEXTS, indexOfCoincidence, lettersOnly } from '@/lib/crypto/english';
import { seededRng } from '@/lib/crypto/random';
import {
  ENGLISH_IOC,
  RANDOM_IOC,
  averageIoCByLength,
  chooseLength,
  columnChiSquared,
  crackVigenere,
  crackWithLength,
  factorise,
  friedmanEstimate,
  kasiskiLengths,
  keyShifts,
  primitiveKey,
  randomKeyword,
  repeatedFragments,
  shiftedCounts,
  solveColumn,
  splitColumns,
  vigenere,
  vigenereTrial,
} from '@/lib/crypto/vigenere';

vi.setConfig({ testTimeout: 30_000 });

const ALL = SAMPLE_TEXTS.map((s) => s.text);

describe('the cipher', () => {
  it('matches the textbook example', () => {
    // The standard example (Wikipedia, "Vigenère cipher"): ATTACKATDAWN under LEMON.
    expect(vigenere('ATTACKATDAWN', 'LEMON')).toBe('LXFOPVEFRNHR');
    expect(vigenere('LXFOPVEFRNHR', 'LEMON', true)).toBe('ATTACKATDAWN');
  });

  it('keeps case and non-letters, and only letters advance the key', () => {
    expect(vigenere('Attack at dawn!', 'lemon')).toBe('Lxfopv ef rnhr!');
    expect(vigenere('Café 42 🙂 ab', 'B')).toBe('Dbgé 42 🙂 bc');
    expect(vigenere('', 'KEY')).toBe('');
    expect(vigenere('hello', '')).toBe('hello');
    expect(vigenere('hello', '123 !')).toBe('hello');
    expect(vigenere('hello', 'AAAA')).toBe('hello');
    expect(keyShifts('Lé-mon')).toEqual([11, 4, 12, 14, 13]);
  });

  it('round-trips for random keys', () => {
    const rng = seededRng(1);
    for (const text of ALL) {
      for (let len = 1; len <= 30; len += 3) {
        const key = randomKeyword(rng, len);
        expect(vigenere(vigenere(text, key), key, true)).toBe(text);
      }
    }
  });

  it('a key of one letter is a Caesar shift', () => {
    for (let k = 0; k < 26; k++) expect(vigenere(ALL[0], String.fromCharCode(65 + k))).toBe(caesar(ALL[0], k));
  });

  it('primitiveKey finds the shortest repeating unit', () => {
    expect(primitiveKey('ABAB')).toBe('AB');
    expect(primitiveKey('AAA')).toBe('A');
    expect(primitiveKey('LEMON')).toBe('LEMON');
    expect(primitiveKey('')).toBe('');
    expect(vigenere(ALL[2], 'XYZXYZ')).toBe(vigenere(ALL[2], 'XYZ'));
  });

  it('splitColumns deals letters round-robin', () => {
    expect(splitColumns('ABCDEFG', 3)).toEqual(['ADG', 'BE', 'CF']);
    expect(splitColumns('', 2)).toEqual(['', '']);
    expect(splitColumns('AB', 0)).toEqual(['AB']);
  });
});

describe('the index of coincidence', () => {
  it('English and random constants', () => {
    expect(ENGLISH_IOC).toBeCloseTo(0.0655, 3);
    expect(RANDOM_IOC).toBeCloseTo(0.03846, 4);
  });

  it('a single key letter leaves the IoC unchanged; longer keys lower it', () => {
    const text = ALL[1];
    const plain = indexOfCoincidence(text)!;
    expect(indexOfCoincidence(vigenere(text, 'Q'))).toBeCloseTo(plain, 12);
    const long = indexOfCoincidence(vigenere(text, randomKeyword(seededRng(3), 40)))!;
    expect(long).toBeLessThan(plain - 0.015);
    expect(long).toBeGreaterThan(RANDOM_IOC - 0.006);
  });

  it('the average column IoC peaks at the true length or a multiple', () => {
    for (let seed = 0; seed < 6; seed++) {
      const rng = seededRng(100 + seed);
      for (let len = 3; len <= 10; len++) {
        const cipher = vigenere(ALL[(seed + len) % ALL.length], randomKeyword(rng, len));
        const rows = averageIoCByLength(cipher, 20);
        const best = rows.reduce((a, b) => ((b.average ?? 0) > (a.average ?? 0) ? b : a));
        expect(best.length % len === 0 || len % best.length === 0).toBe(true);
        expect(rows[len - 1].average!).toBeGreaterThan(0.055);
      }
    }
  });

  it('degenerate inputs give nulls, never NaN', () => {
    expect(averageIoCByLength('', 3).every((r) => r.average === null)).toBe(true);
    expect(averageIoCByLength('AB', 3)[0].average).toBe(0);
    expect(averageIoCByLength('AB', 3)[1].average).toBeNull();
    expect(averageIoCByLength('ABC', 0)).toHaveLength(1);
  });
});

describe('Kasiski', () => {
  it('finds maximal repeats with their distances', () => {
    const f = repeatedFragments('XABCDYYABCDZZZABCQ');
    expect(f[0]).toEqual({ text: 'ABCD', positions: [1, 7], distances: [6] });
    expect(f.find((x) => x.text === 'ABC')?.positions).toEqual([1, 7, 14]);
    // ABC inside ABCD is still listed because its third occurrence does not extend to D.
    expect(f.find((x) => x.text === 'BCD')).toBeUndefined();
    expect(repeatedFragments('')).toEqual([]);
    expect(repeatedFragments('AAAA', 3)).toEqual([{ text: 'AAA', positions: [0, 1], distances: [1] }]);
  });

  it('the true length is among the top candidates on long samples', () => {
    let first = 0;
    let trials = 0;
    for (let seed = 0; seed < 5; seed++) {
      const rng = seededRng(200 + seed);
      for (let len = 3; len <= 8; len++) {
        const cipher = vigenere(ALL[(seed * 3 + len) % ALL.length], randomKeyword(rng, len));
        const ranked = kasiskiLengths(repeatedFragments(cipher), 20);
        const top = ranked.slice(0, 3).map((c) => c.length);
        expect(top).toContain(len);
        trials++;
        if (ranked[0].length === len) first++;
      }
    }
    expect(first / trials).toBeGreaterThan(0.8);
  });

  it('kasiskiLengths of nothing is empty; factorise', () => {
    expect(kasiskiLengths([])).toEqual([]);
    expect(factorise(84)).toEqual([
      [2, 2],
      [3, 1],
      [7, 1],
    ]);
    expect(factorise(97)).toEqual([[97, 1]]);
    expect(factorise(1)).toEqual([]);
    expect(factorise(Number.NaN)).toEqual([]);
  });
});

describe('Friedman', () => {
  it('is right on average and usually within a factor of two on long samples', () => {
    // A single estimate can be off by 3× or more (see the comment on friedmanEstimate), so test the spread.
    const rng = seededRng(300);
    for (let len = 1; len <= 8; len++) {
      const ratios: number[] = [];
      for (let t = 0; t < 60; t++) {
        const est = friedmanEstimate(vigenere(ALL[t % ALL.length], randomKeyword(rng, len)));
        ratios.push(est === null ? Infinity : est / len);
      }
      ratios.sort((x, y) => x - y);
      const median = ratios[30];
      expect(median).toBeGreaterThan(0.8);
      expect(median).toBeLessThan(1.25);
      expect(ratios.filter((r) => r > 0.5 && r < 2).length).toBeGreaterThanOrEqual(48);
    }
  });

  it('is 1 for English itself and never below 1', () => {
    expect(friedmanEstimate(ALL[0])).toBe(1);
    expect(friedmanEstimate('ZZZZZZZZZZ')).toBe(1);
  });

  it('is null for too little or too flat text', () => {
    expect(friedmanEstimate('')).toBeNull();
    expect(friedmanEstimate('A')).toBeNull();
    expect(friedmanEstimate('ABCDEFGHIJKLMNOPQRSTUVWXYZ')).toBeNull();
  });
});

describe('cracking', () => {
  it('solveColumn finds a Caesar shift by chi-squared', () => {
    const column = lettersOnly(caesar(ALL[4], 7));
    const s = solveColumn(column);
    expect(s.shift).toBe(7);
    expect(s.chi).toHaveLength(26);
    expect(solveColumn('').shift).toBeNull();
    expect(shiftedCounts('BBC', 1)[0]).toBe(2);
  });

  it('crackVigenere recovers the key exactly on 400+ letters for keys up to 8', () => {
    for (let seed = 0; seed < 5; seed++) {
      const rng = seededRng(400 + seed);
      for (let len = 1; len <= 8; len++) {
        const plain = ALL[(seed + len) % ALL.length];
        const key = randomKeyword(rng, len);
        for (const n of [400, Infinity]) {
          const text = Number.isFinite(n) ? lettersOnly(plain).slice(0, n) : plain;
          const crack = crackVigenere(vigenere(text, key));
          expect(crack).not.toBeNull();
          expect(primitiveKey(crack!.key)).toBe(primitiveKey(key));
          expect(crack!.plaintext).toBe(text);
        }
      }
    }
  });

  it('columnChiSquared pools the rare letters', () => {
    const english = ENGLISH_FREQUENCIES.map((f) => f * 1000);
    expect(columnChiSquared(english)).toBeCloseTo(0, 4);
    expect(columnChiSquared(new Array(26).fill(0))).toBe(0);
    // One z or one q in an otherwise English-shaped column costs the same: they share a bin.
    const z = [...english];
    z[25] += 10;
    const q = [...english];
    q[16] += 10;
    expect(columnChiSquared(z)).toBeCloseTo(columnChiSquared(q), 9);
  });

  it('chooseLength is not fooled by a key with a repeated letter', () => {
    // Key XQXB: with 2 columns, the first column is a single alphabet (X, X) and looks English.
    for (const text of ALL) {
      const crack = crackVigenere(vigenere(text, 'XQXB'))!;
      expect(crack.key).toBe('XQXB');
      expect(crack.choice.shortlist).toContain(4);
    }
  });

  it('crackWithLength with a multiple of the length still decrypts', () => {
    const key = 'CRYPT';
    const crack = crackWithLength(vigenere(ALL[6], key), 10)!;
    expect(crack.key).toBe('CRYPTCRYPT');
    expect(crack.plaintext).toBe(ALL[6]);
  });

  it('degenerate inputs give null', () => {
    expect(crackVigenere('')).toBeNull();
    expect(crackVigenere('ABCDE')).toBeNull();
    expect(crackWithLength('', 3)).toBeNull();
    expect(crackWithLength('ABC', 0)).toBeNull();
    expect(chooseLength('!!!', 5)).toBeNull();
    expect(crackVigenere('ABCDEF', 0)?.length).toBe(1);
  });

  it('trials succeed on long text and mostly fail on very short text', () => {
    const rng = seededRng(500);
    let long = 0;
    let short = 0;
    for (let t = 0; t < 30; t++) {
      if (vigenereTrial(ALL[t % ALL.length], 600, 5, rng).success) long++;
      if (vigenereTrial(ALL[t % ALL.length], 40, 8, rng).success) short++;
    }
    expect(long).toBeGreaterThanOrEqual(29);
    expect(short).toBeLessThan(5);
    const r = vigenereTrial('', 100, 3, rng);
    expect(r.success).toBe(false);
    expect(r.foundKey).toBeNull();
  });
});
