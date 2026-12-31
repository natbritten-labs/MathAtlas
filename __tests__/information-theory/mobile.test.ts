import { describe, expect, it } from 'vitest';
import { encodeStream, kraftSum } from '@/lib/information-theory/huffman';
import { balance, centreOfArea, codeMessage, decode, hangMobile, plainLetters, type Hung, type MessageCode, type Mobile } from '@/lib/information-theory/mobile';
import { bitsOf, describeMessage, JANE_EYRE, OPENING, READY } from '@/components/InformationTheory/Room/words';

/** Repeatable random numbers */
function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
const spell = (weights: number[]) => weights.map((w, i) => String.fromCharCode(65 + i).repeat(w)).join('');

/** The fewest bits any code tree can give, found by trying every way of joining pairs */
function fewest(weights: number[]): number {
  if (weights.length === 1) return 0;
  let least = Infinity;
  for (let i = 0; i < weights.length; i++) for (let j = i + 1; j < weights.length; j++) {
    const pair = weights[i] + weights[j];
    least = Math.min(least, pair + fewest([...weights.filter((_, k) => k !== i && k !== j), pair]));
  }
  return least;
}

const SAMPLES = [JANE_EYRE, 'hello world', 'mississippi', 'abcdefghijklmnop', 'aab', 'ab', 'aaaaaaaaaaaaaaaaaab', 'The quick brown fox jumps over the lazy dog'];

describe('the code of a message', () => {
  it('agrees with a search through every tree, for small alphabets', () => {
    const roll = dice(7);
    for (let n = 0; n < 60; n++) {
      // Small weights, so that ties are common
      const weights = Array.from({ length: 2 + Math.floor(roll() * 5) }, () => 1 + Math.floor(roll() * (n % 2 ? 4 : 30)));
      expect(bitsOf(codeMessage(spell(weights))!)).toBe(fewest(weights));
    }
  });

  it('agrees with worked examples', () => {
    // Cormen, Leiserson, Rivest and Stein: 45, 13, 12, 16, 9, 5 take 224
    expect(bitsOf(codeMessage(spell([45, 13, 12, 16, 9, 5]))!)).toBe(224);
    // Fibonacci numbers give the longest codes
    const { codes } = codeMessage(spell([1, 1, 2, 3, 5]))!;
    expect(Object.values(codes).map((c) => c.length).sort()).toEqual([1, 2, 3, 4, 4]);
  });

  it.each(SAMPLES)('is full, can be read back, and keeps to Shannon’s limits: %s', (text) => {
    const m = codeMessage(text)!;
    const codes = Object.values(m.codes);
    expect(kraftSum(codes.map((c) => c.length))).toBe(1);
    for (const a of codes) for (const b of codes) if (a !== b) expect(b.startsWith(a)).toBe(false);
    // Entropy once more, by another road: log of the total, less the mean log of the counts
    const n = m.letters.length;
    const floor = Math.log2(n) - m.counts.reduce((s, c) => s + c.prob * Math.log2(c.prob), 0) / n;
    expect(m.floor).toBeCloseTo(floor, 10);
    expect(m.average).toBeGreaterThanOrEqual(floor - 1e-12);
    expect(m.average).toBeLessThan(floor + 1);
    expect(m.average).toBeCloseTo(bitsOf(m) / n, 12);
    expect(m.average).toBeLessThanOrEqual(m.equal);
    expect(decode(encodeStream([...m.letters], m.codes), m.root)).toBe(m.letters);
  });

  it('copes with one letter, equal letters, and none', () => {
    const one = codeMessage('zzzz')!;
    expect([one.average, one.floor, one.joins.length, one.codes.Z]).toEqual([1, 0, 0, '0']);
    expect(decode(encodeStream([...one.letters], one.codes), one.root)).toBe('ZZZZ');
    const alike = codeMessage(READY[2].text)!;
    expect(new Set(Object.values(alike.codes).map((c) => c.length))).toEqual(new Set([4]));
    expect([alike.average, alike.floor, alike.equal]).toEqual([4, 4, 4]);
    for (const empty of ['', ' 123 …', '\u0416']) expect(codeMessage(empty)).toBeNull();
    expect(plainLetters('<b>Élan & co.</b>')).toBe('BELANCOB');
  });
});

/** The size of a plain plate, 1.1 times as tall as it is wide */
const plate = (m: MessageCode) => (s: string) => {
  const area = m.counts.find((c) => c.symbol === s)!.prob / m.letters.length;
  const tall = Math.sqrt((area * 1.1) / 0.78);
  return { half: tall / 2.2, tall };
};

