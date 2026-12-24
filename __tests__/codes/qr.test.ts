import { describe, expect, it } from 'vitest';
import { LEVELS, MAX_VERSION, blockPlan, dataCodewords, decodeQr, encodeQr, finderDamage, formatWord, interleaving, layoutOf, readFormat, sizeOf, versionFor } from '@/lib/codes/qr';
import { rsChecks } from '@/lib/codes/reed-solomon';
import { GF256 } from '@/lib/codes/gf';
import { makeRng, sample } from '@/lib/codes/random';

/**
 * Symbols drawn by an independent encoder (the npm package qrcode 1.5.4, MIT licence), used only as a
 * development-time reference. Each row is a leading 1 followed by the modules, in base 36.
 */
const REFERENCE = [
  { text: 'https://mathatlas.app', level: 'M', version: 2, mask: 5, rows: '13t4zj u6ekh yjnml yj9el yilwd u5gld 13umpr k11xc u5z2m qvqke 13xy7f z29yx yasm9 umpb6 w5ddn wjotp uuxo4 k0qog 13tahd u5loz yi7ef yigub yhzwt u4yep 13vah5' },
  { text: 'HELLO WORLD', level: 'Q', version: 1, mask: 6, rows: '2hk73 1vww1 25o4d 25s2l 25r31 1vtq9 2hny7 193i8 1plga 2657y 1gig0 24m54 2c9nj 191k8 2hm8f 1vvyv 25r2f 25qfo 25nib 1vxly 2hloi' },
  { text: '01234567', level: 'M', version: 1, mask: 2, rows: '2hlz3 1vuwx 25p3x 25qot 25qhp 1vvb5 2hny7 191xc 26d18 1cr3g 1f5i7 1aed8 1ehsg 192vg 2hmcg 1vwlh 25p9o 25qu8 25qc4 1vrxy 2hpqs' },
  { text: 'Error correction in a larger symbol, with its version information drawn twice.', level: 'H', version: 9, mask: 3, rows: '4ws2qn28znj 3prxd8xlhs1 495qh4sk1ul 497v1xuo7dp 49bcz8cqk4d 3protxx2a0x 4wwxx4hm5bz 2h0p10sumf4 2yk380qve8g 3k0onih1c19 3xa0z0ynd5y 4o2ljawoxaz 4cgaeipe2gm 2qlt7pvqaj3 350sb6qdaab 38nclxrqbgp 4fb7fiirbk8 3tv3ltrqj95 4diphjums48 2xml26pklj1 4x2r34ktbja 3nvul7n8qp4 4og49rgr7t4 3nurap90pg3 32s7z2qkmpi 3xkg8m3iuqj 2vfsp7mr7mn 4pdaozjaty6 2ro5lwpe706 4v4t8mnhecg 3c0zf2m6l2g 4e1niyechqm 3j0vvxjh3bq 3ttraj68r3v 3vtzokcx0na 37njwlcysgg 2ralyx33jl0 41yc9n3sakl 4ve10oubt99 3fff2muqimy 39416cqzsn7 4taja3pwia0 4m9c03dty5s 3eaiqv4oacs 2ne0ivqic52 2h12cq4sjrn 4wxde9xlx02 3pqranupxqr 495hb6ujbp8 49bwwlnj9vg 49feegrth4b 3pvpvp2lzui 4wu08fxwdiq' },
] as const;

const unpack = (rows: string) =>
  rows.split(' ').flatMap((r) => {
    let v = BigInt(0);
    for (const c of r) v = v * BigInt(36) + BigInt(parseInt(c, 36));
    return Array.from(v.toString(2).slice(1), Number);
  });

const damageWords = (modules: readonly number[], version: number, words: readonly number[]) => {
  const { codeword } = layoutOf(version);
  const hit = new Set(words);
  return modules.map((m, i) => (hit.has(codeword[i]) ? m ^ 1 : m));
};

describe('QR encoder', () => {
  it('matches the worked example in ISO/IEC 18004, 01234567 in a 1-M symbol', () => {
    const data = dataCodewords('01234567', 1, 'M');
    expect(data).toEqual([0x10, 0x20, 0x0c, 0x56, 0x61, 0x80, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11]);
    expect(rsChecks(GF256, data, 10)).toEqual([0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55]);
  });

  it.each(REFERENCE)('draws $text exactly as an independent encoder does', ({ text, level, version, mask, rows }) => {
    const q = encodeQr(text, { level, mask, minVersion: version })!;
    expect(q.version).toBe(version);
    expect(q.modules).toEqual(unpack(rows));
  });

  it('spaces the 32 format words at least 7 apart', () => {
    const words = LEVELS.flatMap((l) => Array.from({ length: 8 }, (_, m) => formatWord(l, m)));
    for (const a of words) for (const b of words) if (a !== b) expect((a ^ b).toString(2).replace(/0/g, '').length).toBeGreaterThanOrEqual(7);
  });

  it('fills the data area exactly in every version and level', () => {
    for (let v = 1; v <= MAX_VERSION; v++) {
      const { path, size } = layoutOf(v);
      expect(size).toBe(sizeOf(v));
      expect(new Set(path).size).toBe(path.length);
      for (const level of LEVELS) {
        const plan = blockPlan(v, level);
        expect(path.length - plan.total * 8).toBeGreaterThanOrEqual(0);
        expect(path.length - plan.total * 8).toBeLessThan(8);
        expect(plan.data.reduce((a, b) => a + b, 0)).toBe(plan.dataTotal);
        expect(interleaving(v, level)).toHaveLength(plan.total);
      }
    }
  });

  it('refuses text that does not fit in version 10', () => {
    expect(versionFor('x'.repeat(271), 'L')).toBe(10);
    expect(versionFor('x'.repeat(272), 'L')).toBeNull();
    expect(encodeQr('x'.repeat(300), { level: 'H' })).toBeNull();
  });
});

