import { describe, expect, it, vi } from 'vitest';
import crypto from 'node:crypto';
import { isProbablePrime, modInv } from '@/lib/crypto/bigint';
import { bigToBytes, bytesToBig, utf8 } from '@/lib/crypto/bytes';
import { ecAllPoints, ecEqual, ecMultiply, ecOnCurve, ecOrder, isNonSingular, P256, SECP256K1, type ECPoint, type FieldCurve } from '@/lib/crypto/ec';
import { seededRng } from '@/lib/crypto/random';
import { sha256 } from '@/lib/crypto/sha256';
import {
  biasedNonce,
  bruteForceLog,
  doubleAndAddSteps,
  ecdh,
  ecdsaSign,
  ecdsaSignSteps,
  ecdsaVerify,
  ecdsaVerifySteps,
  EQUAL_SECURITY,
  genericAttackBits,
  hashToInt,
  hasseInterval,
  lineThrough,
  randomScalar,
  recoverKeyFromReusedNonce,
  reusedNonceScenario,
  rfc6979Nonce,
  smallCurveDiscreteLog,
  TOY_103,
  TOY_97,
  TOY_PRIME,
  type Signature,
} from '@/lib/crypto/ecdsa';

vi.setConfig({ testTimeout: 30_000 });

const hex = (h: string) => BigInt(`0x${h}`);
const REAL: { E: FieldCurve; node: string }[] = [
  { E: P256, node: 'prime256v1' },
  { E: SECP256K1, node: 'secp256k1' },
];
const G = (E: FieldCurve) => E.G as ECPoint;
const N = (E: FieldCurve) => E.n as bigint;

describe('toy curves', () => {
  it('have the stated point counts, base points and orders', () => {
    for (const E of [TOY_97, TOY_103, TOY_PRIME]) {
      expect(isNonSingular(E)).toBe(true);
      expect(ecOnCurve(E, E.G)).toBe(true);
      const count = ecAllPoints(E).length;
      expect(BigInt(count)).toBe(E.n * E.h);
      expect(BigInt(ecOrder(E, E.G))).toBe(E.n);
      const [lo, hi] = hasseInterval(Number(E.p));
      expect(count).toBeGreaterThanOrEqual(lo);
      expect(count).toBeLessThanOrEqual(hi);
    }
  });

  it('the ECDH/ECDSA toy curve has prime order', () => {
    expect(isProbablePrime(TOY_PRIME.n)).toBe(true);
    expect(TOY_PRIME.h).toBe(BigInt(1));
  });

  it('Hasse interval is p + 1 ± 2√p rounded inwards', () => {
    expect(hasseInterval(97)).toEqual([79, 117]);
    expect(hasseInterval(17)).toEqual([10, 26]);
  });
});

