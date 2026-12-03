import { describe, expect, it, vi } from 'vitest';
import { constants, createPrivateKey, createPublicKey, privateDecrypt, publicEncrypt } from 'node:crypto';
import { bitLength, gcd, isProbablePrime, modPow } from '@/lib/crypto/bigint';
import { bigToBytes, fromUtf8, utf8 } from '@/lib/crypto/bytes';
import { randomBelow, randomBytes, seededRng } from '@/lib/crypto/random';
import {
  blockBytes,
  blocksToMessage,
  buildKey,
  commonModulus,
  continuedFraction,
  decrypt,
  decryptCRT,
  deviceKeyBatch,
  E_STANDARD,
  encrypt,
  generateKeyPair,
  hashToNumber,
  hastadBroadcast,
  inverseSteps,
  keyGenSteps,
  keySizeTable,
  messageBlocks,
  messageToNumber,
  millerRabinTrace,
  modPowTrace,
  multiplySignatures,
  numberToMessage,
  openSignature,
  randomPad,
  randomResidue,
  runToEnd,
  sharedFactor,
  sign,
  signNumber,
  smallExponentNoPadding,
  unpad,
  verify,
  wienerAttack,
  wienerVulnerableKey,
} from '@/lib/crypto/rsa';

vi.setConfig({ testTimeout: 30_000 });

const B = (n: number | string) => BigInt(n);
const ONE = B(1);
const THREE = B(3);

describe('key generation', () => {
  it('builds valid keys of the exact size, for many seeds and sizes', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const bits = [16, 24, 32, 64, 128, 256][seed % 6];
      const e = [E_STANDARD, THREE, B(17)][seed % 3];
      const key = generateKeyPair(seededRng(seed), bits, e);
      expect(bitLength(key.n)).toBe(bits);
      expect(key.p * key.q).toBe(key.n);
      expect(key.p).not.toBe(key.q);
      expect(isProbablePrime(key.p)).toBe(true);
      expect(isProbablePrime(key.q)).toBe(true);
      expect(key.e).toBe(e);
      expect(key.phi).toBe((key.p - ONE) * (key.q - ONE));
      expect(key.phi % key.lambda).toBe(B(0));
      expect((key.e * key.d) % key.lambda).toBe(ONE);
      expect(key.d < key.lambda).toBe(true);
      expect(key.dP).toBe(key.d % (key.p - ONE));
      expect(key.dQ).toBe(key.d % (key.q - ONE));
      expect((key.qInv * key.q) % key.p).toBe(ONE);
    }
  });

  it('is deterministic for a seed, and the step-by-step generator reports its candidates', () => {
    const a = generateKeyPair(seededRng(7), 128);
    const b = generateKeyPair(seededRng(7), 128);
    expect(a.n).toBe(b.n);
    const { key, progress } = runToEnd(keyGenSteps(seededRng(7), 128));
    expect(key.n).toBe(a.n);
    for (const s of [progress.p, progress.q]) {
      expect(s.candidates).toBeGreaterThanOrEqual(1);
      expect(s.smallFactor + s.failedMillerRabin + s.badForE).toBeLessThan(s.candidates);
    }
  });

  it('refuses p = q, even e and e sharing a factor with λ(n)', () => {
    expect(buildKey(B(61), B(61), THREE).ok).toBe(false);
    expect(buildKey(B(61), B(53), B(4)).ok).toBe(false);
    expect(buildKey(B(61), B(57), THREE).ok).toBe(false); // 57 = 3 · 19
    // p = 61: p − 1 = 60 is divisible by 3, so e = 3 has no inverse.
    const r = buildKey(B(61), B(53), THREE);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain('share the factor 3');
    // The textbook example (p = 61, q = 53, e = 17): λ = lcm(60, 52) = 780, d = 413.
    const k = buildKey(B(61), B(53), B(17));
    expect(k.ok).toBe(true);
    if (k.ok) {
      expect(k.value.n).toBe(B(3233));
      expect(k.value.lambda).toBe(B(780));
      expect(k.value.d).toBe(B(413));
      expect(encrypt(B(65), k.value)).toBe(B(2790));
      expect(decrypt(B(2790), k.value)).toBe(B(65));
    }
  });
});

