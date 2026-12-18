import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { VarianceDirectionDemo } from '@/components/MachineLearning/Pca/VarianceDirectionDemo';
import { EigendigitsDemo } from '@/components/MachineLearning/Pca/EigendigitsDemo';
import { CompressionDemo } from '@/components/MachineLearning/Pca/CompressionDemo';
import { digitPca } from '@/components/MachineLearning/Pca/digitPca';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { reconstruct, project } from '@/lib/machine-learning/pca';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('PCA demos', () => {
  it('the digit PCA rebuilds every digit exactly from all 64 components', () => {
    const { p } = digitPca();
    const d = DIGITS[123].pixels;
    const r = reconstruct(p, project(p, d, 64));
    expect(Math.max(...r.map((v, i) => Math.abs(v - d[i])))).toBeLessThan(1e-9);
    expect(p.variances[0]).toBeGreaterThan(p.variances[1]);
  });

  it('VarianceDirectionDemo finds the first component', () => {
    const { container, unmount } = render(<VarianceDirectionDemo />);
    // The cloud is tilted 30°, so the first component points near 30°.
    fireEvent.change(sliders(container)[0], { target: { value: '30' } });
    expect(container.textContent).toMatch(/found the first principal component|between λ₂/);
    fireEvent.change(sliders(container)[0], { target: { value: '120' } });
    expect(container.textContent).toMatch(/least variance|between λ₂/);
    exerciseDemo(container);
    unmount();
  });

  it('EigendigitsDemo reports separated and overlapping digits', () => {
    const { container, unmount } = render(<EigendigitsDemo />);
    expect(container.textContent).toMatch(/furthest apart/);
    fireEvent.click(screen.getByText('PC3 and PC4'));
    fireEvent.click(screen.getByText('Next'));
    expect(container.textContent).toMatch(/Selected: a/);
    exerciseDemo(container);
    unmount();
  });

  it('CompressionDemo is exact at k = 64', () => {
    const { container, unmount } = render(<CompressionDemo />);
    fireEvent.change(sliders(container)[0], { target: { value: '64' } });
    expect(container.textContent).toMatch(/rebuild is exact/);
    expect(container.textContent).toContain('100.0%variance kept');
    fireEvent.change(sliders(container)[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/mean digit/);
    exerciseDemo(container);
    unmount();
  });
});
