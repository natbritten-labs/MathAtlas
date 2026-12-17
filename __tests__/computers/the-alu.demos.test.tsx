import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SubtractFlagsDemo } from '@/components/HowComputersWork/TheAlu/SubtractFlagsDemo';
import { ShiftAddDemo } from '@/components/HowComputersWork/TheAlu/ShiftAddDemo';
import { AluSelectorDemo } from '@/components/HowComputersWork/TheAlu/AluSelectorDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('The ALU demos', () => {
  it('SubtractFlagsDemo flags overflow and borrows', () => {
    const { container, unmount } = render(<SubtractFlagsDemo />);
    expect(container.textContent).toMatch(/Signed overflow.*100 \+ 50 = 150.*reads −106/);
    fireEvent.click(screen.getByText('5 − 7'));
    expect(container.textContent).toMatch(/5 − 7 = −2.*a borrow/);
    fireEvent.click(screen.getByText('6 − 6'));
    expect(container.textContent).toMatch(/zero flag|Z is set/);
    exerciseDemo(container);
    unmount();
  });

  it('ShiftAddDemo multiplies 13 by 11', () => {
    const { container, unmount } = render(<ShiftAddDemo />);
    for (let k = 0; k < 4; k++) fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/Done: 13 × 11 = 143, using 3 additions/);
    exerciseDemo(container);
    unmount();
  });

  it('AluSelectorDemo keeps the chosen unit’s result', () => {
    const { container, unmount } = render(<AluSelectorDemo />);
    expect(container.textContent).toMatch(/SRA fills with 1s.*−106 becomes −14/);
    fireEvent.click(screen.getAllByText('SLTU')[0]);
    expect(container.textContent).toMatch(/SLT and SLTU disagree/);
    exerciseDemo(container);
    unmount();
  });
});
