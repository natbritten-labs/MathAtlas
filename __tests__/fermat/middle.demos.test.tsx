import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { CongruenceGrid } from '@/components/Fermat/Clocks/CongruenceGrid';
import { SchurColouring } from '@/components/Fermat/Clocks/SchurColouring';
import { CountsAgainstWeil } from '@/components/Fermat/Clocks/CountsAgainstWeil';
import { TwoWays } from '@/components/Fermat/FactoringFails/TwoWays';
import { LameFactors } from '@/components/Fermat/FactoringFails/LameFactors';
import { ClassNumbers } from '@/components/Fermat/FactoringFails/ClassNumbers';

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
