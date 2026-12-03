import { describe, expect, it, vi } from 'vitest';
import { createHash, createHmac } from 'node:crypto';
import { utf8 } from '@/lib/crypto/bytes';
import { seededRng } from '@/lib/crypto/random';
import { sha256, sha256Trace } from '@/lib/crypto/sha256';
import {
  FAIR_CONTRACT,
  FRAUD_CONTRACT,
  birthdayApproximation,
  birthdayCollision,
  birthdayHalf,
  birthdayProbability,
  birthdayRoom,
  contractSlots,
  contractVariant,
  createMacServer,
  escapeBytes,
  expectedFirstRepeat,
  lengthExtensionForge,
  meaningfulCollision,
  parseRequest,
  preimageSearch,
  roundDetail,
  scheduleDetail,
  SHA256_K,
  signFingerprint,
  truncatedHash,
  truncatedHex,
  verifyFingerprint,
} from '@/lib/crypto/hashing';
import { generateKeyPair } from '@/lib/crypto/rsa';

vi.setConfig({ testTimeout: 30_000 });

const nodeSha = (data: Uint8Array) => new Uint8Array(createHash('sha256').update(data).digest());

describe('truncated SHA-256', () => {
  it('takes the leading bits of the digest', () => {
    // SHA-256("abc") = ba7816bf 8f01cfea … (FIPS 180-4, Appendix B.1)
    const abc = utf8('abc');
    expect(truncatedHash(abc, 8)).toBe(0xba);
    expect(truncatedHash(abc, 32)).toBe(0xba7816bf);
    expect(truncatedHash(abc, 12)).toBe(0xba7);
    expect(truncatedHash(abc, 40)).toBe(0xba7816bf8f);
    expect(truncatedHash(abc, 52)).toBe(0xba7816bf8f01c);
    expect(truncatedHex(0xba7, 12)).toBe('ba7');
    expect(truncatedHex(0x0a, 16)).toBe('000a');
  });

  it('agrees with Node over many inputs and bit counts', () => {
    for (let i = 0; i < 200; i++) {
      const data = utf8(`input ${i}`);
      const hex = createHash('sha256').update(data).digest('hex');
      const bits = 1 + (i % 52);
      const expected = Number(BigInt('0x' + hex.slice(0, 16)) >> BigInt(64 - bits));
      expect(truncatedHash(data, bits)).toBe(expected);
    }
  });

  it('rejects bit counts it cannot hold exactly', () => {
    for (const bits of [0, -1, 53, 64, 1.5, NaN]) expect(truncatedHash(utf8('x'), bits)).toBeNull();
  });
});

describe('the birthday problem', () => {
  it('gives the classic 23 people → 50.7%', () => {
    expect(birthdayProbability(23, 365)).toBeCloseTo(0.507297, 5);
    expect(birthdayProbability(22, 365)!).toBeLessThan(0.5);
    expect(birthdayProbability(0, 365)).toBe(0);
    expect(birthdayProbability(1, 365)).toBe(0);
    expect(birthdayProbability(366, 365)).toBe(1);
    expect(birthdayApproximation(23, 365)).toBeCloseTo(0.5, 1);
    expect(birthdayHalf(365)).toBeCloseTo(22.49, 2);
  });

  it('returns null rather than NaN for nonsense', () => {
    expect(birthdayProbability(NaN, 365)).toBeNull();
    expect(birthdayProbability(5, 0)).toBeNull();
    expect(expectedFirstRepeat(0)).toBeNull();
    expect(birthdayHalf(-1)).toBeNull();
  });

  it('has the right expected wait for a repeat', () => {
    // For 365 days the expected number of people up to the first shared birthday is 24.6166.
    expect(expectedFirstRepeat(365)).toBeCloseTo(24.6166, 3);
    expect(expectedFirstRepeat(1)).toBe(2);
    expect(expectedFirstRepeat(2)).toBeCloseTo(2.5, 10);
    // The exact sum and the asymptotic formula agree at large N.
    const n = 2 ** 32;
    expect(expectedFirstRepeat(n)! / (Math.sqrt((Math.PI * n) / 2) + 2 / 3)).toBeCloseTo(1, 8);
  });

  it('simulates rooms with the expected mean size', () => {
    const rng = seededRng(7);
    let total = 0;
    const runs = 4000;
    for (let i = 0; i < runs; i++) {
      const room = birthdayRoom(rng);
      const last = room[room.length - 1];
      expect(room.slice(0, -1)).toContain(last);
      expect(new Set(room.slice(0, -1)).size).toBe(room.length - 1);
      total += room.length;
    }
    expect(total / runs).toBeGreaterThan(24.6166 * 0.95);
    expect(total / runs).toBeLessThan(24.6166 * 1.05);
  });
});

