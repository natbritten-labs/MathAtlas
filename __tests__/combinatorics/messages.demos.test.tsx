import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ChoiceTree } from '@/components/Combinatorics/Principles/ChoiceTree';
import { RoundTable } from '@/components/Combinatorics/Principles/RoundTable';
import { DistinctSums } from '@/components/Combinatorics/Extremes/DistinctSums';
import { StarsAndBarsDemo } from '@/components/Combinatorics/Identities/StarsAndBarsDemo';
import { CoinChangeDemo } from '@/components/Combinatorics/GeneratingFunctions/CoinChangeDemo';
import { CauchyCircle } from '@/components/Combinatorics/Recurrences/CauchyCircle';
import { OfficerPuzzle } from '@/components/Combinatorics/Latin/OfficerPuzzle';
import { EulerTotientDemo } from '@/components/Combinatorics/InclusionExclusion/EulerTotientDemo';
import { installBrowser } from './browser';

beforeAll(installBrowser);
afterEach(cleanup);

const text = () => document.body.textContent ?? '';
const radios = () => Array.from(document.querySelectorAll<HTMLElement>('input[type="radio"], [role="radio"]'));
const allSliders = (end: 'min' | 'max') => {
  const count = document.querySelectorAll('input[type="range"]').length;
  for (let i = 0; i < count; i++) {
    const slider = document.querySelectorAll<HTMLInputElement>('input[type="range"]')[i];
    fireEvent.change(slider, { target: { value: slider[end] } });
  }
};

/** What the demos say, at the settings where a sentence is most likely to stop being true. */
describe('the live explanations at the ends of their controls', () => {
  it('multiplies when every choice leaves the same number, and adds when it does not', () => {
    render(<ChoiceTree />);
    expect(text()).toContain('4 × 3 × 3 = 36');
    fireEvent.click(radios()[1]);
    expect(text()).toContain('4 + 4 + 4 + 6 = 18');
  });

  it('divides seatings by turns, and by mirror images as well', () => {
    render(<RoundTable />);
    allSliders('max');
    expect(text()).toContain('5,040 ÷ 7 = 720');
    fireEvent.click(radios()[2]);
    allSliders('max');
    expect(text()).toContain('5,040 ÷ 14 = 360');
    allSliders('min');
    expect(text()).toContain('6 ÷ 6 = 1');
  });

  it('knows the smallest sets with different sums', () => {
    render(<DistinctSums />);
    fireEvent.click(radios()[6]);
    expect(text()).toContain('161 is the smallest possible largest number for a set of 9');
  });

  it('names everybody who goes without', () => {
    render(<StarsAndBarsDemo />);
    allSliders('max');
    expect(text()).toContain('Ben, Cleo, Dev, Eve and Finn');
  });

  it('makes no change in one way and a dollar in 242', () => {
    render(<CoinChangeDemo />);
    allSliders('max');
    expect(text()).toContain('121 + 121 = 242');
    allSliders('min');
    expect(text()).toContain('too large for 0');
  });

  it('reads the first coefficient of the exponential as a plain 1', () => {
    render(<CauchyCircle />);
    fireEvent.click(radios()[2]);
    allSliders('min');
    expect(text()).not.toContain('1/1.');
    expect(text()).toContain('At n = 0');
  });

  it('never claims a solution of the thirty-six officers', () => {
    render(<OfficerPuzzle />);
    expect(text()).toContain('only 5 repeats');
    fireEvent.click(radios()[4]);
    expect(text()).toContain('Ten ranks, ten regiments, and no repeat anywhere');
  });

  it('sieves 360 down to 96 and a prime down to all but itself', () => {
    render(<EulerTotientDemo />);
    allSliders('max');
    expect(text()).toContain('φ(360) = 96');
    allSliders('min');
    expect(text()).toContain('φ(2) = 1');
    expect(screen.queryByText(/NaN/)).toBeNull();
  });
});
