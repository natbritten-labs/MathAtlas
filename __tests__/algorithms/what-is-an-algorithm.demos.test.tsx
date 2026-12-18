import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EuclidDemo } from '@/components/Algorithms/WhatIsAnAlgorithm/EuclidDemo';
import { DoublingDemo } from '@/components/Algorithms/WhatIsAnAlgorithm/DoublingDemo';
import { EuclidMapDemo } from '@/components/Algorithms/WhatIsAnAlgorithm/EuclidMapDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('What Is an Algorithm? demos', () => {
  it('EuclidDemo finds gcd(1071, 462) = 21', () => {
    const { container, unmount } = render(<EuclidDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/gcd = 21/);
    exerciseDemo(container);
    unmount();
  });

  it('DoublingDemo multiplies 37 × 45', () => {
    const { container, unmount } = render(<DoublingDemo />);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/37 × 45 = 1,665/);
    exerciseDemo(container);
    unmount();
  });

  it('EuclidMapDemo recognises a Fibonacci pair', () => {
    const { container, unmount } = render(<EuclidMapDemo />);
    expect(container.textContent).toMatch(/consecutive Fibonacci numbers/);
    exerciseDemo(container);
    unmount();
  });
});