type Point = [number, number, number];
/** Points all over every rod, wire and plate, with each turned to an angle of its own */
function solid(mobile: Mobile, size: ReturnType<typeof plate>, turn: (p: Hung) => number) {
  const place = new Map<Hung, { at: Point; yaw: number }>();
  const parts: { points: Point[]; ties: Hung[] }[] = [];
  const span = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);
  for (const p of mobile.pieces) {
    let at: Point = [0, 0, 0];
    if (p.parent) {
      const { at: o, yaw } = place.get(p.parent)!;
      const arm = p.side * p.parent.arms![p.side < 0 ? 0 : 1];
      const end: Point = [o[0] + arm * Math.cos(yaw), o[1] - p.parent.bow, o[2] - arm * Math.sin(yaw)];
      parts.push({ points: span(12).map((t) => [o[0] + (end[0] - o[0]) * t, o[1] - p.parent!.bow * t * t, o[2] + (end[2] - o[2]) * t]), ties: [p.parent, p] });
      at = [end[0], end[1] - p.wire, end[2]];
      parts.push({ points: span(12).map((t) => [end[0], end[1] - p.wire * t, end[2]]), ties: [p.parent, p] });
    }
    const yaw = turn(p);
    place.set(p, { at, yaw });
    if (p.node.symbol === undefined) continue;
    const { half, tall } = size(p.node.symbol);
    parts.push({ points: span(6).flatMap((u) => span(6).map((v): Point => [at[0] + (2 * u - 1) * half * Math.cos(yaw), at[1] - v * tall, at[2] - (2 * u - 1) * half * Math.sin(yaw)])), ties: [p] });
  }
  return parts;
}

describe('the mobile', () => {
  it.each(SAMPLES)('balances every rod: %s', (text) => {
    const m = codeMessage(text)!;
    for (const aspect of [2.2, 0.8]) {
      const mobile = hangMobile(m.root, plate(m), aspect);
      const weight = (p: Hung): number => (p.children ? weight(p.children[0]) + weight(p.children[1]) : m.counts.find((c) => c.symbol === p.node.symbol)!.prob);
      const rods = mobile.pieces.filter((p) => p.children);
      expect(rods).toHaveLength(m.counts.length - 1);
      for (const rod of rods) {
        const [left, right] = rod.children!.map(weight);
        expect(rod.arms![0] * left).toBeCloseTo(rod.arms![1] * right, 10);
      }
      // As many rods above a plate as its code has digits, and on the sides that the code says
      for (const p of mobile.pieces) if (!p.children) {
        let way = '';
        for (let q: Hung = p; q.parent; q = q.parent) way = (q.side < 0 ? '0' : '1') + way;
        expect(way).toBe(m.codes[p.node.symbol!]);
      }
    }
  });

  it.each(SAMPLES)('has room for every piece to turn right round: %s', (text) => {
    const m = codeMessage(text)!;
    const roll = dice(11);
    for (const aspect of [2.2, 0.8]) {
      const mobile = hangMobile(m.root, plate(m), aspect);
      for (let n = 0; n < 12; n++) {
        // Some with every rod in one plane, where neighbours come closest, and the rest anyhow
        const parts = solid(mobile, plate(m), () => (n < 4 ? Math.round(roll()) * Math.PI : roll() * 2 * Math.PI));
        let near = Infinity;
        for (let i = 0; i < parts.length; i++) for (let j = 0; j < i; j++) {
          if (parts[i].ties.some((t) => parts[j].ties.includes(t))) continue;
          for (const a of parts[i].points) for (const b of parts[j].points) near = Math.min(near, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
        }
        expect(Math.sqrt(near)).toBeGreaterThan(0.025);
        for (const { points } of parts) for (const [x, y, z] of points) {
          expect(Math.hypot(x, z) <= mobile.reach + 1e-9 && -y <= mobile.drop + 1e-9).toBe(true);
        }
      }
    }
  });

  it('puts the point of balance nearer the heavier side', () => {
    expect(balance(1, 3, 8)).toEqual([6, 2]);
  });

  it('finds the area and the middle of a shape', () => {
    const { area, x, y } = centreOfArea([[1, 1], [5, 1], [1, 4]]);
    expect([area, x, y]).toEqual([6, expect.closeTo(7 / 3), expect.closeTo(2)]);
  });
});

describe('the words', () => {
  it('say what the text and its code really are', () => {
    const m = codeMessage(JANE_EYRE)!;
    const said = OPENING.map(([, words]) => words).join(' ');
    expect(m.counts).toHaveLength(26);
    const count = (s: string) => m.counts.find((c) => c.symbol === s)!.prob;
    expect(Math.max(...m.counts.map((c) => c.prob))).toBe(count('E'));
    expect(said).toContain(`${count('E')} of the ${m.letters.length} letters`);
    expect(said).toContain(`E takes only ${m.codes.E.length} steps. The rare Z takes ${m.codes.Z.length}`);
    expect(said).toContain(`${m.average.toFixed(2)} bits a letter on average, where codes of equal length need ${m.equal}`);
    expect(said).toContain(`under ${m.floor.toFixed(2)} bits`);
  });

  it('describe a visitor’s message', () => {
    expect(describeMessage(codeMessage('hello world')!)).toBe('Your message: 10 letters in 27 bits. Codes of equal length would take 30.');
  });
});
