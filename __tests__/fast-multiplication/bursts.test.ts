import { describe, expect, it } from 'vitest';
import { answerOf, burst, costOf, countSparks, formulaOf, gather, routeOf, RULES } from '@/lib/fast-multiplication/bursts';
import { lot, PACE, reach, SHAPES, sparkAt } from '@/lib/fast-multiplication/flowers';
import { FLOOR, RECORDS } from '@/lib/fast-multiplication/records';
import { runScheme } from '@/lib/fast-multiplication/run';
import { applyScheme, isCorrect, multiply, nest, STRASSEN } from '@/lib/fast-multiplication/scheme';
import { ADDITIONS, additionWords, checkWords, OPENING, routeWords, shareWords } from '@/components/FastMultiplication/Room/words';

const { ordinary, strassen, laderman } = RULES;
const whole = (n: number, salt: number) => Float64Array.from({ length: n * n }, (_, i) => Math.floor(lot(i, salt) * 199) - 99);

describe('counting the sparks', () => {
  it('finds 8, 64, … and 7, 49, … by going through every star', () => {
    expect(countSparks(ordinary, 5)).toEqual([1, 8, 64, 512, 4096, 32768]);
    expect(countSparks(strassen, 5)).toEqual([1, 7, 49, 343, 2401, 16807]);
    expect(countSparks(laderman, 3)).toEqual([1, 23, 529, 12167]);
  });
  it('agrees with the multiplications that really running the scheme takes', () => {
    for (const rule of [ordinary, strassen, laderman]) for (let depth = 1; depth <= rule.deepest; depth++) {
      const n = rule.side ** depth;
      const { tally } = runScheme(rule.scheme, n, whole(n, 1), whole(n, 2));
      expect(countSparks(rule, depth)[depth]).toBe(tally.mul);
      expect(costOf(rule, depth)).toMatchObject({ rows: n, mul: tally.mul, add: tally.add });
      const plain = runScheme(null, n, whole(n, 1), whole(n, 2)).tally;
      expect(costOf(rule, depth).plain).toEqual(plain);
    }
  });
  it('saves an eighth at every burst', () => {
    for (let depth = 1; depth <= 10; depth++) expect(costOf(strassen, depth).mul / costOf(ordinary, depth).mul).toBeCloseTo((7 / 8) ** depth, 12);
    expect([costOf(strassen, 10).mul, costOf(ordinary, 10).mul]).toEqual([282475249, 1073741824]);
  });
  it('gives every spark its own route', () => {
    const routes = new Set(Array.from({ length: 2401 }, (_, i) => routeOf(strassen, 4, i).join()));
    expect(routes.size).toBe(2401);
    expect(routeOf(strassen, 3, 0 * 49 + 5 * 7 + 6)).toEqual([0, 5, 6]);
  });
});

describe('putting the sparks together', () => {
  it('multiplies whole-number tables exactly, as rows by columns do', () => {
    for (const rule of [ordinary, strassen, laderman]) for (let depth = 1; depth <= Math.min(4, rule.deepest); depth++) for (let salt = 10; salt < 13; salt++) {
      const n = rule.side ** depth;
      const [a, b] = [whole(n, salt), whole(n, salt + 50)];
      const sparks = burst(rule, depth, a, b);
      expect(sparks.length).toBe(countSparks(rule, depth)[depth]);
      expect(Array.from(gather(rule, depth, sparks), (x) => x + 0)).toEqual(multiply(n, n, n, Array.from(a), Array.from(b)).map((x) => x + 0));
    }
  });
  it('makes the same products, in the same order, as the scheme nested in itself', () => {
    const twice = nest(STRASSEN, STRASSEN);
    expect(isCorrect(twice)).toBe(true);
    const [a, b] = [whole(4, 3), whole(4, 4)];
    expect(Array.from(burst(strassen, 2, a, b), (x) => x + 0)).toEqual(applyScheme(twice, Array.from(a), Array.from(b)).products.map((x) => x + 0));
  });
  it('fails when one sign of the scheme is wrong', () => {
    const w = STRASSEN.w.map((r) => [...r]);
    w[4][0] = 1;
    const broken = { ...strassen, scheme: { ...STRASSEN, w } };
    const [a, b] = [whole(4, 3), whole(4, 4)];
    expect(Array.from(gather(broken, 2, burst(broken, 2, a, b)))).not.toEqual(multiply(4, 4, 4, Array.from(a), Array.from(b)));
  });
});

