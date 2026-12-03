import { describe, expect, it, vi } from 'vitest';
import { createCipheriv } from 'node:crypto';
import { expandKey } from '@/lib/crypto/aes';
import { fromHex, fromUtf8, getBit, flipBit, toHex, utf8, xorBytes } from '@/lib/crypto/bytes';
import { randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import {
  blockRepeats,
  cbcDecrypt,
  cbcEncrypt,
  createPaddingOracle,
  createPaddingOracleAttack,
  cribDrag,
  ctrEncrypt,
  ctrKeystream,
  ecbDecrypt,
  ecbEncrypt,
  encryptImage,
  englishScore,
  forgeCtr,
  initialCounterBlock,
  makePicture,
  ORACLE_SECRETS,
  PICTURE_COLOURS,
  SECRET_MESSAGES,
} from '@/lib/crypto/modes';

vi.setConfig({ testTimeout: 30_000 });

// NIST SP 800-38A (2001), Appendix F: the AES-128 examples share this key and plaintext.
const KEY = fromHex('2b7e151628aed2a6abf7158809cf4f3c')!;
const PLAIN = fromHex(
  '6bc1bee22e409f96e93d7e117393172a ae2d8a571e03ac9c9eb76fac45af8e51 30c81c46a35ce411e5fbc1191a0a52ef f69f2445df4f9b17ad2b417be66c3710',
)!;
// F.1.1 ECB-AES128.Encrypt
const ECB = '3ad77bb40d7a3660a89ecaf32466ef97f5d3d58503b9699de785895a96fdbaaf43b1cd7f598ece23881b00e3ed0306887b0c785e27e8ad3f8223207104725dd4';
// F.2.1 CBC-AES128.Encrypt
const CBC_IV = fromHex('000102030405060708090a0b0c0d0e0f')!;
const CBC = '7649abac8119b246cee98e9b12e9197d5086cb9b507219ee95db113a917678b273bed6b8e3c1743b7116e69e222295163ff1caa1681fac09120eca307586e1a7';
// F.5.1 CTR-AES128.Encrypt
const CTR_COUNTER = fromHex('f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff')!;
const CTR = '874d6191b620e3261bef6864990db6ce9806f66b7970fdff8617187bb9fffdff5ae4df3edbd5d35e5b4f09020db03eab1e031dda2fbe03d1792170a0f3009cee';

function node(algorithm: string, key: Uint8Array, iv: Uint8Array | null, data: Uint8Array, padding = true): string {
  const c = createCipheriv(algorithm, key, iv);
  c.setAutoPadding(padding);
  return Buffer.concat([c.update(data), c.final()]).toString('hex');
}

describe('modes against NIST SP 800-38A', () => {
  it('ECB-AES128 (F.1.1), and decrypts back', () => {
    const c = ecbEncrypt(PLAIN, KEY, { padding: false })!;
    expect(toHex(c)).toBe(ECB);
    expect(toHex(ecbDecrypt(c, KEY, { padding: false })!)).toBe(toHex(PLAIN));
  });

  it('CBC-AES128 (F.2.1), and decrypts back', () => {
    const c = cbcEncrypt(PLAIN, KEY, CBC_IV, { padding: false })!;
    expect(toHex(c)).toBe(CBC);
    expect(toHex(cbcDecrypt(c, KEY, CBC_IV, { padding: false })!)).toBe(toHex(PLAIN));
  });

  it('CTR-AES128 (F.5.1) with a full initial counter block; decryption is the same operation', () => {
    const c = ctrEncrypt(PLAIN, KEY, CTR_COUNTER)!;
    expect(toHex(c)).toBe(CTR);
    expect(toHex(ctrEncrypt(c, KEY, CTR_COUNTER)!)).toBe(toHex(PLAIN));
  });

  it('accepts precomputed round keys', () => {
    expect(toHex(ecbEncrypt(PLAIN, expandKey(KEY), { padding: false })!)).toBe(ECB);
  });
});

describe('modes against Node', () => {
  it('agree on random keys, IVs and lengths 0–80, with PKCS#7 padding', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 60; t++) {
      const key = randomBytes(rng, 16);
      const iv = randomBytes(rng, 16);
      const data = randomBytes(rng, randomInt(rng, 81));
      const ecb = ecbEncrypt(data, key)!;
      const cbc = cbcEncrypt(data, key, iv)!;
      expect(toHex(ecb)).toBe(node('aes-128-ecb', key, null, data));
      expect(toHex(cbc)).toBe(node('aes-128-cbc', key, iv, data));
      expect(toHex(ecbDecrypt(ecb, key)!)).toBe(toHex(data));
      expect(toHex(cbcDecrypt(cbc, key, iv)!)).toBe(toHex(data));
    }
  });

  it('CTR agrees with aes-128-ctr, for 8-byte nonces (counter from 0) and full counter blocks that wrap', () => {
    const rng = seededRng(12);
    for (let t = 0; t < 40; t++) {
      const key = randomBytes(rng, 16);
      const nonce = randomBytes(rng, 8);
      const data = randomBytes(rng, randomInt(rng, 100));
      const counter = new Uint8Array(16);
      counter.set(nonce);
      expect(toHex(ctrEncrypt(data, key, nonce)!)).toBe(node('aes-128-ctr', key, counter, data));
    }
    const key = randomBytes(rng, 16);
    const wrap = fromHex('ffffffffffffffffffffffffffffffff')!;
    const data = randomBytes(rng, 48);
    expect(toHex(ctrEncrypt(data, key, wrap)!)).toBe(node('aes-128-ctr', key, wrap, data));
  });

  it('AES-256 keys work too', () => {
    const rng = seededRng(13);
    const key = randomBytes(rng, 32);
    const iv = randomBytes(rng, 16);
    const data = randomBytes(rng, 37);
    expect(toHex(cbcEncrypt(data, key, iv)!)).toBe(node('aes-256-cbc', key, iv, data));
  });
});

