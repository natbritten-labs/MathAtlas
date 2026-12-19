import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SwissRollDemo } from '@/components/MachineLearning/Manifolds/SwissRollDemo';
import { TsneDemo } from '@/components/MachineLearning/Manifolds/TsneDemo';
import { IntrinsicDimensionDemo } from '@/components/MachineLearning/Manifolds/IntrinsicDimensionDemo';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { twoNN } from '@/lib/machine-learning/manifold';
import { exerciseDemo, installStubs, settle } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Manifold demos', () => {
  it('SwissRollDemo unrolls with Isomap, fails with PCA, short-circuits and disconnects', () => {
    const { container, unmount } = render(<SwissRollDemo />);
    expect(container.textContent).toMatch(/The roll comes\s+out flat: one axis follows position along the roll with correlation 0\.99/);
    fireEvent.click(screen.getByText('PCA'));
    expect(container.textContent).toMatch(/squashes the roll flat/);
    fireEvent.click(screen.getByText('Isomap'));
    fireEvent.change(sliders(container)[0], { target: { value: '30' } });
    expect(container.textContent).toMatch(/jump straight across the gap/);
    fireEvent.change(sliders(container)[0], { target: { value: '2' } });
    expect(container.textContent).toMatch(/falls into \d+ separate pieces/);
    exerciseDemo(container);
    unmount();
  });

  it('TsneDemo runs and reports on each dataset', async () => {
    const { container, unmount } = render(<TsneDemo />);
    expect(container.textContent).toMatch(/Iteration 0/);
    await settle(300);
    fireEvent.click(screen.getByText('Two cluster sizes'));
    fireEvent.click(screen.getByText('Pure noise'));
    fireEvent.click(screen.getByText('5'));
    expect(container.textContent).not.toMatch(/NaN/);
    exerciseDemo(container);
    unmount();
  });

  it('IntrinsicDimensionDemo recovers known dimensions and puts the digits near 8', () => {
    const { container, unmount } = render(<IntrinsicDimensionDemo />);
    expect(container.textContent).toMatch(/estimates (2\.[89]\d|3\.\d\d)\s+dimensions/);
    fireEvent.click(screen.getByText('Digits'));
    expect(container.textContent).toMatch(/something like a [78]\.\d-dimensional surface/);
    fireEvent.click(screen.getByText('64-D noise'));
    expect(container.textContent).toMatch(/estimates only [2-4]\d\.\d/);
    exerciseDemo(container);
    unmount();
  });

  it('the takeaway figure for the digits holds', () => {
    const d = twoNN(DIGITS.map((g) => g.pixels));
    expect(d).toBeGreaterThan(7.5);
    expect(d).toBeLessThan(8.5);
  });
});
