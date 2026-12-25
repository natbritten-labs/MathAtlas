import { describe, expect, it } from 'vitest';
import { Reals } from '@/lib/schanuel/ball';
import { ballOf, readNumber } from '@/lib/schanuel/evaluate';
import { askAbout, runMachine } from '@/lib/schanuel/machine';
import { normalise, value } from '@/lib/schanuel/tower';
import { zeroTest } from '@/lib/schanuel/zero';

const ask = (s: string) => zeroTest(readNumber(s));
const n = (s: string) => normalise(readNumber(s));
/** Exactly 1, but the rewriting rules do not see it. */
const HIDDEN = '(log(3+2*sqrt(2))-2*log(1+sqrt(2))+1)';

describe('a claim of zero is always a proof', () => {
  it('takes the right branch of a logarithm next to the cut', () => {
    // The typed angle is larger than π by about 8 · 10^−23.
    const s = 'log(exp(i*3.1415926535897932384627))-i*3.1415926535897932384627';
    expect(ask(s).answer).toBe('not zero');
    expect(ask(`${s}+2*i*pi`).answer).toBe('zero');
    for (const k of ['7', '-7', '1', '-1']) expect(ask(`log(e^(${k}*i*pi))-i*pi`).answer, k).toBe('zero');
    expect(ask('log(e^(i*e^i))-i*e^i').answer).toBe('zero');
  });
  it('counts the turns of a very large angle', () => {
    expect(ask('log(exp(i*10^20))-i*10^20').answer).toBe('not zero');
    expect(ask('log(exp(i*10^20))-i*10^20+i*2*pi*15915494309189533577').answer).toBe('zero');
  });
  it('never divides by a number that may be 0', () => {
    for (const s of [`log(${HIDDEN})/log(${HIDDEN})-1`, `0/log(${HIDDEN})`, '1/0', '0/0', '(pi-pi)/(pi-pi)', '0*(1/0)', '1/(sqrt(2)*sqrt(3)-sqrt(6))']) expect(ask(s).answer, s).toBe('gave up');
  });
  it('never calls two equal numbers different', () => {
    for (const s of [`${HIDDEN}-1`, 'sqrt(3+2*sqrt(2))-1-sqrt(2)', 'log(2+sqrt(3))+log(2-sqrt(3))']) expect(ask(s).answer, s).toBe('gave up');
    expect(askAbout(n(`${HIDDEN}-1`)).kind).toBe('unknown');
    expect(runMachine([n('log(1+sqrt(2))'), n('log(3+2*sqrt(2))')]).settled).toBe(false);
  });
  it('sees that a tiny number is not 0', () => {
    for (const s of ['10^(-300)', 'e^(-10^10)', 'e^(-e^9)', 'e^(e^(-300))-1']) expect(ask(s).answer, s).toBe('not zero');
    expect(ask('sqrt(0)').answer).toBe('zero');
    expect(ask('e^(10^10)-e^(10^10)').answer).toBe('zero');
  });
  it('refuses a tower of powers at once', () => {
    const before = performance.now();
    for (const s of ['((9/7)^5000)^5000', '(9^5000)^5000', '((1+e)^300)^5']) expect(() => n(s), s).toThrow(/too large|too many/);
    expect(performance.now() - before).toBeLessThan(2000);
  });
  it('agrees with plain interval arithmetic on random formulas', () => {
    let seed = 7;
    const random = (k: number) => (seed = (seed * 48271) % 2147483647) % k;
    const LEAVES = ['1', '2', '3', '6', '1/2', '5/3', 'pi', 'e', 'i', 'sqrt(2)', 'sqrt(3)', 'sqrt(6)', 'log(2)', 'log(12)', '(-1)', '(-2)'];
    const grow = (d: number): string => {
      if (!d || !random(5)) return LEAVES[random(LEAVES.length)];
      const [a, b] = [grow(d - 1), grow(d - 1)];
      return [`(${a}+${b})`, `(${a}-${b})`, `(${a}*${b})`, `(${a}/${b})`, `exp(${a})`, `log(${a})`, `(${a})^(${b})`, `sqrt(${a})`][random(8)];
    };
    const R = Reals.forDigits(80);
    let compared = 0;
    for (let k = 0; k < 6000; k++) {
      const s = grow(4);
      try {
        const e = readNumber(s);
        const [exact, plain] = [value(R, normalise(e)), ballOf(R, e)];
        expect(R.cTouchesZero(R.csub(exact, plain)), s).toBe(true);
        compared++;
      } catch (x) {
        // A formula may be turned down, but only with a reason of the page's own.
        if (x instanceof RangeError || x instanceof TypeError || (x instanceof Error && x.name === 'AssertionError')) throw x;
      }
    }
    expect(compared).toBeGreaterThan(1500);
  });
});
