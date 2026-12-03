import { describe, expect, it, vi } from 'vitest';
import { xorBytes } from '@/lib/crypto/bytes';
import { seededRng, randomInt, randomBytes } from '@/lib/crypto/random';
import {
  PAD_SENTENCES,
  SPACE,
  SUSPECT_PHRASES,
  TOY_SIZE,
  TOY_WORDS,
  candidatePairs,
  ciphertextDistribution,
  consistentKeys,
  createTwoTimeAttack,
  entropyBits,
  fitBytes,
  fitLetters,
  interceptToy,
  keyCount,
  keyForPlaintext,
  languageScorePerChar,
  lettersToText,
  messageCountLog10,
  mutualInformation,
  padDecrypt,
  padEncrypt,
  posteriorAfterCiphertext,
  randomPad,
  solveTwoTimePad,
  symbolByte,
  symbolChar,
  symbolsToBytes,
  symbolsToText,
  textToLetters,
  toSymbols,
  toyCipher,
  toyDecrypt,
  toyEncrypt,
  toyIndex,
  toyName,
  toyPrior,
  twoTimeAccuracy,
  type ToyCipherId,
} from '@/lib/crypto/pad';

vi.setConfig({ testTimeout: 30_000 });

describe('the pad', () => {
  it('round-trips letters and bytes for random messages and keys', () => {
    const rng = seededRng(1);
    for (let t = 0; t < 200; t++) {
      const n = randomInt(rng, 40);
      for (const kind of ['letters', 'bytes'] as const) {
        const m = randomPad(rng, n, kind);
        const k = randomPad(rng, n, kind);
        const c = padEncrypt(m, k, kind)!;
        expect(Array.from(padDecrypt(c, k, kind)!)).toEqual(Array.from(m));
      }
    }
  });

  it('matches hand-worked examples', () => {
    // H (7) + X (23) = 30 ≡ 4 = E, I (8) + M (12) = 20 = U.
    expect(lettersToText(padEncrypt(textToLetters('HI'), textToLetters('XM'), 'letters')!)).toBe('EU');
    expect(Array.from(padEncrypt([0x41, 0xff], [0x41, 0x0f], 'bytes')!)).toEqual([0x00, 0xf0]);
  });

  it('keyForPlaintext decrypts to any desired message of the same length', () => {
    const rng = seededRng(2);
    for (let t = 0; t < 200; t++) {
      const n = 1 + randomInt(rng, 30);
      for (const kind of ['letters', 'bytes'] as const) {
        const c = randomPad(rng, n, kind);
        const want = randomPad(rng, n, kind);
        const k = keyForPlaintext(c, want, kind)!;
        expect(Array.from(padDecrypt(c, k, kind)!)).toEqual(Array.from(want));
        expect(Array.from(padEncrypt(want, k, kind)!)).toEqual(Array.from(c));
      }
    }
    const c = padEncrypt(textToLetters('ATTACKATDAWN'), textToLetters('QWERTYUIOPAS'), 'letters')!;
    const k = keyForPlaintext(c, textToLetters('HOLDPOSITION'), 'letters')!;
    expect(lettersToText(padDecrypt(c, k, 'letters')!)).toBe('HOLDPOSITION');
  });

  it('a key equal to the message: letters double, bytes give all zeros', () => {
    const m = textToLetters('ABC');
    expect(lettersToText(padEncrypt(m, m, 'letters')!)).toBe('ACE');
    const b = new Uint8Array([1, 2, 3]);
    expect(Array.from(padEncrypt(b, b, 'bytes')!)).toEqual([0, 0, 0]);
  });

  it('returns null rather than throwing on bad input', () => {
    expect(padEncrypt([1, 2, 3], [1, 2], 'letters')).toBeNull();
    expect(padEncrypt([26], [0], 'letters')).toBeNull();
    expect(padDecrypt([1.5], [0], 'bytes')).toBeNull();
    expect(keyForPlaintext([1, 2], [1], 'bytes')).toBeNull();
    expect(Array.from(padEncrypt([], [], 'letters')!)).toEqual([]);
    expect(randomPad(seededRng(1), -3, 'bytes').length).toBe(0);
  });

  it('counts messages and fits phrases', () => {
    expect(messageCountLog10(10, 'letters')).toBeCloseTo(10 * Math.log10(26), 12);
    expect(messageCountLog10(3, 'bytes')).toBeCloseTo(3 * Math.log10(256), 12);
    expect(messageCountLog10(0, 'bytes')).toBe(0);
    const f = fitLetters('Attack at dawn!', 14);
    expect(lettersToText(f.letters)).toBe('ATTACKATDAWNXX');
    expect(f.padded).toBe(true);
    expect(fitLetters('Attack at dawn', 3)).toMatchObject({ cut: true, padded: false });
    expect(fitLetters('', 0).letters.length).toBe(0);
    const g = fitBytes(new Uint8Array([65, 66]), 4);
    expect(Array.from(g.bytes)).toEqual([65, 66, 32, 32]);
    expect(SUSPECT_PHRASES.every((p) => /^[A-Z ]+$/.test(p))).toBe(true);
  });
});

