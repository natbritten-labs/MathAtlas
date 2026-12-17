import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BinaryCounterDemo } from '@/components/HowComputersWork/BitsAndBinary/BinaryCounterDemo';
import { TwosComplementWheelDemo } from '@/components/HowComputersWork/BitsAndBinary/TwosComplementWheelDemo';
import { Utf8Demo } from '@/components/HowComputersWork/BitsAndBinary/Utf8Demo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Bits and Binary demos', () => {
  it('BinaryCounterDemo counts, carries and wraps', () => {
    const { container, unmount } = render(<BinaryCounterDemo />);
    expect(container.textContent).toMatch(/128 \+ 32 \+ 4 \+ 1 = 165/);
    fireEvent.click(screen.getByText('+1'));
    expect(container.textContent).toMatch(/flipped 2 switches.*166/);
    fireEvent.change(container.querySelector('input[type="text"]')!, { target: { value: '0xFF' } });
    fireEvent.click(screen.getByText('+1'));
    expect(container.textContent).toMatch(/Every switch flipped back to 0/);
    exerciseDemo(container);
    unmount();
  });

  it('TwosComplementWheelDemo flags signed overflow and negates', () => {
    const { container, unmount } = render(<TwosComplementWheelDemo />);
    expect(container.textContent).toMatch(/two’s complement it is 5/);
    fireEvent.click(screen.getByText('Add 3'));
    expect(container.textContent).toMatch(/Signed overflow.*5 \+ 3 should be 8/);
    fireEvent.click(screen.getByText('Negate (invert, add one)'));
    expect(container.textContent).toMatch(/−8 has no partner/);
    exerciseDemo(container);
    unmount();
  });

  it('Utf8Demo encodes the last character byte by byte', () => {
    const { container, unmount } = render(<Utf8Demo />);
    expect(container.textContent).toMatch(/U\+1F642, which is 128578 in decimal.*needs 4 bytes/);
    fireEvent.change(container.querySelector('input[type="text"]')!, { target: { value: 'é' } });
    expect(container.textContent).toMatch(/U\+00E9.*233.*2 bytes/);
    expect(container.textContent).toMatch(/C3 = 195/);
    exerciseDemo(container);
    unmount();
  });
});
