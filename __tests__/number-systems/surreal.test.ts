import { describe, expect, it } from 'vitest';
import { bornBy, birthday } from '@/lib/game-theory/numbers';
import { q } from '@/lib/real-analysis/rational';
import * as S from '@/lib/number-systems/surreal';

const read = (s: string) => { const r = S.readSurreal(s); if (r.error !== null) throw new Error(r.error); return r.value; };
const eq = (a: string, b: string) => expect(S.textS(read(a))).toBe(S.textS(read(b)));

describe('surreal arithmetic', () => {
  it('does ordinary algebra with ω', () => {
    eq('(w+1)(w-1)', 'w^2-1');
    eq('w*e', '1');
    eq('sqrt(w)*sqrt(w)', 'w');
    eq('sqrt(w^2+2w+1)', 'w+1');
    eq('(w^2-1)/(w-1)', 'w+1');
    eq('w/2+w/2', 'w');
    eq('(w+e)^2', 'w^2+2+e^2');
    expect(S.textS(read('w-1'))).toBe('ω − 1');
    expect(S.textS(read('sqrt(w)/3'))).toBe('(1/3)ω^{1/2}');
  });
  it('keeps the order', () => {
    const line = ['-w^2', '-w-1', '-w', '-w+1', '-w/2', '-sqrt(w)', '-1000', '-1', '-e', '0', 'e^2', 'e/2', 'e', '2e', 'sqrt(e)', '1/1000', '1-e', '1', '1+e', '1000', 'sqrt(w)', 'w/2', 'w-1000', 'w-1', 'w-e', 'w', 'w+1', '2w', 'w^2', 'w^w'].map(read);
    for (let i = 0; i < line.length; i++) for (let j = 0; j < line.length; j++) expect(Math.sign(S.compareS(line[i], line[j]))).toBe(Math.sign(i - j));
  });
  it('is a field on random elements', () => {
    const xs = ['w-1/2', '3e+2', 'w^2-w/3', '-e^2+1', 'sqrt(w)+1'].map(read);
    for (const a of xs) for (const b of xs) for (const c of xs) {
      expect(S.compareS(S.mulS(a, S.addS(b, c)), S.addS(S.mulS(a, b), S.mulS(a, c)))).toBe(0);
      expect(S.compareS(S.mulS(S.mulS(a, b), c), S.mulS(a, S.mulS(b, c)))).toBe(0);
    }
  });
  it('says when a division never ends, and gets close', () => {
    const r = S.readSurreal('1/(w+1)');
    expect(r.error === null && !r.ends).toBe(true);
    if (r.error === null) { const left = S.subS(S.whole(1), S.mulS(r.value, read('w+1'))); expect(S.compareS(left, read('e^4'))).toBeLessThan(0); }
  });
  const result = (t: string) => { const r = S.readSurreal(t); if (r.error !== null) throw new Error(r.error); return r; };
  it('goes on to the end of a quotient or root that does end', () => {
    for (const [t, want] of [['(w^6-1)/(w-1)', 'w^5+w^4+w^3+w^2+w+1'], ['(w^12-1)/(w-1)*(w-1)', 'w^12-1'], ['sqrt((w^4+w^3+w^2+w+1+e+e^2)^2)', 'w^4+w^3+w^2+w+1+e+e^2'], ['(w+1)^-1*0', '0']]) {
      expect(result(t).why, t).toBe('exact');
      eq(t, want);
    }
  });
  it('calls a sum endless only when that is certain', () => {
    expect(result('1/(w+1)').why).toBe('endless');
    expect(result('1/(1-e)').value).toHaveLength(5);
    // This one ends, but only after a hundred terms.
    expect(result('(w^100-1)/(w-1)').why).toBe('stopped');
  });
  it('does not pass off cut-off terms as exact', () => {
    const r = result('1/(1-e)*(1-e)');
    expect(r.ends).toBe(false);
    expect(S.textS(r.value)).toBe('1');
    expect(result('1/(1-e)+w').ends).toBe(false);
    expect(S.readSurreal('1/(1-e)-1/(1-e)').error).toMatch(/cut off/);
    expect(S.readSurreal('1/(1/(1-e))').error).toMatch(/endless/);
  });
  it('names the root it lacks', () => {
    expect(S.readSurreal('sqrt(2w^2)').error).toMatch(/√2 /);
    expect(S.readSurreal('sqrt(w/2)').error).toMatch(/√\(1\/2\)/);
  });
  it.each(['((w+1)^12)^12', '(((w+1)^12)^12)^12', '((((999999999^12)^12)^12)^12)^12', '(((((((((((((((((((((((((((((('])('gives up on %s quickly', (t) => {
    const from = performance.now();
    expect(S.readSurreal(t).error).toBeTruthy();
    expect(performance.now() - from).toBeLessThan(1500);
  });
  it.each(['', '(', 'w^(1+w', 'w/0', 'sqrt(-1)', 'sqrt(2)', 'x', '2^w', 'sqrt(w+1)', '1..2'])('refuses %s with a reason', (s) => { const r = S.readSurreal(s); expect(r.error).toBeTruthy(); });
});
describe('numbers from options', () => {
  it('adds and multiplies by Conway’s definitions', () => {
    for (const x of bornBy(3)) for (const y of bornBy(3)) {
      expect(S.addByDefinition(x, y)).toBe(x + y);
      expect(S.mulByDefinition(x, y)).toBe(x * y + 0);
    }
  });
  it('knows the way through the tree', () => {
    expect(S.signsOf(2.5)).toBe('+++−');
    expect(S.signsOf(-0.75)).toBe('−+−');
    for (const x of bornBy(5)) expect(S.signsOf(x)).toHaveLength(birthday(x));
  });
  it('finds sign runs of infinite numbers', () => {
    const t = (r: S.Run[]) => r.map((v) => `${v.up ? '+' : '−'}${v.count}w${v.power}`).join(' ');
    expect(t(S.runs(1, 1))).toBe('+1w1');
    expect(t(S.runs(0.5, 1))).toBe('+1w1 −1w1');
    expect(t(S.runs(1, -1))).toBe('+1w0 −1w1');
    expect(t(S.runs(0.5, -1))).toBe('+1w0 −1w1 −1w0');
    expect(t(S.runs(1, 0.5))).toBe('+1w1 −1w2');
    expect(t(S.runs(1, 2))).toBe('+1w2');
    expect(t(S.runs(2, 1))).toBe('+2w1');
    expect(t(S.runs(3, 0))).toBe('+3w0');
  });
  const card = (id: string) => S.CARDS.find((c) => c.id === id)!;
  const make = (l: string[], r: string[]) => { const b = S.born(l.map(card), r.map(card)); return b.kind === 'number' ? `${S.textS(b.value)} on ${b.day}` : b.kind; };
  it.each([
    [[], [], '0 on 0'], [['0'], [], '1 on 1'], [['0'], ['1'], '1/2 on 2'], [['n'], [], 'ω on ω'], [['0'], ['halves'], 'ω^{−1} on ω'],
    [['n'], ['w'], 'ω − 1 on ω + 1'], [['n'], ['wn'], '(1/2)ω on ω·2'], [['w'], [], 'ω + 1 on ω + 1'], [['0'], ['e'], '(1/2)ω^{−1} on ω + 1'],
    [['e'], ['halves'], '2ω^{−1} on ω + 1'], [['2'], ['w'], '3 on 3'], [['1'], ['0'], 'clash'], [['w'], ['wn'], 'clash'], [[], ['m1'], '−2 on 2'], [['half'], ['1'], '3/4 on 3'], [['e'], ['1'], '1/2 on 2'],
  ] as [string[], string[], string][])('{%s | %s} is %s', (l, r, want) => expect(make(l, r)).toBe(want));
  it('answers every choice of cards', () => {
    const n = S.CARDS.length;
    for (let i = 0; i < 1 << n; i += 7) for (let j = 0; j < 1 << n; j += 41) {
      const b = S.born(S.CARDS.filter((_, k) => (i >> k) & 1), S.CARDS.filter((_, k) => (j >> k) & 1));
      expect(b.kind).not.toBe('unknown');
    }
  });
  it('holds fractions that are born late', () => expect(S.textS(S.real(q(1, 3)))).toBe('1/3'));
});