describe('collision search', () => {
  it('finds genuine collisions, on average after about 1.2533 · 2^(b/2) hashes', () => {
    for (const bits of [16, 18]) {
      let total = 0;
      const seeds = 60;
      for (let seed = 1; seed <= seeds; seed++) {
        const s = birthdayCollision(bits, seed)!;
        while (!s.step(1000));
        const { first, second, hash } = s.pair!;
        expect(first).not.toBe(second);
        expect(truncatedHash(utf8(first), bits)).toBe(hash);
        expect(truncatedHash(utf8(second), bits)).toBe(hash);
        expect(s.message(s.count - 1)).toBe(second);
        total += s.count;
      }
      const expected = 1.2533 * 2 ** (bits / 2);
      expect(Math.abs(total / seeds - expected) / expected).toBeLessThan(0.15);
    }
  });

  it('stores one hash per message until the collision', () => {
    const s = birthdayCollision(20, 3)!;
    s.step(10);
    let stored = 0;
    s.forEachHash(() => stored++);
    expect(stored).toBe(10);
    expect(s.count).toBe(10);
    expect(birthdayCollision(0, 1)).toBeNull();
  });

  it('finds preimages, on average after about 2^b tries', () => {
    const bits = 10;
    let total = 0;
    const seeds = 60;
    for (let seed = 1; seed <= seeds; seed++) {
      const target = truncatedHash(utf8(`target ${seed}`), bits)!;
      const s = preimageSearch(bits, target, seed)!;
      while (!s.step(5000));
      expect(truncatedHash(utf8(s.found!), bits)).toBe(target);
      total += s.count;
    }
    // The number of tries is geometric with mean 2^b and standard deviation ≈ 2^b, so 60 runs
    // give a mean within about 13% (one standard error); allow 40%.
    expect(Math.abs(total / seeds - 1024) / 1024).toBeLessThan(0.4);
    expect(preimageSearch(8, 256, 1)).toBeNull();
    expect(preimageSearch(8, -1, 1)).toBeNull();
  });
});

describe('Yuval’s meaningful collision', () => {
  it('has enough variants and decodes them', () => {
    expect(contractSlots(FAIR_CONTRACT)).toBe(22);
    expect(contractSlots(FRAUD_CONTRACT)).toBe(22);
    const zero = contractVariant(FAIR_CONTRACT, 0);
    expect(zero.text.startsWith('This agreement is made on 1 March 2027')).toBe(true);
    expect(zero.text).toContain('her old bicycle for £500');
    const one = contractVariant(FAIR_CONTRACT, 1);
    expect(one.text.startsWith('The present agreement')).toBe(true);
    expect(contractVariant(FRAUD_CONTRACT, 0).text).toContain('her house and everything in it');
    // Different indices give different texts.
    const texts = new Set(Array.from({ length: 512 }, (_, i) => contractVariant(FAIR_CONTRACT, i).text));
    expect(texts.size).toBe(512);
  });

  it('finds a fair and a fraudulent contract with the same 24-bit hash', () => {
    for (const seed of [1, 2, 3]) {
      const s = meaningfulCollision(24, seed)!;
      let budget = 0;
      while (!s.step(2000) && budget++ < 100);
      expect(s.found).not.toBeNull();
      const { fair, fraud, hash } = s.found!;
      const fairText = contractVariant(FAIR_CONTRACT, fair).text;
      const fraudText = contractVariant(FRAUD_CONTRACT, fraud).text;
      expect(fairText).toContain('bicycle');
      expect(fraudText).toContain('house');
      expect(truncatedHash(utf8(fairText), 24)).toBe(hash);
      expect(truncatedHash(utf8(fraudText), 24)).toBe(hash);
      // About 2^12 of each are expected; far fewer than the 2^24 a preimage would need.
      expect(s.fairCount + s.fraudCount).toBeLessThan(60000);
    }
  });

  it('needs about 0.89 · 2^(b/2) variants of each contract on average', () => {
    // With t of each there are t² cross pairs, so P(no match yet) ≈ exp(−t²/N) and E[t] = √(πN)/2.
    const bits = 18;
    const seeds = 150;
    let total = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      const s = meaningfulCollision(bits, seed * 7919)!;
      while (!s.step(1000));
      total += s.fairCount + s.fraudCount;
    }
    const expected = Math.sqrt(Math.PI * 2 ** bits);
    expect(Math.abs(total / seeds - expected) / expected).toBeLessThan(0.2);
  });

  it('makes a signature on the fair contract that also verifies the fraudulent one', () => {
    const s = meaningfulCollision(24, 5)!;
    while (!s.step(5000));
    const fair = contractVariant(FAIR_CONTRACT, s.found!.fair).text;
    const fraud = contractVariant(FRAUD_CONTRACT, s.found!.fraud).text;
    // The variant that completed the match is the one tried last.
    expect(s.found!.fair === s.lastFair || s.found!.fraud === s.lastFraud).toBe(true);
    const key = generateKeyPair(seededRng(0xa11ce), 256);
    const sig = signFingerprint(fair, 24, key)!;
    expect(verifyFingerprint(fair, 24, sig, key)).toBe(true);
    expect(verifyFingerprint(fraud, 24, sig, key)).toBe(true);
    // An unrelated document does not verify.
    expect(verifyFingerprint('Alice sells nothing.', 24, sig, key)).toBe(false);
    expect(signFingerprint(fair, 60, key)).toBeNull();
  });

  it('can be found at 32 bits', () => {
    const s = meaningfulCollision(32, 11)!;
    let budget = 0;
    while (!s.step(5000) && budget++ < 400);
    expect(s.found).not.toBeNull();
    const { fair, fraud, hash } = s.found!;
    expect(truncatedHash(utf8(contractVariant(FAIR_CONTRACT, fair).text), 32)).toBe(hash);
    expect(truncatedHash(utf8(contractVariant(FRAUD_CONTRACT, fraud).text), 32)).toBe(hash);
  });
});

