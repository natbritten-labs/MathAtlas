import { describe, expect, it, vi } from 'vitest';
import {
  ALPHABET,
  ENGLISH_BY_FREQUENCY,
  ENGLISH_FREQUENCIES,
  SAMPLE_TEXTS,
  TRAINING_CORPUS,
  chiSquaredEnglish,
  commonBigrams,
  commonWords,
  corpusFrequencies,
  englishQuadgramAverage,
  indexOfCoincidence,
  letterCounts,
  letterIndices,
  lettersOnly,
  quadgramScore,
  quadgramScorePerQuadgram,
  quadgramScoreIndices,
  quadgramTable,
} from '@/lib/crypto/english';
import { randomInt, seededRng, shuffle } from '@/lib/crypto/random';

vi.setConfig({ testTimeout: 30_000 });

const randomLetters = (seed: number, n: number) => {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => ALPHABET[randomInt(rng, 26)]).join('');
};

describe('letters and counts', () => {
  it('keeps only A–Z in upper case, dropping accents', () => {
    expect(lettersOnly('Café, déjà vu! 42 ×')).toBe('CAFEDEJAVU');
    expect(lettersOnly('')).toBe('');
    expect(lettersOnly('🙂 ✓ 中文')).toBe('');
    expect(Array.from(letterIndices('abZ'))).toEqual([0, 1, 25]);
  });

  it('counts letters ignoring case', () => {
    const counts = letterCounts('Aa b, Z!');
    expect(counts[0]).toBe(2);
    expect(counts[1]).toBe(1);
    expect(counts[25]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(4);
  });
});

describe('English letter frequencies', () => {
  it('sum to 1 and start ETAOIN', () => {
    expect(ENGLISH_FREQUENCIES).toHaveLength(26);
    const sum = ENGLISH_FREQUENCIES.reduce((a, b) => a + b, 0);
    expect(Math.abs(sum - 1)).toBeLessThan(0.01);
    expect(ENGLISH_BY_FREQUENCY).toBe('ETAOINSHRDLCUMWFGYPBVKJXQZ');
  });

  it('agree roughly with the training corpus', () => {
    const measured = corpusFrequencies();
    expect(Math.abs(measured.reduce((a, b) => a + b, 0) - 1)).toBeLessThan(1e-9);
    const top = ALPHABET.split('')
      .map((c, i) => ({ c, f: measured[i] }))
      .sort((a, b) => b.f - a.f)
      .map((x) => x.c);
    expect(top[0]).toBe('E');
    for (const c of ['T', 'A']) expect(top.slice(0, 4)).toContain(c);
    for (const c of ['J', 'Q', 'X', 'Z']) expect(top.slice(20)).toContain(c);
    // Every letter within 1.5 percentage points of the published table.
    for (let i = 0; i < 26; i++) expect(Math.abs(measured[i] - ENGLISH_FREQUENCIES[i])).toBeLessThan(0.015);
  });

  it('the training corpus is large enough', () => {
    expect(lettersOnly(TRAINING_CORPUS).length).toBeGreaterThan(15000);
  });
});

describe('sample texts', () => {
  it('have unique ids, titles and 400–1200 letters each', () => {
    expect(SAMPLE_TEXTS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(SAMPLE_TEXTS.map((s) => s.id)).size).toBe(SAMPLE_TEXTS.length);
    for (const s of SAMPLE_TEXTS) {
      expect(s.title.length).toBeGreaterThan(0);
      const n = lettersOnly(s.text).length;
      expect(n).toBeGreaterThanOrEqual(400);
      expect(n).toBeLessThanOrEqual(1200);
      // Plain ASCII apart from typographic apostrophes, so every letter is one the ciphers change.
      expect(/^[\x20-\x7e’]*$/.test(s.text)).toBe(true);
    }
  });
});

describe('chi-squared', () => {
  it('is small for English and large for shifted English', () => {
    const counts = letterCounts(SAMPLE_TEXTS[0].text);
    const shifted = counts.map((_, i) => counts[(i + 3) % 26]);
    const english = chiSquaredEnglish(counts);
    expect(english).toBeLessThan(80);
    expect(chiSquaredEnglish(shifted)).toBeGreaterThan(10 * english);
  });

  it('is zero for no letters and exact for a hand case', () => {
    expect(chiSquaredEnglish(new Array(26).fill(0))).toBe(0);
    // One E: expected E = 0.12702, every other letter its frequency.
    const one = new Array(26).fill(0);
    one[4] = 1;
    const expected = (1 - 0.12702) ** 2 / 0.12702 + ENGLISH_FREQUENCIES.reduce((s, f, i) => (i === 4 ? s : s + f), 0);
    expect(chiSquaredEnglish(one)).toBeCloseTo(expected, 9);
  });
});

describe('index of coincidence', () => {
  it('is about 0.066 for English samples', () => {
    for (const s of SAMPLE_TEXTS) {
      const ic = indexOfCoincidence(s.text)!;
      expect(ic).toBeGreaterThanOrEqual(0.06);
      expect(ic).toBeLessThanOrEqual(0.075);
    }
  });

  it('is about 1/26 for uniformly random letters', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const ic = indexOfCoincidence(randomLetters(seed, 5000))!;
      expect(ic).toBeGreaterThanOrEqual(0.035);
      expect(ic).toBeLessThanOrEqual(0.042);
    }
  });

  it('is null below two letters and exact for small cases', () => {
    expect(indexOfCoincidence('')).toBeNull();
    expect(indexOfCoincidence('a!')).toBeNull();
    expect(indexOfCoincidence('AA')).toBe(1);
    expect(indexOfCoincidence('AB')).toBe(0);
    expect(indexOfCoincidence('AAB')).toBeCloseTo(1 / 3, 12);
  });
});

