import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MultiplyRaceDemo } from '@/components/Algorithms/FastMultiplication/MultiplyRaceDemo';
import { RootsOfUnityDemo } from '@/components/Algorithms/FastMultiplication/RootsOfUnityDemo';
import { ButterflyDemo } from '@/components/Algorithms/FastMultiplication/ButterflyDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Fast Multiplication and the FFT demos', () => {
  it('MultiplyRaceDemo: all three products agree with BigInt', () => {
    const { container, unmount } = render(<MultiplyRaceDemo />);
    expect(container.textContent).toMatch(/256-digit numbers: long multiplication needs 65,536 digit products, Karatsuba 6,561/);
    expect(container.textContent).toMatch(/All three products agree with BigInt/);
    fireEvent.click(screen.getByText('Your own numbers'));
    expect(container.textContent).toMatch(/All three products agree with BigInt/);
    exerciseDemo(container);
    unmount();
  });

  it('RootsOfUnityDemo multiplies through values', () => {
    const { container, unmount } = render(<RootsOfUnityDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/4 \+ 8x \+ 11x² \+ 0?/);
    expect(container.textContent).toMatch(/matches multiplying out term by term/);
    expect(container.textContent).toMatch(/FFT gives the same values\?yes|yes/);
    fireEvent.click(screen.getByText('Square every root'));
    expect(container.textContent).toMatch(/Squaring the 8 roots of unity gives only 4 different points/);
    exerciseDemo(container);
    unmount();
  });

  it('ButterflyDemo matches the library FFT', () => {
    const { container, unmount } = render(<ButterflyDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/3 stages of 4 butterflies, 12 in all/);
    expect(container.textContent).toMatch(/matches the library FFT exactly/);
    fireEvent.click(screen.getByText('16 inputs'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/4 stages of 8 butterflies, 32 in all/);
    exerciseDemo(container);
    unmount();
  });
});
