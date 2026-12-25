import { describe, expect, it } from 'vitest';
import { algInv, algMul, algAdd, algRoot, algKey, A1, AI, algRat } from '@/lib/schanuel/algebraic';
import { Reals } from '@/lib/schanuel/ball';
import { ballOf, readNumber } from '@/lib/schanuel/evaluate';
import { rat } from '@/lib/schanuel/rational';
import { isZero, normalise, numText, value } from '@/lib/schanuel/tower';

const form = (s: string) => normalise(readNumber(s));
const text = (s: string) => numText(form(s));

describe('numbers with square roots', () => {
  it('inverts exactly', () => {
    const x = algAdd(algAdd(algRoot(rat(2)), algMul(AI, algRoot(rat(3)))), algRat(rat(5, 7)));
    expect(algKey(algMul(x, algInv(x)))).toBe(algKey(A1));
  });
});

describe('normal forms', () => {
  it('knows the classical identities', () => {
    for (const s of [
      'e^(i*pi)+1', 'log(6)-log(2)-log(3)', 'exp(1+sqrt(2))-e*exp(sqrt(2))', '(e+pi)^2-e^2-2*e*pi-pi^2',
      'exp(log(5))-5', 'log(exp(pi))-pi', '(-1)^(-i)-e^pi', 'sqrt(2)^sqrt(2)^2-4^(sqrt(2)/sqrt(2)*1)/1*sqrt(2)^sqrt(2)^2/4',
      '(sqrt(2)^sqrt(2))^sqrt(2)-2', 'sqrt(8)-2*sqrt(2)', 'log(-2)-log(2)-i*pi', 'i^i-exp(-pi/2)', 'exp(3*log(pi))-pi^3',
      'exp(i*pi/6)-sqrt(3)/2-i/2', '2^(1/2)-sqrt(2)', 'log(sqrt(2))-log(2)/2', 'log(i*e)-1-i*pi/2', '1/(1+sqrt(2))-sqrt(2)+1', 'log(1/8)+3*log(2)',
    ]) expect(isZero(form(s)), s).toBe(true);
  });
  it('writes numbers the way people do', () => {
    expect(text('2^sqrt(2)')).toBe('2^(√2)');
    expect(text('pi^e')).toBe('π^(e)');
    expect(text('exp(2)')).toBe('e^(2)');
    expect(text('exp(exp(1))')).toBe('e^(e)');
    expect(text('i*pi')).toBe('iπ');
    expect(text('log(log(2))')).toBe('log (log 2)');
    expect(text('log(log(log(2)))')).toBe('iπ + log (−log (log 2))');
  });
  it('agrees with direct evaluation, computed without rewriting', () => {
    const R = Reals.forDigits(60);
    for (const s of ['log(log(2))', 'pi^e-e^pi', '(1+i)*exp(i)', 'log(pi+1)*log(-3)', 'sqrt(pi)*exp(1/3)', '(e+pi)^3/(2*pi)', 'exp(-pi*sqrt(163))', 'log(-e^5)', '(-8)^sqrt(2)', 'log(exp(20*i))', '(1-sqrt(5))/2*log(1+sqrt(2))', 'log(log(2))^2', 'exp(sqrt(2)*pi*i)*2^i']) {
      const [a, b] = [value(R, form(s)), ballOf(R, readNumber(s))];
      expect(R.cTouchesZero(R.csub(a, b)), s).toBe(true);
      expect(a.re.r < BigInt(1) << BigInt(80), s).toBe(true);
    }
  });
  it('turns down what it cannot do exactly, with a reason', () => {
    for (const s of ['2^(1/3)', 'exp(i*pi/5)', '1/(e+pi)', 'log(1+i)', 'sin(1)', 'log(0)', '1/0', '1/(pi-pi)', '(e+pi)^900', 'x+1', '', '2^99999999', 'log(1000003*1000033*1000037)'])
      expect(() => form(s), s).toThrow(/\w+/);
  });
});
