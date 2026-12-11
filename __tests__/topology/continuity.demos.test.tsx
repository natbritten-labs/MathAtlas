import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EpsilonDeltaGame } from '@/components/Topology/Continuity/EpsilonDeltaGame';
import { FiniteContinuity } from '@/components/Topology/Continuity/FiniteContinuity';
import { SeamMap } from '@/components/Topology/Continuity/SeamMap';
import { driveOptions, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('Continuity demos', () => {
  it('plays the ε–δ game on every function at every slider extreme', () => {
    const { container } = render(<EpsilonDeltaGame />);
    expect(container.textContent).toMatch(/No δ works here/);
    driveOptions(container);
  });

  it('checks maps between every pair of small spaces', () => {
    const { container } = render(<FiniteContinuity />);
    expect(container.textContent).toMatch(/Not continuous/);
    driveOptions(container, false);
    pressButtons(container, /↦/, 3);
    fireEvent.click(screen.getAllByRole('radio', { name: 'Discrete, 2 points' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: 'Sierpiński: {a} open' })[1]);
    fireEvent.click(screen.getByRole('button', { name: /^a ↦/ }));
    expectFinite(container);
  });

  it('tears the inverse only at the seam', () => {
    const { container } = render(<SeamMap />);
    expect(container.textContent).toMatch(/At the seam the inverse tears/);
    driveOptions(container);
    expectFinite(container);
  });
});