describe('degenerate inputs', () => {
  it('return null rather than throwing', () => {
    const data = new Uint8Array(20);
    expect(ecbEncrypt(data, new Uint8Array(5))).toBeNull();
    expect(ecbEncrypt(data, KEY, { padding: false })).toBeNull();
    expect(cbcEncrypt(data, KEY, new Uint8Array(4))).toBeNull();
    expect(cbcDecrypt(new Uint8Array(17), KEY, CBC_IV)).toBeNull();
    expect(ecbDecrypt(new Uint8Array(0), KEY)).toBeNull();
    expect(ctrEncrypt(data, KEY, new Uint8Array(3))).toBeNull();
    expect(initialCounterBlock(new Uint8Array(12))).toBeNull();
    expect(ctrKeystream(KEY, new Uint8Array(8), -1)).toBeNull();
    expect(encryptImage(data, KEY, 'cbc')).toBeNull();
    expect(encryptImage(data, KEY, 'ctr')).toBeNull();
  });

  it('empty messages encrypt to one block of padding (ECB, CBC) or nothing (CTR)', () => {
    expect(ecbEncrypt(new Uint8Array(0), KEY)!.length).toBe(16);
    expect(cbcDecrypt(cbcEncrypt(new Uint8Array(0), KEY, CBC_IV)!, KEY, CBC_IV)!.length).toBe(0);
    expect(ctrEncrypt(new Uint8Array(0), KEY, new Uint8Array(8))!.length).toBe(0);
  });

  it('an all-zero key is still a key', () => {
    const zero = new Uint8Array(16);
    const c = cbcEncrypt(utf8('hello'), zero, CBC_IV)!;
    expect(fromUtf8(cbcDecrypt(c, zero, CBC_IV)!)).toBe('hello');
  });
});

