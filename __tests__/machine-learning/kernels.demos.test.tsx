import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FeatureMapDemo } from '@/components/MachineLearning/Kernels/FeatureMapDemo';
import { KernelTrickDemo } from '@/components/MachineLearning/Kernels/KernelTrickDemo';
import { SvmDemo } from '@/components/MachineLearning/Kernels/SvmDemo';
import { contourSegments } from '@/components/MachineLearning/shared/contour';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Kernels demos', () => {
  it('contourSegments traces a circle of the right length', () => {
    const segs = contourSegments((x, y) => x * x + y * y, { x0: -2, x1: 2, y0: -2, y1: 2 }, 80, 1);
    const length = segs.reduce((s, [a, b, c, d]) => s + Math.hypot(c - a, d - b), 0);
    expect(length).toBeGreaterThan(2 * Math.PI * 0.99);
    expect(length).toBeLessThan(2 * Math.PI * 1.01);
  });

  it('FeatureMapDemo separates the centred ring with a plane', () => {
    const { container, unmount } = render(<FeatureMapDemo />);
    fireEvent.change(sliders(container)[0], { target: { value: '0.9' } });
    expect(container.textContent).toMatch(/All 90 points/);
    fireEvent.click(screen.getByText('Ring off-centre'));
    expect(container.textContent).toMatch(/best any level/);
    exerciseDemo(container);
    unmount();
  });

  it('KernelTrickDemo agrees with the explicit features and flags the sigmoid', () => {
    const { container, unmount } = render(<KernelTrickDemo />);
    expect(container.textContent).toMatch(/Smallest eigenvalue/);
    fireEvent.click(screen.getByText('tanh(a·b − 1)'));
    expect(container.textContent).toMatch(/negative eigenvalue/);
    exerciseDemo(container);
    unmount();
  });

  it('SvmDemo finds support vectors and reacts to the kernel', () => {
    const { container, unmount } = render(<SvmDemo />);
    expect(container.textContent).toMatch(/support vectors \(ringed\)/);
    fireEvent.click(screen.getByText('Ring'));
    expect(container.textContent).toMatch(/no straight line/);
    fireEvent.click(screen.getByText('Gaussian'));
    fireEvent.change(sliders(container)[1], { target: { value: '2' } });
    expect(container.textContent).toMatch(/island of its own/);
    exerciseDemo(container);
    unmount();
  });
});
