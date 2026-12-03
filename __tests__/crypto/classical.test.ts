import { describe, expect, it, vi } from 'vitest';
import {
  applySubstitution,
  caesar,
  crackCaesar,
  createSolver,
  frequencyKey,
  invertKey,
  isValidKey,
  keyFromKeyword,
  keyspaceBits,
  keyspaceSize,
  letterAccuracy,
  randomKey,
} from '@/lib/crypto/classical';
import { ALPHABET, SAMPLE_TEXTS, lettersOnly } from '@/lib/crypto/english';
import { seededRng } from '@/lib/crypto/random';

vi.setConfig({ testTimeout: 30_000 });

describe('Caesar', () => {
  it('shifts letters, keeps case and everything else', () => {
    expect(caesar('Attack at dawn!', 3)).toBe('Dwwdfn dw gdzq!');
    expect(caesar('xyz XYZ', 3)).toBe('abc ABC');
    expect(caesar('Café 42 🙂', 1)).toBe('Dbgé 42 🙂');
    expect(caesar('', 5)).toBe('');
    expect(caesar('abc', 26)).toBe('abc');
    expect(caesar('abc', -1)).toBe('zab');
    expect(caesar('abc', Number.NaN)).toBe('abc');
  });

  it('round-trips for every shift, and ROT13 is its own inverse', () => {
    const text = SAMPLE_TEXTS[1].text;
    for (let k = 0; k < 26; k++) expect(caesar(caesar(text, k), -k)).toBe(text);
    expect(caesar(caesar(text, 13), 13)).toBe(text);
  });

  it('crackCaesar recovers the shift of every sample for every shift', () => {
    for (const s of SAMPLE_TEXTS) {
      for (let k = 0; k < 26; k++) {
        const ranked = crackCaesar(caesar(s.text, k))!;
        expect(ranked).toHaveLength(26);
        expect(ranked[0].shift).toBe(k);
        expect(ranked[0].text).toBe(s.text);
        expect(ranked[0].chiRank).toBe(1);
        expect(ranked.find((c) => c.quadgramRank === 1)!.shift).toBe(k);
      }
    }
  });

  it('ranks candidates consistently and returns null without letters', () => {
    const ranked = crackCaesar(caesar(SAMPLE_TEXTS[0].text, 7))!;
    for (let i = 1; i < 26; i++) expect(ranked[i].chiSquared).toBeGreaterThanOrEqual(ranked[i - 1].chiSquared);
    expect(new Set(ranked.map((c) => c.shift)).size).toBe(26);
    expect(new Set(ranked.map((c) => c.quadgramRank)).size).toBe(26);
    expect(crackCaesar('')).toBeNull();
    expect(crackCaesar('123 🙂')).toBeNull();
    expect(crackCaesar('a')).toHaveLength(26);
  });
});

describe('substitution', () => {
  it('random keys are permutations, and encryption round-trips', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const key = randomKey(seededRng(seed));
      expect(isValidKey(key)).toBe(true);
      const inv = invertKey(key);
      expect(isValidKey(inv)).toBe(true);
      expect(invertKey(inv)).toBe(key);
      expect(applySubstitution(ALPHABET, key)).toBe(key);
      const text = SAMPLE_TEXTS[seed % SAMPLE_TEXTS.length].text;
      expect(applySubstitution(applySubstitution(text, key), inv)).toBe(text);
    }
  });

  it('keeps case and non-letters', () => {
    const key = keyFromKeyword('zebras');
    expect(key).toBe('ZEBRASCDFGHIJKLMNOPQTUVWXY');
    expect(applySubstitution('Abc, xyz!', key)).toBe('Zeb, wxy!');
    expect(applySubstitution('', key)).toBe('');
    expect(keyFromKeyword('')).toBe(ALPHABET);
    expect(keyFromKeyword('a a-1')).toBe(ALPHABET);
    expect(isValidKey('ABC')).toBe(false);
    expect(isValidKey('A'.repeat(26))).toBe(false);
  });

  it('counts the keyspace exactly', () => {
    expect(keyspaceSize().toString()).toBe('403291461126605635584000000');
    expect(keyspaceBits()).toBeCloseTo(88.38, 2);
  });

  it('frequency key maps the commonest ciphertext letter to E', () => {
    const key = randomKey(seededRng(5));
    const cipher = applySubstitution(SAMPLE_TEXTS[2].text, key);
    const guess = frequencyKey(cipher);
    expect(isValidKey(guess)).toBe(true);
    // E's ciphertext letter is the commonest in a long English text.
    expect(guess[key.charCodeAt(4) - 65]).toBe('E');
    expect(isValidKey(frequencyKey(''))).toBe(true);
  });

  it('letter accuracy compares letters only', () => {
    expect(letterAccuracy('Ab, c', 'abd')).toBeCloseTo(2 / 3, 12);
    expect(letterAccuracy('', 'abc')).toBeNull();
  });
});

