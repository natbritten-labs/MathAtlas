import { describe, expect, it } from 'vitest';
import { createCipheriv, createHash, createHmac } from 'node:crypto';
import {
  bitLength,
  crt,
  egcd,
  factorSmall,
  formatBig,
  gcd,
  iroot,
  isProbablePrime,
  isqrt,
  isSquare,
  legendre,
  mod,
  modInv,
  modPow,
  nextPrime,
  randomPrime,
  sqrtMod,
} from '@/lib/crypto/bigint';
import {
  bigToBytes,
  bytesEqual,
  bytesToBig,
  chunks,
  concatBytes,
  flipBit,
  fromHex,
  fromUtf8,
  getBit,
  hammingDistance,
  pkcs7Pad,
  pkcs7Unpad,
  printable,
  toHex,
  utf8,
  xorBytes,
} from '@/lib/crypto/bytes';
import { decryptBlock, encryptBlock, encryptBlockTrace, expandKey, ginv, gmul, INV_SBOX, SBOX } from '@/lib/crypto/aes';
import { digestToState, hmacSha256, sha256, sha256Continue, sha256Padding, sha256Trace } from '@/lib/crypto/sha256';
import {
  ecAdd,
  ecAllPoints,
  ecEqual,
  ecMultiply,
  ecNegate,
  ecOnCurve,
  ecOrder,
  ecPoint,
  fieldCurve,
  formatPoint,
  isNonSingular,
  P256,
  SECP256K1,
} from '@/lib/crypto/ec';
import { freshSeed, randomBelow, randomBits, randomBytes, randomInt, seededRng, shuffle } from '@/lib/crypto/random';

const B = (n: number | string) => BigInt(n);
const hx = (h: string) => fromHex(h)!;

