import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SeriesToTransform } from '@/components/Fourier/Transform/SeriesToTransform';
import { TransformPairs } from '@/components/Fourier/Transform/TransformPairs';
import { TransformRules } from '@/components/Fourier/Transform/TransformRules';
import { exerciseDemo, expectFinite } from './driveDemo';

afterEach(cleanup);

const slider = (name: string, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value } });
/** The number shown in a DemoStat, found by its label. */
const stat = (label: RegExp) => {
  const el = screen.getByText(label);
  return Number(el.previousElementSibling?.textContent?.replace('−', '-'));
};

describe('The Fourier Transform demos', () => {
  it('series to transform: coefficients land on the curve for every period', () => {
    const { container } = render(<SeriesToTransform />);
    exerciseDemo(container);
    for (const name of ['Box', 'Gaussian', 'Two-sided exponential']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      for (const T of [1, 5, 40]) {
        slider('period T', T);
        expect(stat(/largest \|T·cₙ − F\(ωₙ\)\|/)).toBeLessThan(0.02);
      }
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Box' }));
    slider('period T', 1);
    expect(container.textContent).toMatch(/copies overlap/);
    slider('period T', 30);
    expect(container.textContent).toMatch(/fill in/);
  });

  it('transform pairs match their closed forms at every width', () => {
    const { container } = render(<TransformPairs />);
    exerciseDemo(container);
    for (const name of ['Box ↔ sinc', 'Gaussian ↔ Gaussian', 'Exponential ↔ Lorentzian', 'Triangle ↔ sinc²', 'One-sided decay ↔ 1/(1 + iωτ)']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      for (const w of [0.2, 1, 3]) {
        slider('width in time (a, σ or τ)', w);
        expect(stat(/largest gap, computed vs closed form/), `${name} ${w}`).toBeLessThan(0.05);
      }
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Gaussian ↔ Gaussian' }));
    slider('width in time (a, σ or τ)', 2);
    expect(container.textContent).toMatch(/width 1\/σ = 0\.50/);
    expectFinite(container);
  });

  it('the rules predict the computed transforms', () => {
    const { container } = render(<TransformRules />);
    exerciseDemo(container);
    for (const name of ['Shift f(t − t₀)', 'Modulate f(t)·cos ω₀t', 'Scale f(at)']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      expect(stat(/largest gap, computed vs predicted/), name).toBeLessThan(1e-3);
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Shift f(t − t₀)' }));
    expect(container.textContent).toMatch(/does not move at all/);
  });
});
