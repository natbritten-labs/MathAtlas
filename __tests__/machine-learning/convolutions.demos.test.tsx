import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FilterDemo } from '@/components/MachineLearning/Convolutions/FilterDemo';
import { EquivarianceDemo } from '@/components/MachineLearning/Convolutions/EquivarianceDemo';
import { TinyCnnDemo } from '@/components/MachineLearning/Convolutions/TinyCnnDemo';
import { exerciseDemo, installStubs, settle } from './demoHelpers';

beforeAll(installStubs);

describe('Convolutions and Equivariance demos', () => {
  it('FilterDemo shows the products and lets kernels be edited', () => {
    const { container, unmount } = render(<FilterDemo />);
    expect(container.textContent).toMatch(/vertical edges/);
    fireEvent.click(screen.getByLabelText(/Kernel weight 5/));
    expect(container.textContent).toMatch(/Your own kernel/);
    fireEvent.keyDown(screen.getByLabelText(/arrow keys move the selected pixel/), { key: 'ArrowRight' });
    expect(container.textContent).toMatch(/at \(8, 7\)/);
    exerciseDemo(container);
    unmount();
  });

  it('EquivarianceDemo: convolution commutes with shifts, a dense layer does not', () => {
    const { container, unmount } = render(<EquivarianceDemo />);
    expect(container.textContent).toMatch(/match exactly \(relative difference 0\)/);
    fireEvent.click(screen.getByText(/Dense layer/));
    expect(container.textContent).toMatch(/changes the\s+output completely: relative difference (0\.[3-9]|1\.)/);
    exerciseDemo(container);
    unmount();
  });

  it('TinyCnnDemo trains and reports accuracy', async () => {
    const { container, unmount } = render(<TinyCnnDemo />);
    await settle(800);
    expect(container.textContent).toMatch(/test accuracy/);
    fireEvent.click(screen.getByText('Dense network'));
    await settle(300);
    expect(container.textContent).toMatch(/Dense network|just begun|dense network/);
    exerciseDemo(container);
    unmount();
  });
});