describe('ECB leaks equal blocks; CBC and CTR do not', () => {
  it('equal plaintext blocks give equal ECB ciphertext blocks', () => {
    const msg = utf8('YELLOW SUBMARINE'.repeat(3));
    const c = ecbEncrypt(msg, KEY)!;
    expect(toHex(c.slice(0, 16))).toBe(toHex(c.slice(16, 32)));
    expect(toHex(c.slice(16, 32))).toBe(toHex(c.slice(32, 48)));
    const r = blockRepeats(c);
    expect(r.blocks).toBe(4);
    expect(r.repeated).toBe(3);
    expect(r.distinct).toBe(2);
    expect(r.groupSizes).toEqual([3]);
    expect(Array.from(r.group)).toEqual([0, 0, 0, -1]);
  });

  it('CBC with a random IV gives no repeated blocks, and two encryptions differ', () => {
    const rng = seededRng(5);
    const msg = utf8('YELLOW SUBMARINE'.repeat(8));
    const a = cbcEncrypt(msg, KEY, randomBytes(rng, 16))!;
    const b = cbcEncrypt(msg, KEY, randomBytes(rng, 16))!;
    expect(blockRepeats(a).repeated).toBe(0);
    expect(toHex(a)).not.toBe(toHex(b));
  });

  it('the picture: uses every colour, wide areas repeat under ECB, CBC and CTR look unique', () => {
    const pic = makePicture(160, 120);
    expect(pic.width).toBe(160);
    expect(pic.pixels.length).toBe(160 * 120);
    expect(new Set(pic.pixels).size).toBe(PICTURE_COLOURS.length);
    const rng = seededRng(9);
    const key = randomBytes(rng, 16);
    const ecb = encryptImage(pic.pixels, key, 'ecb')!;
    const cbc = encryptImage(pic.pixels, key, 'cbc', randomBytes(rng, 16))!;
    const ctr = encryptImage(pic.pixels, key, 'ctr', randomBytes(rng, 8))!;
    expect(ecb.length).toBe(pic.pixels.length);
    expect(blockRepeats(pic.pixels).repeated).toBe(blockRepeats(ecb).repeated);
    expect(blockRepeats(ecb).repeated / blockRepeats(ecb).blocks).toBeGreaterThan(0.7);
    expect(blockRepeats(cbc).repeated).toBe(0);
    expect(blockRepeats(ctr).repeated).toBe(0);
  });

  it('makePicture clamps and rounds odd sizes', () => {
    for (const [w, h] of [
      [0, 0],
      [17, 3],
      [1000, 1000],
      [NaN, NaN],
    ]) {
      const p = makePicture(w, h);
      expect(p.width % 16).toBe(0);
      expect(p.width).toBeGreaterThanOrEqual(16);
      expect(p.width).toBeLessThanOrEqual(512);
      expect(p.pixels.length).toBe(p.width * p.height);
    }
  });

  it('encryptImage handles a length that is not whole blocks', () => {
    const data = new Uint8Array(37).fill(3);
    const e = encryptImage(data, KEY, 'ecb')!;
    expect(e.length).toBe(37);
    expect(toHex(e.slice(0, 16))).toBe(toHex(e.slice(16, 32)));
  });
});