describe('Shannon’s two-letter world', () => {
  const ids: ToyCipherId[] = ['otp', 'caesar', 'biased', 'seeded'];
  const priors = [toyPrior([40, 30, 20], 10)!, toyPrior([1, 0, 0], 0)!, toyPrior([0, 0, 0], 1)!, toyPrior([5, 50, 1], 3)!];

  it('names and indexes messages', () => {
    expect(toyIndex('NO')).toBe(13 * 26 + 14);
    expect(toyName(toyIndex('ok')!)).toBe('OK');
    expect(toyIndex('N')).toBeNull();
    expect(toyIndex('N1')).toBeNull();
    for (let m = 0; m < TOY_SIZE; m++) expect(toyIndex(toyName(m))).toBe(m);
  });

  it('each cipher’s key probabilities sum to 1 and decryption inverts encryption', () => {
    const sizes: Record<ToyCipherId, number> = { otp: 676, caesar: 26, biased: 169, seeded: 16 };
    for (const id of ids) {
      const c = toyCipher(id);
      expect(c.keys.length).toBe(sizes[id]);
      expect(c.keys.reduce((s, k) => s + k.p, 0)).toBeCloseTo(1, 12);
      // The seeded keys are 16 different pads.
      expect(new Set(c.keys.map((k) => k.s1 * 26 + k.s2)).size).toBe(sizes[id]);
      let bad = 0;
      for (let m = 0; m < TOY_SIZE; m++) for (const k of c.keys) if (toyDecrypt(toyEncrypt(m, k), k) !== m) bad++;
      expect(bad).toBe(0);
    }
  });

  it('priors are normalised; all-zero weights give null', () => {
    const p = toyPrior([40, 30, 20], 10)!;
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    expect(p[toyIndex('NO')!]).toBeCloseTo(0.4, 12);
    expect(toyPrior([0, 0, 0], 0)).toBeNull();
    expect(toyPrior([-1, 0, 0], 5)).toBeNull();
    expect(TOY_WORDS).toEqual(['NO', 'GO', 'OK']);
  });

  it('one-time pad: exactly one key takes each message to each ciphertext', () => {
    const otp = toyCipher('otp');
    for (let m = 0; m < TOY_SIZE; m += 13) for (let c = 0; c < TOY_SIZE; c += 11) expect(keyCount(otp, m, c)).toBe(1);
  });

  it('one-time pad: the posterior equals the prior for every ciphertext and several priors', () => {
    const otp = toyCipher('otp');
    for (const prior of priors) {
      for (let c = 0; c < TOY_SIZE; c++) {
        const post = posteriorAfterCiphertext(prior, otp, c)!;
        let worst = 0;
        for (let m = 0; m < TOY_SIZE; m++) worst = Math.max(worst, Math.abs(post[m] - prior[m]));
        expect(worst).toBeLessThan(1e-12);
      }
      expect(mutualInformation(prior, otp)).toBeLessThan(1e-12);
      const pc = ciphertextDistribution(prior, otp);
      expect(Math.max(...Array.from(pc, (v) => Math.abs(v - 1 / 676)))).toBeLessThan(1e-15);
    }
  });

  it('short reused key, biased key and seeded pad: the posterior moves and I(M; C) > 0', () => {
    const prior = priors[0];
    for (const id of ['caesar', 'biased', 'seeded'] as const) {
      const cipher = toyCipher(id);
      const info = mutualInformation(prior, cipher);
      expect(info).toBeGreaterThan(0.01);
      expect(info).toBeLessThanOrEqual(entropyBits(prior) + 1e-9);
      let moved = 0;
      for (let c = 0; c < TOY_SIZE; c++) {
        const post = posteriorAfterCiphertext(prior, cipher, c);
        if (!post) continue;
        let diff = 0;
        for (let m = 0; m < TOY_SIZE; m++) diff += Math.abs(post[m] - prior[m]);
        if (diff > 1e-6) moved++;
      }
      expect(moved).toBeGreaterThan(600);
    }
  });

  it('Caesar on two letters: the difference between the letters survives', () => {
    // NO and OP differ by one in both letters, so a Caesar ciphertext of NO leaves only messages with the same gap.
    const caesar = toyCipher('caesar');
    const prior = priors[0];
    const c = toyEncrypt(toyIndex('NO')!, caesar.keys[5]);
    const post = posteriorAfterCiphertext(prior, caesar, c)!;
    expect(post[toyIndex('GO')!]).toBe(0);
    expect(post[toyIndex('NO')!]).toBeGreaterThan(0.9);
    expect(consistentKeys(prior, caesar, c)).toBe(26);
  });

  it('a seeded pad leaves at most 16 messages possible, and I(M; C) ≤ log₂ 16', () => {
    const seeded = toyCipher('seeded');
    const uniform = new Float64Array(TOY_SIZE).fill(1 / TOY_SIZE);
    expect(mutualInformation(uniform, seeded)).toBeCloseTo(Math.log2(676) - 4, 9);
    const post = posteriorAfterCiphertext(uniform, seeded, 0)!;
    expect(Array.from(post).filter((p) => p > 0).length).toBe(16);
  });

  it('impossible ciphertexts and bad indices give null', () => {
    const prior = priors[1]; // only NO
    const biased = toyCipher('biased');
    // NO = (13, 14); with shifts 0–12 the first ciphertext letter is 13–25, so A? cannot occur.
    expect(posteriorAfterCiphertext(prior, biased, toyIndex('AA')!)).toBeNull();
    expect(posteriorAfterCiphertext(prior, biased, -1)).toBeNull();
    expect(posteriorAfterCiphertext(prior, biased, 676)).toBeNull();
    expect(consistentKeys(prior, biased, toyIndex('AA')!)).toBe(0);
  });

  it('interceptions follow the prior', () => {
    const rng = seededRng(9);
    const prior = priors[0];
    const otp = toyCipher('otp');
    let no = 0;
    for (let t = 0; t < 4000; t++) {
      const { m, key, c } = interceptToy(rng, prior, otp);
      expect(toyEncrypt(m, key)).toBe(c);
      if (m === toyIndex('NO')) no++;
    }
    expect(no / 4000).toBeGreaterThan(0.36);
    expect(no / 4000).toBeLessThan(0.44);
    // A prior concentrated on one message always gives that message.
    expect(interceptToy(rng, priors[1], otp).m).toBe(toyIndex('NO'));
  });
});

