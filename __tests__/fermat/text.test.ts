import { describe, expect, it } from 'vitest';
import { ordinal, powerName } from '@/lib/fermat/text';

describe('ordinals', () => {
  it('end in st, nd, rd or th as English does', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 43, 100, 101, 111, 112, 113, 122].map(ordinal)).toEqual([
      '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '43rd', '100th', '101st', '111th', '112th', '113th', '122nd',
    ]);
  });

  it('squares and cubes keep their own names', () => {
    expect([2, 3, 5, 23].map(powerName)).toEqual(['square', 'cube', '5th power', '23rd power']);
  });
});