describe('nonce reuse', () => {
  const rng = seededRng(21);
  const key = randomBytes(rng, 16);
  const nonce = randomBytes(rng, 8);

  it('c₁ ⊕ c₂ = m₁ ⊕ m₂ under a reused nonce', () => {
    for (let i = 0; i < SECRET_MESSAGES.length; i++) {
      const m1 = utf8(SECRET_MESSAGES[i]);
      const m2 = utf8(SECRET_MESSAGES[(i + 3) % SECRET_MESSAGES.length]);
      const x = xorBytes(ctrEncrypt(m1, key, nonce)!, ctrEncrypt(m2, key, nonce)!);
      expect(toHex(x)).toBe(toHex(xorBytes(m1, m2)));
    }
  });

  it('englishScore: English near 1, random printable near 0, control bytes 0, empty null', () => {
    expect(englishScore(utf8('meet me by the old bridge at nine'))!).toBeGreaterThan(0.8);
    const r = seededRng(3);
    const junk = Uint8Array.from({ length: 200 }, () => 0x20 + randomInt(r, 95));
    expect(englishScore(junk)!).toBeLessThan(0.2);
    expect(englishScore(Uint8Array.from([0x61, 0x05]))).toBe(0);
    expect(englishScore(new Uint8Array(0))).toBeNull();
    expect(englishScore(Uint8Array.from([0xe2, 0x80]))).toBe(0);
  });

  it('crib dragging finds a planted word at its true offset with the top score', () => {
    const r = seededRng(4);
    let wins = 0;
    for (let t = 0; t < 40; t++) {
      const i = randomInt(r, SECRET_MESSAGES.length);
      const j = (i + 1 + randomInt(r, SECRET_MESSAGES.length - 1)) % SECRET_MESSAGES.length;
      const m2 = SECRET_MESSAGES[j];
      const crib = ' attack at dawn ';
      const at = randomInt(r, SECRET_MESSAGES[i].length - crib.length);
      const m1 = SECRET_MESSAGES[i].slice(0, at) + crib + SECRET_MESSAGES[i].slice(at + crib.length);
      const x = xorBytes(ctrEncrypt(utf8(m1), key, nonce)!, ctrEncrypt(utf8(m2), key, nonce)!);
      const positions = cribDrag(x, utf8(crib));
      if (at + crib.length > x.length) continue;
      const best = positions.reduce((a, b) => (b.score > a.score ? b : a));
      expect(positions[at].text).toBe(m2.slice(at, at + crib.length));
      if (best.offset === at) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(38);
  });

  it('cribDrag: empty or over-long cribs give nothing', () => {
    expect(cribDrag(new Uint8Array(5), new Uint8Array(0))).toEqual([]);
    expect(cribDrag(new Uint8Array(5), new Uint8Array(6))).toEqual([]);
    expect(cribDrag(new Uint8Array(5), new Uint8Array(5)).length).toBe(1);
  });
});

describe('CTR is malleable', () => {
  const key = randomBytes(seededRng(31), 16);
  const nonce = randomBytes(seededRng(32), 8);

  it('flipping bit i of the ciphertext flips exactly bit i of the plaintext', () => {
    const m = utf8('PAY ALICE 100');
    const c = ctrEncrypt(m, key, nonce)!;
    for (let i = 0; i < 8 * m.length; i++) {
      const d = ctrEncrypt(flipBit(c, i), key, nonce)!;
      const diff = xorBytes(d, m);
      for (let k = 0; k < 8 * m.length; k++) expect(getBit(diff, k)).toBe(k === i ? 1 : 0);
    }
  });

  it('forgeCtr turns 100 into 900, and ALICE into EVE, without the key', () => {
    const m = utf8('PAY ALICE 100');
    const c = ctrEncrypt(m, key, nonce)!;
    const f = forgeCtr(c, 10, utf8('1'), utf8('9'))!;
    expect(fromUtf8(ctrEncrypt(f, key, nonce)!)).toBe('PAY ALICE 900');
    const g = forgeCtr(c, 4, utf8('ALICE'), utf8('EVE  '))!;
    expect(fromUtf8(ctrEncrypt(g, key, nonce)!)).toBe('PAY EVE   100');
    expect(forgeCtr(c, 12, utf8('00'), utf8('99'))).toBeNull();
    expect(forgeCtr(c, 0, utf8('a'), utf8('bb'))).toBeNull();
    expect(forgeCtr(c, -1, utf8('a'), utf8('b'))).toBeNull();
  });
});

describe('the padding oracle', () => {
  it('accepts valid padding and rejects malformed padding', () => {
    const rng = seededRng(41);
    const key = randomBytes(rng, 16);
    const oracle = createPaddingOracle(key);
    const iv = randomBytes(rng, 16);
    expect(oracle.query(iv, cbcEncrypt(utf8('hello'), key, iv)!)).toBe(true);
    // Encrypt blocks whose last bytes are bad padding, without padding, and ask.
    for (const tail of ['00', '11', '0302', '0203']) {
      const block = new Uint8Array(16).fill(0x41);
      block.set(fromHex(tail)!, 16 - tail.length / 2);
      expect(oracle.query(iv, cbcEncrypt(block, key, iv, { padding: false })!)).toBe(false);
    }
    for (const tail of ['01', '0202', '10'.repeat(16)]) {
      const block = new Uint8Array(16).fill(0x41);
      block.set(fromHex(tail)!, 16 - tail.length / 2);
      expect(oracle.query(iv, cbcEncrypt(block, key, iv, { padding: false })!)).toBe(true);
    }
    expect(oracle.query(iv, new Uint8Array(15))).toBe(false);
    expect(oracle.queries).toBe(9);
  });

  function attack(seed: number, length: number) {
    const rng = seededRng(seed);
    const key = randomBytes(rng, 16);
    const iv = randomBytes(rng, 16);
    const secret = Uint8Array.from({ length }, () => 0x20 + randomInt(rng, 95));
    const oracle = createPaddingOracle(key);
    const ct = cbcEncrypt(secret, key, iv)!;
    const a = createPaddingOracleAttack(iv, ct, oracle);
    let guard = 0;
    while (a.phase === 'running' && guard++ < 100_000) a.step();
    return { a, secret, oracle, ct };
  }

  it('recovers plaintexts of every length 1–60 exactly, with at most 256 guesses per byte', () => {
    let total = 0;
    let bytes = 0;
    for (let length = 1; length <= 60; length++) {
      {
        const seed = length;
        const { a, secret, oracle, ct } = attack(seed, length);
        expect(a.phase).toBe('done');
        expect(toHex(a.plaintext()!)).toBe(toHex(secret));
        expect(a.queries).toBe(oracle.queries);
        expect(a.queriesPerByte.length).toBe(ct.length);
        // A byte costs at most 256 guesses; the last byte of a block adds one check per accepted guess.
        for (let i = 0; i < a.queriesPerByte.length; i++) expect(a.queriesPerByte[i]).toBeLessThanOrEqual(i % 16 === 0 ? 256 + 16 : 256);
        total += a.queries;
        bytes += ct.length;
      }
    }
    const mean = total / bytes;
    expect(mean).toBeGreaterThan(110);
    expect(mean).toBeLessThan(145);
  });

  it('recovers the demo secrets, and stepByte recovers one byte at a time from the end', () => {
    for (let s = 0; s < ORACLE_SECRETS.length; s++) {
      const rng = seededRng(50 + s);
      const key = randomBytes(rng, 16);
      const iv = randomBytes(rng, 16);
      const ct = cbcEncrypt(utf8(ORACLE_SECRETS[s]), key, iv)!;
      expect(ct.length / 16).toBeGreaterThanOrEqual(2);
      expect(ct.length / 16).toBeLessThanOrEqual(4);
      const a = createPaddingOracleAttack(iv, ct, createPaddingOracle(key));
      const e = a.stepByte();
      expect(e).toMatchObject({ kind: 'recovered', block: 1, position: 15 });
      expect(a.position).toBe(14);
      expect(a.pad).toBe(2);
      while (a.phase === 'running') a.stepByte();
      expect(fromUtf8(a.plaintext()!)).toBe(ORACLE_SECRETS[s]);
      expect(a.step().kind).toBe('done');
    }
  });

  it('handles the 02 02 false positive on the last byte', () => {
    // Find target blocks C whose decryption I = D(C) has I[14] = 02 and where the guess making 02 02
    // comes before the guess making 01: the attack must meet the false positive, reject it and go on.
    const rng = seededRng(42);
    const key = randomBytes(rng, 16);
    const keys = expandKey(key);
    let seen = 0;
    for (let t = 0; t < 20_000 && seen < 5; t++) {
      const target = randomBytes(rng, 16);
      const i = ecbDecrypt(target, keys, { padding: false })!;
      if (i[14] !== 2 || (i[15] ^ 2) > (i[15] ^ 1)) continue;
      seen++;
      const iv = randomBytes(rng, 16);
      const a = createPaddingOracleAttack(iv, target, createPaddingOracle(keys));
      const events: string[] = [];
      let e = a.step();
      while (e.kind !== 'recovered') {
        events.push(e.kind);
        e = a.step();
      }
      expect(events).toContain('false-positive');
      expect(e).toMatchObject({ kind: 'recovered', position: 15, value: i[15] ^ iv[15] });
    }
    expect(seen).toBe(5);
  });

  it('a malformed ciphertext fails at once, and an oracle that never says yes makes the attack fail honestly', () => {
    const oracle = createPaddingOracle(KEY);
    expect(createPaddingOracleAttack(CBC_IV, new Uint8Array(15), oracle).phase).toBe('failed');
    expect(createPaddingOracleAttack(new Uint8Array(3), new Uint8Array(16), oracle).phase).toBe('failed');
    const never = { query: () => false, queries: 0 };
    const a = createPaddingOracleAttack(CBC_IV, new Uint8Array(16), never);
    for (let i = 0; i < 300; i++) a.step();
    expect(a.phase).toBe('failed');
    expect(a.queries).toBe(256);
    expect(a.plaintext()).toBeNull();
  });
});
