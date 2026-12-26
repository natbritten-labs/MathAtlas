import { expect, it } from 'vitest';
import { readSurreal } from '@/lib/number-systems/surreal';
import { plainS } from '@/lib/number-systems/surreal-tree';

it('writes powers of ω and ε as superscripts', () => {
  const show = (s: string) => plainS(readSurreal(s).value!);
  expect(show('w^5+w^12/3')).toBe('ω¹²/3 + ω⁵');
  expect(show('2e^4-e+sqrt(w)/2')).toBe('√ω/2 − ε + 2ε⁴');
  expect(show('w^w')).not.toMatch(/undefined/);
});