describe('the two-time pad', () => {
  it('symbols round-trip and clean text', () => {
    expect(symbolsToText(toSymbols('  Héllo, wörld!! 42 '))).toBe('HELLO WORLD');
    expect(toSymbols('').length).toBe(0);
    expect(toSymbols('!!!').length).toBe(0);
    expect(symbolChar(SPACE)).toBe(' ');
    expect(symbolByte(0)).toBe(0x41);
    expect(Array.from(symbolsToBytes(toSymbols('A Z')))).toEqual([0x41, 0x20, 0x5a]);
  });

  it('candidate pairs XOR to the byte, and cover every pair of symbols once', () => {
    let total = 0;
    for (let x = 0; x < 256; x++) {
      for (const [a, b] of candidatePairs(x)) expect(symbolByte(a) ^ symbolByte(b)).toBe(x);
      total += candidatePairs(x).length;
    }
    expect(total).toBe(27 * 27);
    expect(candidatePairs(0).length).toBe(27);
    expect(candidatePairs(-1).length).toBe(0);
    expect(candidatePairs(0x60 ^ 0x01).every(([a, b]) => a === SPACE || b === SPACE)).toBe(true);
  });

  it('the language model prefers English to noise', () => {
    const english = languageScorePerChar(toSymbols(PAD_SENTENCES[0]))!;
    const noise = languageScorePerChar(toSymbols('QXZJ KWPV ZZQ VJXQ'))!;
    expect(english).toBeGreaterThan(-2.5);
    expect(noise).toBeLessThan(-4);
    expect(languageScorePerChar([])).toBeNull();
  });

  it('the pad cancels: c₁ ⊕ c₂ = m₁ ⊕ m₂', () => {
    const rng = seededRng(4);
    const m1 = symbolsToBytes(toSymbols(PAD_SENTENCES[0]));
    const m2 = symbolsToBytes(toSymbols(PAD_SENTENCES[1])).slice(0, m1.length);
    const n = Math.min(m1.length, m2.length);
    const pad = randomBytes(rng, n);
    const c1 = padEncrypt(m1.slice(0, n), pad, 'bytes')!;
    const c2 = padEncrypt(m2.slice(0, n), pad, 'bytes')!;
    expect(Array.from(xorBytes(c1, c2))).toEqual(Array.from(xorBytes(m1.slice(0, n), m2.slice(0, n))));
  });

  // Every pair of held-out sentences (none is in the training corpus) at offsets 3 and 5.
  const pairs: [Uint8Array, Uint8Array][] = [];
  for (let i = 0; i < PAD_SENTENCES.length; i++) {
    for (const d of [3, 5]) {
      const a = toSymbols(PAD_SENTENCES[i]);
      const b = toSymbols(PAD_SENTENCES[(i + d) % PAD_SENTENCES.length]);
      const n = Math.min(a.length, b.length);
      pairs.push([a.slice(0, n), b.slice(0, n)]);
    }
  }

  it('recovers about 93% of the characters of both messages automatically', () => {
    // Measured: mean 0.93, worst pair 0.85 (28 pairs, beam 200). The test leaves a margin.
    const scores = pairs.map(([a, b]) => {
      expect(a.length).toBeGreaterThanOrEqual(60);
      const x = xorBytes(symbolsToBytes(a), symbolsToBytes(b));
      const r = solveTwoTimePad(x);
      return twoTimeAccuracy(r.first, r.second, a, b)!;
    });
    const mean = scores.reduce((s, r) => s + r.recovered, 0) / scores.length;
    expect(mean).toBeGreaterThanOrEqual(0.9);
    expect(Math.min(...scores.map((r) => r.recovered))).toBeGreaterThanOrEqual(0.8);
    for (const r of scores) expect(r.strict).toBeLessThanOrEqual(r.recovered);
  });

  it('is symmetric: swapping the messages gives the same XOR and the same pair of readings', () => {
    const [a, b] = pairs[0];
    const r1 = solveTwoTimePad(xorBytes(symbolsToBytes(a), symbolsToBytes(b)));
    const r2 = solveTwoTimePad(xorBytes(symbolsToBytes(b), symbolsToBytes(a)));
    const set1 = [symbolsToText(r1.first), symbolsToText(r1.second)].sort();
    const set2 = [symbolsToText(r2.first), symbolsToText(r2.second)].sort();
    expect(set1).toEqual(set2);
    const acc = twoTimeAccuracy(r1.first, r1.second, a, b)!;
    const swapped = twoTimeAccuracy(r1.second, r1.first, a, b)!;
    expect(swapped.recovered).toBe(acc.recovered);
    expect(swapped.strict).toBe(acc.strict);
  });

  it('steps, readings, confidence and alternatives behave', () => {
    const [a, b] = pairs[2];
    const x = xorBytes(symbolsToBytes(a), symbolsToBytes(b));
    const attack = createTwoTimeAttack(x, 100);
    expect(attack.reading().first.length).toBe(0);
    attack.step(10);
    expect(attack.position).toBe(10);
    const r = attack.reading();
    expect(r.first.length).toBe(10);
    for (let i = 0; i < 10; i++) {
      expect(symbolByte(r.first[i]) ^ symbolByte(r.second[i])).toBe(x[i]);
      expect(r.confidence[i]).toBeGreaterThan(0);
      expect(r.confidence[i]).toBeLessThanOrEqual(1 + 1e-9);
    }
    const alts = attack.alternatives(9);
    expect(alts.length).toBeGreaterThan(0);
    expect(alts[0].a).toBe(r.first[9]);
    expect(alts.reduce((s, p) => s + p.weight, 0)).toBeLessThanOrEqual(1 + 1e-9);
    expect(attack.alternatives(10)).toEqual([]);
    expect(attack.alternatives(-1)).toEqual([]);
    attack.step(1000);
    expect(attack.done).toBe(true);
    expect(attack.position).toBe(x.length);
    expect(attack.scored).toBeGreaterThan(0);
  });

  it('degenerate inputs: empty, identical messages, bytes no letters can make', () => {
    expect(solveTwoTimePad(new Uint8Array(0)).first.length).toBe(0);
    // Identical messages: x is all zeros, so every pair (c, c) fits and the attack reads the same text twice.
    const same = symbolsToBytes(toSymbols('THE SAME MESSAGE TWICE'));
    const r = solveTwoTimePad(xorBytes(same, same));
    expect(symbolsToText(r.first)).toBe(symbolsToText(r.second));
    // 0x80 cannot come from two letters or spaces: a placeholder (255) is kept and the attack carries on.
    const odd = solveTwoTimePad(new Uint8Array([0x80, 0x00, 0x00]));
    expect(odd.first[0]).toBe(255);
    expect(odd.first.length).toBe(3);
    expect(twoTimeAccuracy([], [], [], [])).toBeNull();
    expect(twoTimeAccuracy([1], [2], [1, 2], [2, 1])).toBeNull();
  });
});