describe('inside SHA-256', () => {
  it('derives the round constants correctly', () => {
    // FIPS 180-4 §4.2.2: K₀ = 428a2f98, K₆₃ = c67178f2.
    expect(SHA256_K[0]).toBe(0x428a2f98);
    expect(SHA256_K[1]).toBe(0x71374491);
    expect(SHA256_K[63]).toBe(0xc67178f2);
  });

  it('recomputes every round and schedule word of the trace', () => {
    for (const text of ['', 'abc', 'The quick brown fox jumps over the lazy dog', 'x'.repeat(130)]) {
      const trace = sha256Trace(utf8(text));
      for (const block of trace.blocks) {
        for (let i = 0; i < 64; i++) {
          const d = roundDetail(block.rounds[i], block.schedule[i], i)!;
          expect(d.after).toEqual(block.rounds[i + 1]);
        }
        for (let i = 16; i < 64; i++) expect(scheduleDetail(block.schedule, i)!.value).toBe(block.schedule[i]);
      }
    }
    expect(roundDetail([1, 2, 3], 0, 0)).toBeNull();
    expect(roundDetail([0, 0, 0, 0, 0, 0, 0, 0], 0, 64)).toBeNull();
    expect(scheduleDetail(new Array(64).fill(0), 15)).toBeNull();
  });
});

describe('length extension', () => {
  const message = utf8('user=alice&amount=10');
  const extension = utf8('&amount=1000000');

  it('forges a MAC the naive server accepts, for every secret length 0–64', () => {
    const rng = seededRng(99);
    for (let len = 0; len <= 64; len++) {
      const secret = new Uint8Array(len).map(() => Math.floor(rng() * 256));
      const server = createMacServer(secret);
      const mac = server.mac(message);
      // The naive MAC is plain SHA-256 of secret ‖ message, as Node computes it.
      expect(mac).toEqual(nodeSha(new Uint8Array([...secret, ...message])));
      const f = lengthExtensionForge(mac, message, len, extension)!;
      expect(f.prefixLength % 64).toBe(0);
      expect(server.verify(f.message, f.mac)).toBe(true);
      // Node agrees on the hash of the full forged input, secret included.
      expect(f.mac).toEqual(nodeSha(new Uint8Array([...secret, ...f.message])));
      expect(parseRequest(f.message).amount).toBe('1000000');
      expect(parseRequest(f.message).user).toBe('alice');
      // Guessing the length wrong fails.
      for (const wrong of [len - 1, len + 1]) {
        if (wrong < 0) continue;
        const g = lengthExtensionForge(mac, message, wrong, extension)!;
        expect(server.verify(g.message, g.mac)).toBe(false);
      }
      // HMAC with the same secret rejects the forgery, whatever length Eve guesses.
      const hmacTag = server.hmac(message);
      expect(hmacTag).toEqual(new Uint8Array(createHmac('sha256', secret).update(message).digest()));
      const h = lengthExtensionForge(hmacTag, message, len, extension)!;
      expect(server.hmacVerify(h.message, h.mac)).toBe(false);
      expect(server.hmacVerify(f.message, f.mac)).toBe(false);
      expect(server.hmacVerify(message, hmacTag)).toBe(true);
    }
  });

  it('handles empty messages and extensions, and bad input', () => {
    const server = createMacServer(utf8('k'));
    const f = lengthExtensionForge(server.mac(new Uint8Array(0)), new Uint8Array(0), 1, new Uint8Array(0))!;
    expect(server.verify(f.message, f.mac)).toBe(true);
    expect(lengthExtensionForge(new Uint8Array(31), message, 3, extension)).toBeNull();
    expect(lengthExtensionForge(sha256(message), message, -1, extension)).toBeNull();
    expect(server.verify(message, new Uint8Array(0))).toBe(false);
  });

  it('parses and escapes requests', () => {
    expect(parseRequest(utf8('a=1&b=2&a=3'))).toEqual({ a: '3', b: '2' });
    expect(parseRequest(utf8(''))).toEqual({});
    expect(escapeBytes(new Uint8Array([0x61, 0x80, 0x00, 0x5c]))).toBe('a\\x80\\x00\\x5c');
  });
});