describe('encryption', () => {
  it('round-trips, and CRT decryption agrees with plain decryption', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const rng = seededRng(seed);
      const key = generateKeyPair(rng, seed % 2 ? 64 : 512);
      for (let i = 0; i < 10; i++) {
        const m = randomBelow(rng, key.n);
        const c = encrypt(m, key) as bigint;
        expect(decrypt(c, key)).toBe(m);
        expect(decryptCRT(c, key)).toBe(m);
        // m^(ed) ≡ m
        expect(modPow(m, key.e * key.d, key.n)).toBe(m);
      }
    }
  });

  it('refuses m ≥ n and negative m', () => {
    const key = generateKeyPair(seededRng(3), 64);
    expect(encrypt(key.n, key)).toBeNull();
    expect(encrypt(B(-1), key)).toBeNull();
    expect(decrypt(key.n, key)).toBeNull();
    expect(decryptCRT(key.n + ONE, key)).toBeNull();
    expect(messageToNumber(utf8('this is far too long for sixty-four bits'), key.n)).toBeNull();
  });

  it('turns messages into numbers and blocks and back, including the empty message and emoji', () => {
    const key = generateKeyPair(seededRng(4), 32);
    expect(blockBytes(key.n)).toBe(3);
    for (const text of ['', 'a', 'RSA', 'Café ☕ 🙂 at noon', 'x'.repeat(400)]) {
      const bytes = utf8(text);
      const blocks = messageBlocks(bytes, key.n);
      expect(blocks.length).toBe(Math.ceil(bytes.length / 3));
      for (const b of blocks) expect(b.m < key.n).toBe(true);
      const encrypted = blocks.map((b) => ({ m: encrypt(b.m, key) as bigint, length: b.length }));
      const decrypted = encrypted.map((b) => ({ m: decrypt(b.m, key) as bigint, length: b.length }));
      expect(fromUtf8(blocksToMessage(decrypted) as Uint8Array)).toBe(text);
    }
    expect(numberToMessage(B(0)).length).toBe(0);
    expect(fromUtf8(numberToMessage(messageToNumber(utf8('hi'), key.n) as bigint))).toBe('hi');
    expect(messageBlocks(utf8('a'), B(200))).toEqual([]);
  });

  it('agrees with Node’s RSA (no padding) on 2048-bit keys built from our numbers', () => {
    const b64 = (n: bigint) => Buffer.from(bigToBytes(n) as Uint8Array).toString('base64url');
    for (let seed = 1; seed <= 2; seed++) {
      const rng = seededRng(seed);
      const key = generateKeyPair(rng, 2048);
      const jwk = { kty: 'RSA', n: b64(key.n), e: b64(key.e), d: b64(key.d), p: b64(key.p), q: b64(key.q), dp: b64(key.dP), dq: b64(key.dQ), qi: b64(key.qInv) };
      const priv = createPrivateKey({ key: jwk, format: 'jwk' });
      const pub = createPublicKey(priv);
      for (let i = 0; i < 3; i++) {
        const m = randomBelow(rng, key.n);
        const block = Buffer.from(bigToBytes(m, 256) as Uint8Array);
        const nodeC = publicEncrypt({ key: pub, padding: constants.RSA_NO_PADDING }, block);
        expect(BigInt('0x' + nodeC.toString('hex'))).toBe(encrypt(m, key));
        const back = privateDecrypt({ key: priv, padding: constants.RSA_NO_PADDING }, nodeC);
        expect(BigInt('0x' + back.toString('hex'))).toBe(m);
      }
    }
  });
});

describe('the arithmetic shown step by step', () => {
  it('square-and-multiply matches modPow and counts its operations', () => {
    const rng = seededRng(9);
    for (let i = 0; i < 50; i++) {
      const n = randomBelow(rng, B('1000000000000')) + B(2);
      const b = randomBelow(rng, n);
      const e = randomBelow(rng, B(1) << B(40)) + ONE;
      const t = modPowTrace(b, e, n);
      expect(t.result).toBe(modPow(b, e, n));
      expect(t.squarings).toBe(bitLength(e) - 1);
      expect(t.multiplications).toBe(e.toString(2).split('1').length - 2);
    }
    // 65537 = 2¹⁶ + 1: sixteen squarings and one multiplication.
    const t = modPowTrace(B(5), E_STANDARD, B(3233));
    expect([t.squarings, t.multiplications]).toEqual([16, 1]);
  });

  it('the extended Euclid table finds the inverse, or reports none', () => {
    expect(inverseSteps(B(17), B(780)).inverse).toBe(B(413));
    expect(inverseSteps(THREE, B(60)).inverse).toBeNull();
    const rng = seededRng(5);
    for (let i = 0; i < 100; i++) {
      const m = randomBelow(rng, B(1) << B(64)) + B(2);
      const e = randomBelow(rng, m);
      const { rows, inverse } = inverseSteps(e, m);
      for (const row of rows) expect((((row.t * e - row.r) % m) + m) % m).toBe(B(0));
      if (gcd(e, m) === ONE) expect((((inverse as bigint) * e) % m + m) % m).toBe(m === ONE ? B(0) : ONE);
      else expect(inverse).toBeNull();
    }
  });

  it('a Miller–Rabin round passes primes and catches composites', () => {
    const p = B(65537);
    const t = millerRabinTrace(p, B(2));
    expect(t.passes).toBe(true);
    expect(t.d * (ONE << B(t.s))).toBe(p - ONE);
    // 221 = 13 · 17: base 2 is a witness.
    expect(millerRabinTrace(B(221), B(2)).passes).toBe(false);
    // 2047 = 23 · 89 is a strong pseudoprime to base 2, caught by base 3.
    expect(millerRabinTrace(B(2047), B(2)).passes).toBe(true);
    expect(millerRabinTrace(B(2047), THREE).passes).toBe(false);
  });
});