describe('QR decoder', () => {
  const texts = ['', '7', '12', '123', 'A', 'AB', 'https://mathatlas.app', 'Codes heal ✓ naïve 🙂', '$ %*+-./:', '9'.repeat(200), 'A1'.repeat(80)];
  it('reads back everything it writes, at every level and mask', () => {
    for (const text of texts) for (const level of LEVELS) for (let mask = 0; mask < 8; mask++) {
      const q = encodeQr(text, { level, mask });
      if (!q) continue;
      const r = decodeQr(q.modules);
      expect(r.ok && r.text).toBe(text);
      expect(r.format).toEqual({ level, mask, distance: 0 });
    }
  });

  it('repairs exactly the standard’s number of codewords in every version and level, and not one more', () => {
    for (let v = 1; v <= MAX_VERSION; v++) for (const level of LEVELS) {
      const q = encodeQr('HEAL', { level, minVersion: v })!;
      const plan = blockPlan(v, level);
      const first = interleaving(v, level).flatMap(({ block }, i) => (block === 0 ? [i] : []));
      const good = decodeQr(damageWords(q.modules, v, first.slice(0, plan.repairs)));
      expect(good.text).toBe('HEAL');
      expect(good.blocks[0].result.changed).toHaveLength(plan.repairs);
      const over = decodeQr(damageWords(q.modules, v, first.slice(0, plan.repairs + 1)));
      expect(over.text === 'HEAL').toBe(false);
    }
  });

  it('repairs twice as many codewords when told where they are', () => {
    const q = encodeQr('https://mathatlas.app', { level: 'M' })!;
    const plan = blockPlan(q.version, 'M');
    const words = Array.from({ length: plan.checks - plan.heldBack }, (_, i) => i);
    const bad = damageWords(q.modules, q.version, words);
    const { codeword } = layoutOf(q.version);
    const marked = new Set(codeword.flatMap((w, i) => (w >= 0 && words.includes(w) ? [i] : [])));
    expect(decodeQr(bad).ok).toBe(false);
    expect(decodeQr(bad, marked).text).toBe('https://mathatlas.app');
  });

  it('survives three wrong format bits in both copies and says so when there are more', () => {
    const q = encodeQr('HEAL', { level: 'Q' })!;
    const { formatA, formatB } = layoutOf(q.version);
    const flip = (n: number) => q.modules.map((m, i) => (formatA.indexOf(i) >= 0 && formatA.indexOf(i) < n) || (formatB.indexOf(i) >= 0 && formatB.indexOf(i) < n) ? m ^ 1 : m);
    expect(readFormat(flip(3), q.version)).toEqual({ level: 'Q', mask: q.mask, distance: 3 });
    expect(decodeQr(flip(4)).ok).toBe(false);
  });

  it('stops short of the code’s full strength for known gaps too', () => {
    const q = encodeQr('HEAL', { level: 'L' })!;
    const plan = blockPlan(q.version, 'L');
    expect(plan.heldBack).toBeGreaterThan(0);
    const { codeword } = layoutOf(q.version);
    const mark = (n: number) => new Set(codeword.flatMap((w, i) => (w >= 0 && w < n ? [i] : [])));
    expect(decodeQr(q.modules, mark(plan.checks - plan.heldBack)).ok).toBe(true);
    expect(decodeQr(q.modules, mark(plan.checks - plan.heldBack + 1)).ok).toBe(false);
  });

  it('can be led to the wrong settings by damaged format squares, with every byte intact', () => {
    const q = encodeQr('HEAL', { level: 'H', mask: 3 })!;
    const { formatA, formatB } = layoutOf(q.version);
    const other = formatWord('L', 6);
    const misled = q.modules.map((m, i) => {
      const at = formatA.includes(i) ? formatA.indexOf(i) : formatB.indexOf(i);
      return at < 0 ? m : (other >> (14 - at)) & 1;
    });
    const r = decodeQr(misled);
    expect(r.format).toEqual({ level: 'L', mask: 6, distance: 0 });
    expect(r.text).not.toBe('HEAL');
  });

  it('never throws, whatever is drawn on it', () => {
    const rng = makeRng(5);
    for (let v = 1; v <= MAX_VERSION; v++) for (let t = 0; t < 12; t++) {
      const q = encodeQr('noise', { level: LEVELS[t % 4], minVersion: v })!;
      const hit = new Set(sample(q.modules.length, Math.floor(rng() * q.modules.length), rng));
      const r = decodeQr(q.modules.map((m, i) => (hit.has(i) ? m ^ 1 : m)));
      expect(r.ok).toBe(r.text !== null);
      if (!r.ok) expect(r.problem).toBeTruthy();
    }
    expect(finderDamage(encodeQr('ok', { level: 'L' })!.modules)).toBe(0);
  });
});