describe('random', () => {
  it('is reproducible from a seed and covers its range', () => {
    const a = seededRng(42);
    const b = seededRng(42);
    const xs = Array.from({ length: 1000 }, () => a());
    expect(xs).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(Math.abs(mean - 0.5)).toBeLessThan(0.05);
  });
  it('gives integers, bytes and big numbers in range', () => {
    const r = seededRng(7);
    for (let i = 0; i < 200; i++) {
      const k = randomInt(r, 10);
      expect(k >= 0 && k < 10).toBe(true);
      const n = randomBelow(r, B(1000));
      expect(n >= B(0) && n < B(1000)).toBe(true);
      expect(bitLength(randomBits(r, 37))).toBe(37);
    }
    expect(randomBytes(r, 33).length).toBe(33);
    expect(randomBelow(r, B(1))).toBe(B(0));
    expect(shuffle(r, [1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
    const s = freshSeed();
    expect(Number.isInteger(s) && s >= 0).toBe(true);
  });
});

describe('bigint number theory', () => {
  it('mod, gcd and extended Euclid', () => {
    expect(mod(B(-7), B(5))).toBe(B(3));
    expect(gcd(B(462), B(1071))).toBe(B(21));
    for (const [a, b] of [[240, 46], [17, 5], [-30, 12], [0, 9]]) {
      const [g, x, y] = egcd(B(a), B(b));
      expect(g).toBe(gcd(B(a), B(b)));
      expect(B(a) * x + B(b) * y).toBe(g);
    }
  });
  it('inverses exist exactly when coprime', () => {
    expect(modInv(B(3), B(11))).toBe(B(4));
    expect(modInv(B(6), B(9))).toBeNull();
    for (let a = 1; a < 97; a++) expect(mod(B(a) * modInv(B(a), B(97))!, B(97))).toBe(B(1));
  });
  it('modPow agrees with repeated multiplication and Fermat', () => {
    expect(modPow(B(4), B(13), B(497))).toBe(B(445));
    expect(modPow(B(5), B(0), B(7))).toBe(B(1));
    expect(modPow(B(5), B(3), B(1))).toBe(B(0));
    const p = B(1000003);
    for (const a of [2, 3, 10, 999]) expect(modPow(B(a), p - B(1), p)).toBe(B(1));
  });
  it('integer roots', () => {
    for (const n of [0, 1, 2, 3, 4, 15, 16, 17, 99, 100, 101]) expect(isqrt(B(n))).toBe(B(Math.floor(Math.sqrt(n))));
    const big = B('123456789012345678901234567890');
    const r = isqrt(big);
    expect(r * r <= big && (r + B(1)) * (r + B(1)) > big).toBe(true);
    expect(isSquare(B(144))).toBe(true);
    expect(isSquare(B(145))).toBe(false);
    expect(isSquare(B(-4))).toBe(false);
    expect(iroot(B(27), 3)).toBe(B(3));
    expect(iroot(B(26), 3)).toBe(B(2));
    const c = B('98765432109876543210');
    expect(iroot(c ** B(3), 3)).toBe(c);
    expect(iroot(c ** B(3) - B(1), 3)).toBe(c - B(1));
    expect(() => isqrt(B(-1))).toThrow();
  });
  it('primality matches trial division and catches Carmichael numbers', () => {
    const sieve = (n: number) => {
      if (n < 2) return false;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
      return true;
    };
    for (let n = 0; n < 3000; n++) expect(isProbablePrime(B(n))).toBe(sieve(n));
    for (const c of [561, 1105, 1729, 2465, 2821, 6601, 8911, 41041, 3215031751]) expect(isProbablePrime(B(c))).toBe(false);
    expect(isProbablePrime(B('170141183460469231731687303715884105727'))).toBe(true); // 2^127 − 1
    expect(isProbablePrime(B('170141183460469231731687303715884105729'), seededRng(1))).toBe(false);
    expect(nextPrime(B(90))).toBe(B(97));
    expect(nextPrime(B(2))).toBe(B(2));
    expect(nextPrime(B(-5))).toBe(B(2));
  });
  it('random primes have the requested size', () => {
    const r = seededRng(3);
    for (const bits of [2, 3, 8, 32, 64, 128]) {
      const p = randomPrime(r, bits);
      expect(bitLength(p)).toBe(bits);
      expect(isProbablePrime(p, r)).toBe(true);
    }
  });
  it('factors small numbers and solves congruences', () => {
    expect(factorSmall(B(360))).toEqual([[B(2), 3], [B(3), 2], [B(5), 1]]);
    expect(factorSmall(B(97))).toEqual([[B(97), 1]]);
    expect(crt([B(2), B(3), B(2)], [B(3), B(5), B(7)])).toBe(B(23));
    expect(crt([B(1), B(2)], [B(4), B(6)])).toBeNull();
  });
  it('square roots modulo primes', () => {
    for (const p of [B(7), B(13), B(17), B(41), B(1000003), B(998244353)]) {
      let residues = 0;
      for (let a = 1; a < 60; a++) {
        const r = sqrtMod(B(a), p);
        if (legendre(B(a), p) === 1) {
          residues++;
          expect(mod(r! * r!, p)).toBe(mod(B(a), p));
        } else if (legendre(B(a), p) === 0) expect(r).toBe(B(0));
        else expect(r).toBeNull();
      }
      expect(residues).toBeGreaterThan(0);
    }
    expect(sqrtMod(B(0), B(13))).toBe(B(0));
  });
  it('formats big numbers', () => {
    expect(formatBig(B(12345))).toBe('12345');
    expect(formatBig(B(-12))).toBe('−12');
    const s = formatBig(B(10) ** B(99), 20);
    expect(s).toContain('…');
    expect(s).toContain('(100 digits)');
  });
});

describe('bytes', () => {
  it('round-trips text, hex and numbers', () => {
    const t = 'Attack at dawn — à l’aube';
    expect(fromUtf8(utf8(t))).toBe(t);
    expect(toHex(hx('00ff10'))).toBe('00ff10');
    expect(toHex(hx('00112233'), 2)).toBe('0011 2233');
    expect(fromHex('abc')).toBeNull();
    expect(fromHex('zz')).toBeNull();
    expect(bytesToBig(hx('0102'))).toBe(B(258));
    expect(toHex(bigToBytes(B(258))!)).toBe('0102');
    expect(toHex(bigToBytes(B(258), 4)!)).toBe('00000102');
    expect(bigToBytes(B(65536), 2)).toBeNull();
    expect(toHex(bigToBytes(B(0))!)).toBe('00');
    expect(bigToBytes(B(-1))).toBeNull();
  });
  it('xor, bits and distances', () => {
    expect(toHex(xorBytes(hx('ff00'), hx('0f0f')))).toBe('f00f');
    expect(hammingDistance(hx('00'), hx('ff'))).toBe(8);
    expect(getBit(hx('80'), 0)).toBe(1);
    expect(getBit(hx('01'), 7)).toBe(1);
    expect(toHex(flipBit(hx('0000'), 9))).toBe('0040');
    expect(bytesEqual(concatBytes(hx('01'), hx('0203')), hx('010203'))).toBe(true);
    expect(chunks(hx('0102030405'), 2).map((c) => toHex(c))).toEqual(['0102', '0304', '05']);
    expect(printable(65)).toBe('A');
    expect(printable(7)).toBe('·');
  });
  it('PKCS#7 padding round-trips and rejects bad padding', () => {
    for (let n = 0; n < 40; n++) {
      const d = new Uint8Array(n).fill(7);
      const p = pkcs7Pad(d);
      expect(p.length % 16).toBe(0);
      expect(p.length).toBeGreaterThan(n);
      expect(bytesEqual(pkcs7Unpad(p)!, d)).toBe(true);
    }
    const bad = pkcs7Pad(new Uint8Array(5));
    bad[15] = 3;
    bad[14] = 2;
    expect(pkcs7Unpad(bad)).toBeNull();
    expect(pkcs7Unpad(new Uint8Array(15))).toBeNull();
    expect(pkcs7Unpad(new Uint8Array(16))).toBeNull();
  });
});

describe('AES', () => {
  it('GF(2^8) arithmetic and the S-box', () => {
    expect(gmul(0x57, 0x83)).toBe(0xc1); // FIPS 197 §4.2
    expect(gmul(0x57, 0x13)).toBe(0xfe);
    for (let a = 1; a < 256; a++) expect(gmul(a, ginv(a))).toBe(1);
    expect(SBOX[0x00]).toBe(0x63);
    expect(SBOX[0x53]).toBe(0xed);
    expect(new Set(SBOX).size).toBe(256);
    for (let i = 0; i < 256; i++) expect(INV_SBOX[SBOX[i]]).toBe(i);
  });
  it('matches FIPS 197 Appendix B step by step', () => {
    const key = hx('2b7e151628aed2a6abf7158809cf4f3c');
    const trace = encryptBlockTrace(hx('3243f6a8885a308d313198a2e0370734'), key);
    const at = (round: number, step: string) => toHex(trace.find((t) => t.round === round && t.step === step)!.state);
    expect(at(0, 'AddRoundKey')).toBe('193de3bea0f4e22b9ac68d2ae9f84808');
    expect(at(1, 'SubBytes')).toBe('d42711aee0bf98f1b8b45de51e415230');
    expect(at(1, 'ShiftRows')).toBe('d4bf5d30e0b452aeb84111f11e2798e5');
    expect(at(1, 'MixColumns')).toBe('046681e5e0cb199a48f8d37a2806264c');
    expect(toHex(expandKey(key)[1])).toBe('a0fafe1788542cb123a339392a6c7605');
    expect(toHex(expandKey(key)[10])).toBe('d014f9a8c9ee2589e13f0cc8b6630ca6');
    expect(toHex(trace[trace.length - 1].state)).toBe('3925841d02dc09fbdc118597196a0b32');
    expect(trace.filter((t) => t.step === 'MixColumns').length).toBe(9);
  });
  it('matches FIPS 197 Appendix C for all three key sizes and decrypts', () => {
    const pt = hx('00112233445566778899aabbccddeeff');
    const cases: [string, string][] = [
      ['000102030405060708090a0b0c0d0e0f', '69c4e0d86a7b0430d8cdb78070b4c55a'],
      ['000102030405060708090a0b0c0d0e0f1011121314151617', 'dda97ca4864cdfe06eaf70a0ec0d7191'],
      ['000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f', '8ea2b7ca516745bfeafc49904b496089'],
    ];
    for (const [k, c] of cases) {
      const ct = encryptBlock(pt, hx(k));
      expect(toHex(ct)).toBe(c);
      expect(toHex(decryptBlock(ct, hx(k)))).toBe(toHex(pt));
    }
    expect(() => expandKey(new Uint8Array(10))).toThrow();
    expect(() => encryptBlock(new Uint8Array(15), hx(cases[0][0]))).toThrow();
  });
  it('agrees with Node’s AES on random blocks', () => {
    const r = seededRng(11);
    for (let i = 0; i < 40; i++) {
      const key = randomBytes(r, 16);
      const block = randomBytes(r, 16);
      const c = createCipheriv('aes-128-ecb', key, null);
      c.setAutoPadding(false);
      const ref = Buffer.concat([c.update(block), c.final()]);
      expect(toHex(encryptBlock(block, key))).toBe(ref.toString('hex'));
    }
  });
});

describe('SHA-256', () => {
  it('matches the FIPS 180 examples', () => {
    expect(toHex(sha256(utf8('abc')))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(toHex(sha256(new Uint8Array(0)))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(toHex(sha256(utf8('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')))).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });
  it('agrees with Node on every length across block boundaries', () => {
    const r = seededRng(5);
    for (let n = 0; n < 200; n++) {
      const m = randomBytes(r, n);
      expect(toHex(sha256(m))).toBe(createHash('sha256').update(m).digest('hex'));
    }
  });
  it('pads to a multiple of 64 bytes and traces 64 rounds per block', () => {
    for (let n = 0; n < 130; n++) expect((n + sha256Padding(n).length) % 64).toBe(0);
    const t = sha256Trace(utf8('abc'));
    expect(t.blocks.length).toBe(1);
    expect(t.blocks[0].schedule.length).toBe(64);
    expect(t.blocks[0].rounds.length).toBe(65);
    expect(toHex(t.digest)).toBe(toHex(sha256(utf8('abc'))));
    expect(sha256Trace(new Uint8Array(56)).blocks.length).toBe(2);
  });
  it('can be continued from a digest: length extension', () => {
    const secret = utf8('a secret key');
    const msg = utf8('amount=10&to=bob');
    const original = concatBytes(secret, msg);
    const mac = sha256(original);
    const glue = sha256Padding(original.length);
    const ext = utf8('&to=eve');
    const forged = sha256Continue(digestToState(mac), original.length + glue.length, ext);
    expect(toHex(forged)).toBe(toHex(sha256(concatBytes(original, glue, ext))));
  });
  it('HMAC matches Node and RFC 4231 case 2', () => {
    expect(toHex(hmacSha256(utf8('Jefe'), utf8('what do ya want for nothing?')))).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    );
    const r = seededRng(9);
    for (const kl of [0, 10, 64, 100]) {
      const k = randomBytes(r, kl);
      const m = randomBytes(r, 50);
      expect(toHex(hmacSha256(k, m))).toBe(createHmac('sha256', k).update(m).digest('hex'));
    }
  });
});

describe('elliptic curves over prime fields', () => {
  const E = fieldCurve('y² = x³ + 2x + 3 over 𝔽₉₇', 97, 2, 3);
  it('the group law on a small curve', () => {
    expect(isNonSingular(E)).toBe(true);
    expect(isNonSingular(fieldCurve('cusp', 97, 0, 0))).toBe(false);
    const pts = ecAllPoints(E);
    expect(pts[0]).toBeNull();
    for (const P of pts) expect(ecOnCurve(E, P)).toBe(true);
    const N = pts.length;
    expect(Math.abs(N - 98)).toBeLessThanOrEqual(2 * Math.sqrt(97)); // Hasse
    for (const P of pts.slice(0, 20)) {
      expect(ecAdd(E, P, ecNegate(E, P))).toBeNull();
      expect(ecMultiply(E, N, P)).toBeNull();
      const o = ecOrder(E, P);
      expect(N % o).toBe(0);
      for (const Q of pts.slice(0, 20)) {
        expect(ecEqual(ecAdd(E, P, Q), ecAdd(E, Q, P))).toBe(true);
        expect(ecOnCurve(E, ecAdd(E, P, Q))).toBe(true);
      }
    }
    const [P, Q, R] = [pts[3], pts[10], pts[17]];
    expect(ecEqual(ecAdd(E, ecAdd(E, P, Q), R), ecAdd(E, P, ecAdd(E, Q, R)))).toBe(true);
    expect(ecEqual(ecMultiply(E, -3, P), ecNegate(E, ecMultiply(E, 3, P)))).toBe(true);
    expect(ecMultiply(E, 0, P)).toBeNull();
    expect(formatPoint(null)).toBe('O');
    expect(formatPoint(ecPoint(3, 6))).toBe('(3, 6)');
  });
  it('a point of order 2 doubles to O', () => {
    const F = fieldCurve('y² = x³ − x over 𝔽₁₀₃', 103, -1, 0);
    expect(ecAdd(F, ecPoint(0, 0), ecPoint(0, 0))).toBeNull();
    expect(ecOrder(F, ecPoint(1, 0))).toBe(2);
  });
  it('secp256k1 and P-256: base points on their curves, of the published order', () => {
    for (const C of [SECP256K1, P256]) {
      expect(isNonSingular(C)).toBe(true);
      expect(ecOnCurve(C, C.G!)).toBe(true);
      expect(isProbablePrime(C.p)).toBe(true);
      expect(isProbablePrime(C.n!)).toBe(true);
      expect(ecMultiply(C, C.n!, C.G!)).toBeNull();
      expect(ecMultiply(C, C.n! - B(1), C.G!)).toEqual(ecNegate(C, C.G!));
    }
    expect(ecMultiply(SECP256K1, 2, SECP256K1.G!)!.x).toBe(B('0xC6047F9441ED7D6D3045406E95C07CD85C778E4B8CEF3CA7ABAC09B95C709EE5'));
  });
});
