import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { CongruenceGrid } from '@/components/Fermat/Clocks/CongruenceGrid';
import { SchurColouring } from '@/components/Fermat/Clocks/SchurColouring';
import { CountsAgainstWeil } from '@/components/Fermat/Clocks/CountsAgainstWeil';
import { TwoWays } from '@/components/Fermat/FactoringFails/TwoWays';
import { LameFactors } from '@/components/Fermat/FactoringFails/LameFactors';
import { ClassNumbers } from '@/components/Fermat/FactoringFails/ClassNumbers';
import { BernoulliTable } from '@/components/Fermat/RegularPrimes/BernoulliTable';
import { RegularityTest } from '@/components/Fermat/RegularPrimes/RegularityTest';
import { IrregularShare } from '@/components/Fermat/RegularPrimes/IrregularShare';
import { LineSweep } from '@/components/Fermat/RationalPoints/LineSweep';
import { FermatCurves } from '@/components/Fermat/RationalPoints/FermatCurves';
import { GenusAndPoints } from '@/components/Fermat/RationalPoints/GenusAndPoints';

afterEach(cleanup);
const text = () => document.body.textContent ?? '';

describe('Clocks demos', () => {
  it.each([
    ['CongruenceGrid', CongruenceGrid],
    ['SchurColouring', SchurColouring],
    ['CountsAgainstWeil', CountsAgainstWeil],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('cubes on a 7-hour clock have no solution without a 0', () => {
    render(<CongruenceGrid />);
    fireEvent.click(screen.getByText('n = 3, p = 7'));
    expect(text()).toContain('No green at all');
    fireEvent.click(screen.getByText('n = 3, p = 19'));
    expect(text()).toContain('There are solutions with no 0 here');
  });

  it('the colouring game spots a sum and the last full run', () => {
    render(<SchurColouring />);
    const tap = (v: number, times: number) => {
      for (let t = 0; t < times; t++) fireEvent.click(screen.getByLabelText(new RegExp(`^Number ${v},`)));
    };
    tap(1, 1);
    tap(2, 1);
    expect(text()).toContain('1 + 1 = 2, all in one colour');
    tap(2, 1);
    tap(3, 2);
    expect(text()).not.toContain('all in one colour.');
    tap(4, 1);
    expect(text()).toContain('that is the most anyone can do');
  });
});

describe('Factoring demos', () => {
  it.each([
    ['TwoWays', TwoWays],
    ['LameFactors', LameFactors],
    ['ClassNumbers', ClassNumbers],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('6 factors two ways and Lamé’s product ends in a whole number', () => {
    render(<TwoWays />);
    expect(text()).toContain('breaks into unsplittable pieces in 2 ways');
    cleanup();
    render(<LameFactors />);
    fireEvent.change(screen.getByLabelText('Factors multiplied'), { target: { value: '5' } });
    expect(text()).toContain('275 = 3⁵ + 2⁵');
  });
});

describe('Regular Primes demos', () => {
  it.each([
    ['BernoulliTable', BernoulliTable],
    ['RegularityTest', RegularityTest],
    ['IrregularShare', IrregularShare],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('finds 37 in B32 and calls 23 regular', () => {
    render(<BernoulliTable />);
    expect(text()).toContain('7709321041217');
    expect(text()).toContain('37 and 683 divide the numerator');
    cleanup();
    render(<RegularityTest />);
    expect(text()).toContain('37 is the smallest irregular prime');
    fireEvent.click(screen.getByText('23'));
    expect(text()).toContain('So 23 is regular');
    fireEvent.change(screen.getByLabelText('An odd prime p up to 6000'), { target: { value: '91' } });
    expect(text()).toContain('91 is not an odd prime');
  });

  it('runs the count to the end', async () => {
    render(<IrregularShare />);
    fireEvent.change(screen.getByLabelText('Test every odd prime up to'), { target: { value: '500' } });
    for (let i = 0; i < 100 && !text().includes('odd primes are irregular'); i++) await act(() => new Promise((r) => setTimeout(r, 20)));
    // 26 of the 94 odd primes below 500 are irregular (OEIS A000928).
    expect(text()).toMatch(/Up to 500, \d+ of 94 odd primes are irregular/);
  });
});

describe('Rational Points demos', () => {
  it.each([
    ['LineSweep', LineSweep],
    ['FermatCurves', FermatCurves],
    ['GenusAndPoints', GenusAndPoints],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('slopes 0 and ±1 are called flat, not Pythagorean', () => {
    render(<LineSweep />);
    expect(text()).toContain('gives a Pythagorean triple with hypotenuse 5');
    fireEvent.change(screen.getByLabelText('Slope: rise s'), { target: { value: '2' } });
    expect(text()).toContain('only the flat triple');
    fireEvent.change(screen.getByLabelText('Slope: rise s'), { target: { value: '-2' } });
    expect(text()).toContain('the point (0, −1)');
  });

  it('the points vanish after n = 2', () => {
    render(<FermatCurves />);
    expect(text()).toContain('The circle collects');
    fireEvent.change(screen.getByLabelText('Exponent n'), { target: { value: '3' } });
    expect(text()).toContain('the points are gone');
  });
});
