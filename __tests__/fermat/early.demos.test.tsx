import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { TileTriple } from '@/components/Fermat/TheQuestion/TileTriple';
import { PowerScan } from '@/components/Fermat/TheQuestion/PowerScan';
import { CalculatorTrap } from '@/components/Fermat/TheQuestion/CalculatorTrap';
import { DescentTower } from '@/components/Fermat/InfiniteDescent/DescentTower';
import { SquareArea } from '@/components/Fermat/InfiniteDescent/SquareArea';
import { TwoSquares } from '@/components/Fermat/InfiniteDescent/TwoSquares';
import { ExponentReducer } from '@/components/Fermat/OneExponent/ExponentReducer';
import { SettledTimeline } from '@/components/Fermat/OneExponent/SettledTimeline';
import { Coverage } from '@/components/Fermat/OneExponent/Coverage';
import { EisensteinLattice } from '@/components/Fermat/Cubes/EisensteinLattice';
import { ThreeFactors } from '@/components/Fermat/Cubes/ThreeFactors';
import { EulerStep } from '@/components/Fermat/Cubes/EulerStep';
import { AuxiliaryClock } from '@/components/Fermat/Germain/AuxiliaryClock';
import { GermainTable } from '@/components/Fermat/Germain/GermainTable';
import { GrandPlan } from '@/components/Fermat/Germain/GrandPlan';

afterEach(cleanup);

describe('The Question demos', () => {
  it.each([
    ['TileTriple', TileTriple],
    ['PowerScan', PowerScan],
    ['CalculatorTrap', CalculatorTrap],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 30_000);

  it('the calculator is fooled at ten digits and not at fourteen', () => {
    render(<CalculatorTrap />);
    expect(document.body.textContent).toContain('It is fooled');
    fireEvent.change(screen.getByLabelText('Digits the calculator shows'), { target: { value: '14' } });
    expect(document.body.textContent).toContain('it is not fooled');
    expect(document.body.textContent).toContain('divided by 3, the left side leaves 0');
  });
});

describe('Infinite Descent demos', () => {
  it.each([
    ['DescentTower', DescentTower],
    ['SquareArea', SquareArea],
    ['TwoSquares', TwoSquares],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 30_000);

  it('steps down to the flaw at the base', () => {
    render(<DescentTower />);
    const down = screen.getByText('Step down') as HTMLButtonElement;
    for (let i = 0; i < 3; i++) fireEvent.click(down);
    expect(down.disabled).toBe(true);
    expect(document.body.textContent).toContain('The bottom. 1 and 4 are squares, but 1² + 4² = 17 is not');
  });

  it('explains primes that are not sums of two squares', () => {
    render(<TwoSquares />);
    const box = screen.getByLabelText('A prime p');
    fireEvent.change(box, { target: { value: '23' } });
    expect(document.body.textContent).toContain('leaves 3 when divided by 4');
    fireEvent.change(box, { target: { value: '21' } });
    expect(document.body.textContent).toContain('is not prime');
  });
});

describe('One Exponent demos', () => {
  it.each([
    ['ExponentReducer', ExponentReducer],
    ['SettledTimeline', SettledTimeline],
    ['Coverage', Coverage],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 30_000);
});

describe('Cubes demos', () => {
  it.each([
    ['EisensteinLattice', EisensteinLattice],
    ['ThreeFactors', ThreeFactors],
    ['EulerStep', EulerStep],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 30_000);

  it('Euler’s step fails for D = 11 at 4² + 11', () => {
    render(<EulerStep />);
    fireEvent.click(screen.getByText('D = 11'));
    expect(document.body.textContent).toContain('4² + 11·1² = 3³, and yet 4 + √−11 is not the cube');
  });
});

describe('Sophie Germain demos', () => {
  it.each([
    ['AuxiliaryClock', AuxiliaryClock],
    ['GermainTable', GermainTable],
    ['GrandPlan', GrandPlan],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('finds the auxiliary prime 11 for exponent 5', () => {
    render(<AuxiliaryClock />);
    expect(document.body.textContent).toContain('mod 11');
    expect(document.body.textContent).toContain('Both conditions hold');
  });
});
