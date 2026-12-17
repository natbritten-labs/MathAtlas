import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HalfFullAdderDemo } from '@/components/HowComputersWork/AddingWithGates/HalfFullAdderDemo';
import { RippleCarryDemo } from '@/components/HowComputersWork/AddingWithGates/RippleCarryDemo';
import { LookaheadDemo } from '@/components/HowComputersWork/AddingWithGates/LookaheadDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Adding with Gates demos', () => {
  it('HalfFullAdderDemo adds three ones', () => {
    const { container, unmount } = render(<HalfFullAdderDemo />);
    expect(container.textContent).toMatch(/1 \+ 1 \+ 1 = 3, which is 11 in binary/);
    fireEvent.click(screen.getByText('Half adder'));
    expect(container.textContent).toMatch(/1 \+ 1 = 2, which is 10/);
    exerciseDemo(container);
    unmount();
  });

  it('RippleCarryDemo settles and reports glitches', async () => {
    const { container, unmount } = render(<RippleCarryDemo />);
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '10' } });
    await settleUntil(container, /Settled after 7 gate delays/);
    expect(container.textContent).toMatch(/Settled after 7 gate delays: 7 \+ 1 = 8.*S1, S2 changed more than once/);
    exerciseDemo(container);
    unmount();
  });

  it('LookaheadDemo compares delays at 32 bits', () => {
    const { container, unmount } = render(<LookaheadDemo />);
    expect(container.textContent).toMatch(/At 32 bits the ripple adder takes 64 gate delays/);
    // Both increments are for the same doubling (16 to 32 bits), not ripple's next one.
    expect(container.textContent).toMatch(/Doubling the width from 16 to 32 bits adds 32 delays to ripple but only 2 to lookahead/);
    fireEvent.click(screen.getByText('Gate count'));
    expect(container.textContent).toMatch(/uses 160 gates/);
    exerciseDemo(container);
    unmount();
  });
});