describe('quadgram model', () => {
  it('is a finite table of log-probabilities summing to about 1', () => {
    const table = quadgramTable();
    expect(table.length).toBe(26 ** 4);
    let total = 0;
    for (let q = 0; q < table.length; q++) {
      expect(Number.isFinite(table[q])).toBe(true);
      total += 10 ** table[q];
    }
    expect(total).toBeGreaterThan(0.9);
    expect(total).toBeLessThan(1.1);
    // TION is common, QXZJ is nonsense.
    const q = (s: string) => quadgramScoreIndices(letterIndices(s));
    expect(q('TION')).toBeGreaterThan(q('QXZJ') + 4);
  });

  it('scores English far above shuffled and random letters', () => {
    for (const [k, s] of SAMPLE_TEXTS.entries()) {
      const english = quadgramScorePerQuadgram(s.text)!;
      const shuffled = quadgramScorePerQuadgram(shuffle(seededRng(k + 1), lettersOnly(s.text).split('')).join(''))!;
      const random = quadgramScorePerQuadgram(randomLetters(k + 100, 800))!;
      expect(english).toBeGreaterThan(shuffled + 1);
      expect(shuffled).toBeGreaterThan(random);
    }
    const avg = englishQuadgramAverage();
    expect(avg).toBeGreaterThan(-4.5);
    expect(avg).toBeLessThan(-3);
  });

  it('scores English it was not trained on well above shuffled letters', () => {
    // Written for this test; not in the training corpus.
    const unseen =
      'It was a bright cold morning in spring, and the old ferry pulled away from the quay while passengers crowded the rail to watch the harbour shrink behind them. A boy pointed at a seal lying on a buoy, and his sister refused to believe it was real until it lifted its head and yawned.';
    const shuffled = shuffle(seededRng(9), lettersOnly(unseen).split('')).join('');
    expect(quadgramScorePerQuadgram(unseen)!).toBeGreaterThan(quadgramScorePerQuadgram(shuffled)! + 0.8);
  });

  it('handles texts too short to score', () => {
    expect(quadgramScore('')).toBe(0);
    expect(quadgramScore('abc')).toBe(0);
    expect(quadgramScorePerQuadgram('ab c')).toBeNull();
    expect(quadgramScorePerQuadgram('then')).toBeCloseTo(quadgramScore('THEN'), 9);
    expect(quadgramScore('The cat.')).toBe(quadgramScore('THECAT'));
  });
});

describe('bigrams and words', () => {
  it('counts pairs inside words only, commonest first', () => {
    expect(commonBigrams('the then. Th-e', 3)).toEqual([
      { text: 'TH', count: 3 },
      { text: 'HE', count: 2 },
      { text: 'EN', count: 1 },
    ]);
    expect(commonBigrams('', 5)).toEqual([]);
    expect(commonBigrams('a b c', 5)).toEqual([]);
  });

  it('finds TH and HE at the top of English, and THE as the commonest three-letter word', () => {
    const top = commonBigrams(TRAINING_CORPUS, 4).map((t) => t.text);
    expect(top).toContain('TH');
    expect(top).toContain('HE');
    expect(commonWords(TRAINING_CORPUS, 3, 1)[0].text).toBe('THE');
    expect(commonWords('Café cafe CAFE ab', 4, 2)).toEqual([{ text: 'CAFE', count: 3 }]);
    expect(commonWords('the', 3, 0)).toEqual([]);
  });
});
