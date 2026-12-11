import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CoverThinning } from '@/components/Topology/Compactness/CoverThinning';
import { BolzanoWeierstrass } from '@/components/Topology/Compactness/BolzanoWeierstrass';
import { ExtremeValues } from '@/components/Topology/Compactness/ExtremeValues';
import { driveOptions, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('Compactness demos', () => {
  it('covers and thins on every space with every family', () => {
    const { container } = render(<CoverThinning />);
    driveOptions(container);
    pressButtons(container, /New random|Undo|Clear/);
    fireEvent.click(screen.getByRole('radio', { name: '(0, 1)' }));
    fireEvent.click(screen.getByRole('radio', { name: '(1/n, 1)' }));
    expect(container.textContent).toMatch(/never closes/);
    fireEvent.click(screen.getByRole('radio', { name: 'ℝ' }));
    fireEvent.click(screen.getByRole('radio', { name: '(−n, n)' }));
    expect(container.textContent).toMatch(/not bounded/);
    expectFinite(container);
  });

  it('runs bisection on every sequence at every setting', () => {
    const { container } = render(<BolzanoWeierstrass />);
    driveOptions(container);
    expectFinite(container);
  });

  it('finds extremes on every domain, with and without the jump', () => {
    const { container } = render(<ExtremeValues />);
    expect(container.textContent).toMatch(/Both extremes are attained/);
    fireEvent.click(screen.getByRole('button', { name: /off the graph/ }));
    expect(container.textContent).toMatch(/no longer continuous/);
    driveOptions(container);
    expectFinite(container);
  });
});