describe('the formulas on the screen', () => {
  /** Read a sum such as A₁₁ − A₂₂ back into numbers, with its own reader */
  const read = (text: string, names: RegExp, size: number, at: (m: RegExpMatchArray) => number) => {
    const out = new Array<number>(size).fill(0);
    for (const m of text.matchAll(names)) out[at(m)] += m[1].includes('−') ? -1 : 1;
    return out;
  };
  const low = (s: string) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(s);
  it('say what the schemes say', () => {
    for (const rule of [ordinary, strassen, laderman]) {
      const { side, scheme } = rule;
      scheme.u.forEach((u, k) => {
        const [left, right] = formulaOf(rule, k).split(' × ');
        const at = (m: RegExpMatchArray) => (low(m[2]) - 1) * side + low(m[3]) - 1;
        expect(read(left, /(−? ?)A(.)(.)/g, side * side, at)).toEqual(u);
        expect(read(right, /(−? ?)B(.)(.)/g, side * side, at)).toEqual(scheme.v[k]);
      });
      for (let c = 0; c < side * side; c++) expect(read(answerOf(rule, c), /(−? ?)(\d+)/g, rule.products, (m) => Number(m[2]) - 1)).toEqual(scheme.w.map((w) => w[c]));
    }
  });
  it('write Strassen’s way as his lesson does', () => {
    expect(formulaOf(strassen, 0)).toBe('(A₁₁ + A₂₂) × (B₁₁ + B₂₂)');
    expect([0, 1, 2, 3].map((c) => answerOf(strassen, c))).toEqual(['1 + 4 − 5 + 7', '3 + 5', '2 + 4', '1 − 2 + 3 + 6']);
    expect(routeWords(strassen, 2, 8)).toEqual(['Burst 1, product 2:  (A₂₁ + A₂₂) × B₁₁', 'Burst 2, product 2:  (A₂₁ + A₂₂) × B₁₁']);
  });
});

describe('the words', () => {
  const all = OPENING.map(([, s]) => s).join(' ');
  it('agree with the records, and say how settled they are', () => {
    expect(RECORDS[0]).toMatchObject({ who: 'Volker Strassen', date: '1969' });
    expect(RECORDS[RECORDS.length - 1].omega).toBe(9 / 4);
    expect(FLOOR).toMatchObject({ who: 'OpenAI', date: '24 November 2026', standing: 'lean-rechecked' });
    expect(all).toContain('In November 2026 OpenAI claimed that about 4.76');
    expect(all).toContain('re-checked, but not yet refereed');
    expect(all).toContain('32,768 sparks on the left and 16,807');
  });
  it('count additions truly: cut to single numbers, Strassen’s way saves only from 1,024 rows', () => {
    const total = (depth: number) => { const { mul, add, plain } = costOf(strassen, depth); return mul + add - plain.mul - plain.add; };
    for (let d = 1; d <= 9; d++) expect(total(d)).toBeGreaterThan(0);
    for (let d = 10; d <= 20; d++) expect(total(d)).toBeLessThan(0);
    expect(ADDITIONS.strassen).toContain('1,024');
    for (let d = 1; d <= 3; d++) { const { mul, add, plain } = costOf(laderman, d); expect(mul + add).toBeGreaterThan(plain.mul + plain.add); }
    expect(additionWords(strassen, 5)).toBe('With additions: 111,505 steps against 64,512');
    expect(shareWords(strassen, 5)).toContain('51%');
    expect(checkWords(1023, 1024, -5)).toMatch(/^Only 1,023/);
  });
  it('leave time to read every line', () => {
    OPENING.slice(0, -1).forEach(([at, line], i) => expect(line.split(' ').length / (OPENING[i + 1][0] - at)).toBeLessThan(5.4));
  });
});

describe('the flowers', () => {
  it('have one direction for each product, and keep the sparks apart', () => {
    for (const rule of Object.values(RULES)) expect(SHAPES[rule.id].ways.length).toBe(rule.products);
    const shell = { shape: SHAPES.strassen, depth: 3, size: 1, spin: 0.2, salt: 5 };
    const places = Array.from({ length: 343 }, (_, i) => sparkAt(shell, routeOf(strassen, 3, i), 30));
    let least = Infinity;
    places.forEach((p, i) => places.slice(0, i).forEach((q) => { least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1])); }));
    expect(least).toBeGreaterThan(0.005);
    expect(Math.max(...places.map((p) => Math.hypot(...p)))).toBeLessThan(2);
  });
  it('all start at the middle, and each burst is smaller than the last', () => {
    const shell = { shape: SHAPES.ordinary, depth: 5, size: 1, spin: 0, salt: 5 };
    expect(Math.hypot(...sparkAt(shell, routeOf(ordinary, 5, 12345), 0))).toBe(0);
    for (let l = 2; l <= 5; l++) expect(reach(shell, l)).toBeLessThan(reach(shell, l - 1));
    expect(PACE.step * (1 - PACE.unrest / 2)).toBeGreaterThan(1);
  });
});