describe('group law helpers', () => {
  it('lineThrough: the third point and the sum lie on the line and the curve', () => {
    const E = TOY_97;
    const pts = ecAllPoints(E);
    for (let i = 1; i < pts.length; i += 7) {
      for (let j = 1; j < pts.length; j += 11) {
        const P = pts[i];
        const Q = pts[j];
        const L = lineThrough(E, P, Q);
        if (L.kind === 'vertical') {
          expect(L.sum).toBeNull();
          continue;
        }
        expect(ecOnCurve(E, L.third)).toBe(true);
        const T = L.third!;
        expect(((L.lambda! * T.x + L.nu!) % E.p + E.p) % E.p).toBe(T.y);
        expect(((L.lambda! * P!.x + L.nu!) % E.p + E.p) % E.p).toBe(P!.y);
        expect(L.sum).toEqual({ x: T.x, y: (E.p - T.y) % E.p });
      }
    }
    expect(lineThrough(E, null, pts[3]).kind).toBe('identity');
  });

  it('double-and-add equals k·P and uses bitLength − 1 doublings', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 30; t++) {
      const k = randomScalar(rng, N(P256));
      const r = doubleAndAddSteps(P256, k, G(P256));
      expect(ecEqual(r.result, ecMultiply(P256, k, G(P256)))).toBe(true);
      expect(r.doublings).toBe(k.toString(2).length - 1);
      expect(r.additions).toBe(k.toString(2).split('').filter((c) => c === '1').length - 1);
      expect(r.steps[r.steps.length - 1].multiple).toBe(k);
    }
    expect(doubleAndAddSteps(TOY_97, BigInt(0), TOY_97.G).result).toBeNull();
  });

  it('brute force and baby-step giant-step recover a planted k', () => {
    const rng = seededRng(11);
    for (const E of [TOY_97, TOY_103, TOY_PRIME]) {
      for (let t = 0; t < 20; t++) {
        const k = randomScalar(rng, E.n);
        const Q = ecMultiply(E, k, E.G);
        expect(BigInt(bruteForceLog(E, E.G, Q)!.k)).toBe(k);
        expect(smallCurveDiscreteLog(E, E.G, Q, E.n)!.k).toBe(k);
      }
    }
    // A bigger curve over a field of about 2·10⁴ (the limit of ecAllPoints): the search costs about 2√n.
    const small = { name: 's', p: BigInt(19997), a: BigInt(1), b: BigInt(3) };
    const pts = ecAllPoints(small);
    const Gs = pts[1];
    const n = BigInt(ecOrder(small, Gs, 40000));
    const k = BigInt(12345) % n;
    const res = smallCurveDiscreteLog(small, Gs, ecMultiply(small, k, Gs), n)!;
    expect(res.k).toBe(k);
    expect(res.operations).toBeLessThan(2 * Math.sqrt(Number(n)) + 2);
  });

  it('discrete log returns null for a point outside the subgroup', () => {
    // On TOY_97, G has order 50; the group has 100 points, so some point is not a multiple of G.
    const multiples = new Set<string>();
    for (let k = 0; k < 50; k++) {
      const P = ecMultiply(TOY_97, k, TOY_97.G);
      multiples.add(P === null ? 'O' : `${P.x},${P.y}`);
    }
    const outside = ecAllPoints(TOY_97).find((P) => P !== null && !multiples.has(`${P.x},${P.y}`))!;
    expect(smallCurveDiscreteLog(TOY_97, TOY_97.G, outside, TOY_97.n)).toBeNull();
    expect(bruteForceLog(TOY_97, TOY_97.G, outside)).toBeNull();
  });

  it('biased nonces have their top bits clear', () => {
    const rng = seededRng(3);
    const n = N(SECP256K1);
    for (let t = 0; t < 50; t++) {
      const k = biasedNonce(rng, n, 4);
      expect(k >= BigInt(1)).toBe(true);
      expect(k < n >> BigInt(4)).toBe(true);
    }
    expect(biasedNonce(rng, BigInt(7), 10)).toBe(BigInt(1));
  });

  it('security table: 256-bit curves match RSA-3072 and 2¹²⁸ generic work', () => {
    const row = EQUAL_SECURITY.find((r) => r.eccBits === 256)!;
    expect(row.rsaBits).toBe(3072);
    expect(row.securityBits).toBe(128);
    expect(genericAttackBits(N(P256))).toBe(128);
    for (const r of EQUAL_SECURITY) expect(r.eccBits).toBe(2 * r.securityBits);
  });
});

describe('ECDH', () => {
  it('both sides reach the same point on toy and real curves', () => {
    const rng = seededRng(21);
    for (const E of [TOY_PRIME, TOY_103, P256, SECP256K1]) {
      for (let t = 0; t < 8; t++) {
        const a = randomScalar(rng, N(E));
        const b = randomScalar(rng, N(E));
        const r = ecdh(E, G(E), N(E), a, b);
        expect(r.agree).toBe(true);
        expect(ecEqual(r.aliceShared, ecMultiply(E, (a * b) % N(E), G(E)))).toBe(true);
      }
    }
  });

  it('agrees with Node’s ECDH on P-256 and secp256k1', () => {
    for (const { E, node } of REAL) {
      const alice = crypto.createECDH(node);
      alice.generateKeys();
      const bob = crypto.createECDH(node);
      bob.generateKeys();
      const a = bytesToBig(alice.getPrivateKey());
      const b = bytesToBig(bob.getPrivateKey());
      const ours = ecdh(E, G(E), N(E), a, b);
      const theirs = bytesToBig(alice.computeSecret(bob.getPublicKey()));
      expect(ours.aliceShared!.x).toBe(theirs);
    }
  });
});

