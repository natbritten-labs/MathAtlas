import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { TileTriple } from '@/components/Fermat/TheQuestion/TileTriple';
import { PowerScan } from '@/components/Fermat/TheQuestion/PowerScan';
import { CalculatorTrap } from '@/components/Fermat/TheQuestion/CalculatorTrap';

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
