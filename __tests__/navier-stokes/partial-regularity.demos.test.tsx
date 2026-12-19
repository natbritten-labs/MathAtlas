import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ParabolicBoxes } from '@/components/NavierStokes/PartialRegularity/ParabolicBoxes';
import { BkmTest } from '@/components/NavierStokes/PartialRegularity/BkmTest';
import { LocalTest } from '@/components/NavierStokes/PartialRegularity/LocalTest';
import { driveOptions, exerciseComponent } from '../proofs/driveDemo';
import { stubObservers } from './demoSetup';

stubObservers();

describe('Partial Regularity demos', () => {
  it('ParabolicBoxes rules out persistence and allows a point', () => {
    const { container, unmount } = render(<ParabolicBoxes />);
    driveOptions(container, false);
    fireEvent.click(screen.getByText('One point'));
    expect(container.textContent).toMatch(/allowed by the theorem/);
    fireEvent.click(screen.getByText('A point that lasts'));
    expect(container.textContent).toMatch(/cannot persist/);
    unmount();
  });

  it('BkmTest: β < 1 is excluded, β ≥ 1 is not', () => {
    const { container, unmount } = render(<BkmTest grid={16} />);
    expect(container.textContent).toMatch(/cannot be a real breakdown/);
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '20' } });
    expect(container.textContent).toMatch(/the criterion allows it/);
    unmount();
    exerciseComponent(() => <BkmTest grid={16} />);
  });

  it('LocalTest: slow concentration eventually passes', () => {
    exerciseComponent(LocalTest);
    const { container, unmount } = render(<LocalTest />);
    const sliders = container.querySelectorAll('input[type="range"]');
    fireEvent.change(sliders[1], { target: { value: '12' } });
    expect(container.textContent).toMatch(/proved smooth/);
    fireEvent.change(sliders[0], { target: { value: '10' } });
    expect(container.textContent).toMatch(/at every size/);
    unmount();
  });
});