describe('hill-climbing solver', () => {
  it('recovers at least 95% of the letters of every sample within the budget', () => {
    for (const [k, s] of SAMPLE_TEXTS.entries()) {
      for (const seed of [1, 2]) {
        const key = randomKey(seededRng(1000 * k + seed));
        const solver = createSolver(applySubstitution(s.text, key), seed);
        while (solver.step(5000)) {
          /* run until it settles */
        }
        expect(solver.settled).toBe(true);
        expect(solver.trials).toBeLessThanOrEqual(100000);
        expect(letterAccuracy(solver.plaintext, s.text)!).toBeGreaterThanOrEqual(0.95);
        expect(solver.key).toBe(solver.bestKey);
      }
    }
  });

  it('solves English it was not trained on', () => {
    const unseen =
      'It was a bright cold morning in spring, and the clocks were striking nine as the old ferry pulled away from the quay. Passengers crowded the rail to watch the harbour shrink behind them, the cranes and warehouses turning grey in the morning haze. A boy pointed at a seal lying on a buoy, and his sister refused to believe it was real until it lifted its head and yawned. The captain announced that the crossing would take a little under three hours, that the sea was calm, and that hot food was available in the lounge.';
    expect(lettersOnly(unseen).length).toBeGreaterThan(400);
    for (const seed of [3, 4, 5]) {
      const solver = createSolver(applySubstitution(unseen, randomKey(seededRng(seed))), seed);
      while (solver.step(5000)) {
        /* run until it settles */
      }
      expect(letterAccuracy(solver.plaintext, unseen)!).toBeGreaterThanOrEqual(0.95);
    }
  });

  it('keeps its counters consistent', () => {
    const solver = createSolver(applySubstitution(SAMPLE_TEXTS[0].text, randomKey(seededRng(8))), 8, { maxTrials: 3000, patience: 500 });
    expect(solver.step(10)).toBe(true);
    expect(solver.trials).toBe(10);
    expect(solver.lastTrial).not.toBeNull();
    while (solver.step(1000)) {
      /* run out the budget */
    }
    expect(solver.trials).toBeLessThanOrEqual(3000);
    expect(solver.accepted).toBeLessThanOrEqual(solver.trials);
    expect(solver.restartAt).toHaveLength(solver.restarts);
    expect(solver.score).toBe(solver.bestScore);
    for (let i = 1; i < solver.history.length; i++) expect(solver.history[i].trial).toBeGreaterThanOrEqual(solver.history[i - 1].trial);
    expect(solver.history.every((p) => Number.isFinite(p.score))).toBe(true);
    expect(solver.step(10)).toBe(false);
  });

  it('settles at once on texts too short to score, without NaN', () => {
    for (const text of ['', 'abc', '🙂 12']) {
      const solver = createSolver(text, 1);
      expect(solver.settled).toBe(true);
      expect(solver.quadgrams).toBe(0);
      expect(solver.step(100)).toBe(false);
      expect(solver.plaintext.length).toBe(text.length);
      expect(solver.history.every((p) => Number.isFinite(p.score))).toBe(true);
    }
  });

  it('is deterministic for a seed', () => {
    const cipher = applySubstitution(SAMPLE_TEXTS[3].text, randomKey(seededRng(2)));
    const a = createSolver(cipher, 42);
    const b = createSolver(cipher, 42);
    a.step(4000);
    b.step(4000);
    expect(a.key).toBe(b.key);
    expect(a.score).toBe(b.score);
  });
});