describe('ECDSA', () => {
  it('hashToInt keeps the leftmost bits', () => {
    const h = new Uint8Array(32).fill(0xff);
    expect(hashToInt(h, N(P256))).toBe((BigInt(1) << BigInt(256)) - BigInt(1));
    expect(hashToInt(h, TOY_PRIME.n)).toBe(BigInt(1023)); // 1019 has 10 bits
  });

  it('RFC 6979 A.2.5: P-256 with SHA-256, message "sample"', () => {
    // RFC 6979, Appendix A.2.5 (ECDSA, 256 bits (prime field)), "With SHA-256, message = sample".
    const d = hex('C9AFA9D845BA75166B5C215767B1D6934E50C3DB36E89B127B8A622B120F6721');
    const hash = sha256(utf8('sample'));
    const k = rfc6979Nonce(d, hash, N(P256));
    expect(k).toBe(hex('A6E3C57DD01ABE90086538398355DD4C3B17AA873382B0F24D6129493D8AAD60'));
    const sig = ecdsaSign(P256, G(P256), N(P256), d, hash, k)!;
    expect(sig.r).toBe(hex('EFD48B2AACB6A8FD1140DD9CD45E81D69D2C877B56AAF991C34D0EA84EAF3716'));
    expect(sig.s).toBe(hex('F7CB1C942D657C41D436C7A1B6E29F65F3E900DBB9AFF4064DC4AB2F843ACDA8'));
    // The RFC's public key Ux.
    expect(ecMultiply(P256, d, G(P256))!.x).toBe(hex('60FED4BA255A9D31C961EB74C6356D68C049B8923B61FA6CE669622E60F29FB6'));
    expect(ecdsaVerify(P256, G(P256), N(P256), ecMultiply(P256, d, G(P256)), hash, sig)).toBe(true);
  });

  it('RFC 6979 A.2.5: message "test"', () => {
    const d = hex('C9AFA9D845BA75166B5C215767B1D6934E50C3DB36E89B127B8A622B120F6721');
    const hash = sha256(utf8('test'));
    expect(rfc6979Nonce(d, hash, N(P256))).toBe(hex('D16B6AE827F17175E040871A1C7EC3500192C4C92677336EC2537ACAEE0008E0'));
  });

  it('RFC 6979 nonces work on a toy curve and stay in range', () => {
    for (let i = 0; i < 50; i++) {
      const k = rfc6979Nonce(BigInt(1 + i), sha256(utf8(`m${i}`)), TOY_PRIME.n);
      expect(k >= BigInt(1) && k < TOY_PRIME.n).toBe(true);
    }
  });

  it('sign and verify round-trip; a changed message or signature fails', () => {
    const rng = seededRng(8);
    for (const E of [TOY_PRIME, P256, SECP256K1]) {
      for (let t = 0; t < 6; t++) {
        const d = randomScalar(rng, N(E));
        const Q = ecMultiply(E, d, G(E));
        const hash = sha256(utf8(`message ${t}`));
        const sig = ecdsaSign(E, G(E), N(E), d, hash, rfc6979Nonce(d, hash, N(E)));
        if (!sig) continue;
        expect(ecdsaVerify(E, G(E), N(E), Q, hash, sig)).toBe(true);
        const steps = ecdsaVerifySteps(E, G(E), N(E), Q, hash, sig);
        expect(steps.v).toBe(sig.r);
        if (E !== TOY_PRIME) {
          expect(ecdsaVerify(E, G(E), N(E), Q, sha256(utf8(`message ${t}!`)), sig)).toBe(false);
          expect(ecdsaVerify(E, G(E), N(E), Q, hash, { r: sig.r, s: (sig.s + BigInt(1)) % N(E) })).toBe(false);
        }
      }
    }
  });

  it('degenerate inputs return null or false rather than throwing', () => {
    const E = TOY_PRIME;
    const hash = sha256(utf8(''));
    expect(ecdsaSign(E, E.G, E.n, BigInt(5), hash, BigInt(0))).toBeNull();
    expect(ecdsaSign(E, E.G, E.n, BigInt(5), hash, E.n)).toBeNull();
    expect(ecdsaVerifySteps(E, E.G, E.n, null, hash, { r: BigInt(1), s: BigInt(1) }).valid).toBe(false);
    expect(ecdsaVerifySteps(E, E.G, E.n, E.G, hash, { r: BigInt(0), s: BigInt(1) }).reason).not.toBeNull();
    expect(ecdsaVerifySteps(E, E.G, E.n, E.G, hash, { r: E.n, s: BigInt(1) }).valid).toBe(false);
    expect(ecdsaVerifySteps(E, E.G, E.n, { x: BigInt(1), y: BigInt(1) }, hash, { r: BigInt(3), s: BigInt(4) }).valid).toBe(false);
    const s = ecdsaSignSteps(E, E.G, E.n, BigInt(5), hash, BigInt(9))!;
    expect((s.kInv * BigInt(9)) % E.n).toBe(BigInt(1));
  });

  it('Node verifies our signatures and we verify Node’s, on P-256 and secp256k1', () => {
    for (const { E, node } of REAL) {
      for (let t = 0; t < 3; t++) {
        const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: node });
        const jwk = privateKey.export({ format: 'jwk' }) as { d: string; x: string; y: string };
        const d = bytesToBig(Buffer.from(jwk.d, 'base64url'));
        const Q = { x: bytesToBig(Buffer.from(jwk.x, 'base64url')), y: bytesToBig(Buffer.from(jwk.y, 'base64url')) };
        expect(ecEqual(Q, ecMultiply(E, d, G(E)))).toBe(true);
        const message = utf8(`Attack at dawn, take ${t} — café`);
        const hash = sha256(message);

        const ours = ecdsaSign(E, G(E), N(E), d, hash, rfc6979Nonce(d, hash, N(E)))!;
        const p1363 = Buffer.concat([Buffer.from(bigToBytes(ours.r, 32)!), Buffer.from(bigToBytes(ours.s, 32)!)]);
        expect(crypto.verify('sha256', message, { key: publicKey, dsaEncoding: 'ieee-p1363' }, p1363)).toBe(true);

        const theirs = crypto.sign('sha256', message, { key: privateKey, dsaEncoding: 'ieee-p1363' });
        const sig: Signature = { r: bytesToBig(theirs.subarray(0, 32)), s: bytesToBig(theirs.subarray(32)) };
        expect(ecdsaVerify(E, G(E), N(E), Q, hash, sig)).toBe(true);
        expect(ecdsaVerify(E, G(E), N(E), Q, sha256(utf8('something else')), sig)).toBe(false);
      }
    }
  });
});