describe('signatures', () => {
  const key = generateKeyPair(seededRng(11), 512);

  it('hash-then-sign verifies, and any single-byte change of message or signature fails', () => {
    const rng = seededRng(12);
    for (let i = 0; i < 10; i++) {
      const msg = randomBytes(rng, 1 + (i * 7) % 60);
      const s = sign(msg, key);
      expect(verify(msg, s, key)).toBe(true);
      for (let j = 0; j < msg.length; j++) {
        const changed = msg.slice();
        changed[j] ^= 1 + Math.floor(rng() * 255);
        expect(verify(changed, s, key)).toBe(false);
      }
      const sBytes = bigToBytes(s, 64) as Uint8Array;
      for (let j = 0; j < 64; j += 7) {
        const changed = sBytes.slice();
        changed[j] ^= 0x10;
        expect(verify(msg, BigInt('0x' + Buffer.from(changed).toString('hex')), key)).toBe(false);
      }
    }
    expect(verify(utf8('x'), key.n, key)).toBe(false);
  });

  it('hashes with SHA-256 (FIPS 180-2 test vector for "abc")', () => {
    const h = hashToNumber(utf8('abc'), B(1) << B(300));
    expect(h.toString(16)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('textbook signatures without hashing can be forged; with hashing the forgeries fail', () => {
    const rng = seededRng(13);
    // Existential forgery: any s is the signature of sᵉ mod n.
    const s = randomResidue(rng, key.n);
    const forgedM = openSignature(s, key) as bigint;
    expect(signNumber(forgedM, key)).toBe(s);
    expect(verify(numberToMessage(forgedM), s, key)).toBe(false);
    // Multiplying two genuine signatures signs the product.
    const m1 = messageToNumber(utf8('pay 2'), key.n) as bigint;
    const m2 = messageToNumber(utf8('pay 3'), key.n) as bigint;
    const f = multiplySignatures(m1, signNumber(m1, key) as bigint, m2, signNumber(m2, key) as bigint, key.n);
    expect(openSignature(f.s, key)).toBe(f.m);
    const s1 = sign(utf8('pay 2'), key);
    const s2 = sign(utf8('pay 3'), key);
    expect(verify(utf8('pay 6'), (s1 * s2) % key.n, key)).toBe(false);
  });
});

describe('attacks on textbook RSA', () => {
  it('small exponent: a short unpadded message is the cube root of c; long or padded messages resist', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const rng = seededRng(100 + seed);
      const key = generateKeyPair(rng, 1024, THREE);
      const msg = randomBytes(rng, 10 + seed * 4);
      const m = messageToNumber(msg, key.n) as bigint;
      const r = smallExponentNoPadding(encrypt(m, key) as bigint, THREE, key.n);
      expect(r.ok && r.value.m).toBe(m);
      const big = messageToNumber(randomBytes(rng, 60), key.n) as bigint;
      expect(smallExponentNoPadding(encrypt(big, key) as bigint, THREE, key.n).ok).toBe(false);
      const padded = randomPad(rng, msg, key.n) as bigint;
      expect(unpad(padded, key.n)).toEqual(msg);
      expect(smallExponentNoPadding(encrypt(padded, key) as bigint, THREE, key.n).ok).toBe(false);
    }
    expect(smallExponentNoPadding(B(8), B(65537), B(1000)).ok).toBe(false);
  });

  it('Håstad: the same message to three recipients with e = 3 is recovered; fresh padding stops it', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const rng = seededRng(200 + seed);
      const keys = [0, 1, 2].map(() => generateKeyPair(rng, 512, THREE));
      const msg = randomBytes(rng, 40);
      const m = bytesToBigSafe(msg);
      const cs = keys.map((k) => encrypt(m, k) as bigint);
      const r = hastadBroadcast(cs, keys.map((k) => k.n));
      expect(r.ok && r.value.m).toBe(m);
      const padded = keys.map((k) => encrypt(randomPad(rng, msg, k.n) as bigint, k) as bigint);
      expect(hastadBroadcast(padded, keys.map((k) => k.n)).ok).toBe(false);
      expect(hastadBroadcast(cs.slice(0, 2), keys.slice(0, 2).map((k) => k.n)).ok).toBe(false);
    }
  });

  it('common modulus: two exponents on one n give the message back by Bézout', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const rng = seededRng(300 + seed);
      const key = generateKeyPair(rng, 256);
      const e2 = [B(17), B(257), THREE, B(5)].find((x) => gcd(x, key.lambda) === ONE) as bigint;
      const m = randomBelow(rng, key.n);
      const r = commonModulus(modPow(m, key.e, key.n), modPow(m, e2, key.n), key.e, e2, key.n);
      expect(r.ok && r.value.m).toBe(m);
      if (r.ok) expect(r.value.a * key.e + r.value.b * e2).toBe(ONE);
    }
    expect(commonModulus(B(5), B(7), THREE, B(9), B(1000)).ok).toBe(false);
  });

  it('Wiener: recovers small d for weak keys over many seeds, and fails on normal keys', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const bits = [128, 256, 512][seed % 3];
      const key = wienerVulnerableKey(seededRng(400 + seed), bits);
      expect(bitLength(key.n)).toBe(bits);
      expect(key.d * B(3) < iroot4(key.n)).toBe(true);
      expect((key.e * key.d) % key.phi).toBe(ONE);
      const m = B(123456789);
      expect(decrypt(encrypt(m, key) as bigint, key)).toBe(m);
      const r = wienerAttack(key.e, key.n);
      expect(r.found).not.toBeNull();
      expect(r.found?.d).toBe(key.d);
      expect(r.found && r.found.p * r.found.q).toBe(key.n);
      expect(r.tried[r.tried.length - 1].success).toBe(true);
    }
    for (let seed = 1; seed <= 6; seed++) {
      const key = generateKeyPair(seededRng(500 + seed), 256);
      const r = wienerAttack(key.e, key.n);
      expect(r.found).toBeNull();
      expect(r.reason).not.toBeNull();
      expect(r.tried.length).toBe(continuedFraction(key.e, key.n).length);
    }
  });

  it('shared factor: one gcd breaks two keys; a batch has exactly the planted pair', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const batch = deviceKeyBatch(seededRng(600 + seed), 20, 256);
      expect(new Set(batch.moduli.map(String)).size).toBe(20);
      const found: [number, number][] = [];
      for (let i = 0; i < 20; i++) {
        for (let j = i + 1; j < 20; j++) {
          const r = sharedFactor(batch.moduli[i], batch.moduli[j]);
          if (r.ok) {
            found.push([i, j]);
            expect(r.value.p).toBe(batch.sharedPrime);
            expect(r.value.p * r.value.q1).toBe(batch.moduli[i]);
            expect(buildKey(r.value.p, r.value.q2, E_STANDARD).ok).toBe(true);
          }
        }
      }
      expect(found).toEqual([batch.pair]);
      for (const n of batch.moduli) expect(bitLength(n)).toBe(256);
    }
    expect(sharedFactor(B(15), B(15)).ok).toBe(false);
    expect(sharedFactor(B(15), B(77)).ok).toBe(false);
  });

  it('degenerate inputs return a reason rather than throwing', () => {
    expect(smallExponentNoPadding(B(-1), THREE, B(100)).ok).toBe(false);
    expect(hastadBroadcast([B(1), B(2), B(3)], [B(6), B(9), B(35)]).ok).toBe(false);
    expect(commonModulus(B(0), B(0), THREE, B(5), B(35)).ok).toBe(false);
    expect(wienerAttack(B(1), B(35)).found).toBeNull();
    expect(randomPad(seededRng(1), new Uint8Array(200), B(1) << B(512))).toBeNull();
    expect(unpad(B(12345), B(1) << B(512))).toBeNull();
  });
});

describe('real sizes', () => {
  it('lists the NIST comparable strengths', () => {
    const t = keySizeTable();
    expect(t.source).toContain('800-57');
    expect(t.rows.find((r) => r.modulusBits === 2048)?.securityBits).toBe(112);
    expect(t.rows.find((r) => r.modulusBits === 3072)?.securityBits).toBe(128);
    expect(t.rows.find((r) => r.modulusBits === 15360)?.securityBits).toBe(256);
  });
});

function bytesToBigSafe(b: Uint8Array): bigint {
  return BigInt('0x' + Buffer.from(b).toString('hex'));
}

function iroot4(n: bigint): bigint {
  let lo = B(0);
  let hi = ONE << B(Math.ceil(bitLength(n) / 4) + 1);
  while (lo < hi) {
    const mid = (lo + hi + ONE) >> ONE;
    if (mid ** B(4) <= n) lo = mid;
    else hi = mid - ONE;
  }
  return lo;
}