describe('the reused nonce', () => {
  it('recovers k and d over many seeds on secp256k1, P-256 and the toy curve', () => {
    for (const E of [SECP256K1, P256, TOY_PRIME]) {
      let recovered = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const sc = reusedNonceScenario(E, G(E), N(E), seededRng(seed), sha256(utf8(`pay Bob ${seed}`)), sha256(utf8(`pay Eve ${seed}`)));
        if (!sc.sig1 || !sc.sig2) continue;
        expect(sc.sig1.r).toBe(sc.sig2.r);
        const r = recoverKeyFromReusedNonce(sc.sig1, sc.sig2, sc.h1, sc.h2, N(E));
        if (sc.h1 % N(E) === sc.h2 % N(E)) {
          expect(r).toBeNull();
          continue;
        }
        expect(r).not.toBeNull();
        expect(r!.k).toBe(sc.k);
        expect(r!.d).toBe(sc.d);
        expect(ecEqual(ecMultiply(E, r!.d, G(E)), sc.Q)).toBe(true);
        // Eve forges a signature on a new message that verifies under Alice's key.
        const forgedHash = sha256(utf8('Eve was here'));
        const forged = ecdsaSign(E, G(E), N(E), r!.d, forgedHash, rfc6979Nonce(r!.d, forgedHash, N(E)));
        if (forged) expect(ecdsaVerify(E, G(E), N(E), sc.Q, forgedHash, forged)).toBe(true);
        recovered++;
      }
      expect(recovered).toBeGreaterThanOrEqual(10);
    }
  });

  it('returns null when s₁ = s₂ or the nonces differ', () => {
    const n = N(SECP256K1);
    const sig = { r: BigInt(5), s: BigInt(7) };
    expect(recoverKeyFromReusedNonce(sig, sig, BigInt(3), BigInt(3), n)).toBeNull();
    expect(recoverKeyFromReusedNonce(sig, { r: BigInt(6), s: BigInt(8) }, BigInt(3), BigInt(4), n)).toBeNull();
    expect(modInv(BigInt(0), n)).toBeNull();
  });

  it('a fixed-key example matches hand computation on the toy curve', () => {
    const E = TOY_PRIME;
    const d = BigInt(123);
    const k = BigInt(456);
    const H1 = sha256(utf8('a'));
    const H2 = sha256(utf8('b'));
    const s1 = ecdsaSign(E, E.G, E.n, d, H1, k)!;
    const s2 = ecdsaSign(E, E.G, E.n, d, H2, k)!;
    const r = recoverKeyFromReusedNonce(s1, s2, hashToInt(H1, E.n), hashToInt(H2, E.n), E.n)!;
    expect(r).toEqual({ k, d });
  });
});
