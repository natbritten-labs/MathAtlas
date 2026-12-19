import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { TruncatedFlows } from '@/components/NavierStokes/WeakSolutions/TruncatedFlows';
import { WeakFormTester } from '@/components/NavierStokes/WeakSolutions/WeakFormTester';
import { VanishingViscosity } from '@/components/NavierStokes/WeakSolutions/VanishingViscosity';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Weak Solutions demos', () => {
  it('TruncatedFlows runs three truncations side by side', async () => {
    const { container, unmount } = render(<TruncatedFlows sizes={[8, 16, 32]} until={2} />);
    await letRun(900);
    expect(container.textContent).toMatch(/away from the finest/);
    expectFinite(container);
    unmount();
  });

  it('WeakFormTester passes only the average speed', () => {
    exerciseComponent(WeakFormTester);
    const { container, unmount } = render(<WeakFormTester />);
    const slider = (i: number, value: string) => fireEvent.change(container.querySelectorAll('input[type="range"]')[i], { target: { value } });
    expect(container.textContent).toMatch(/not a weak solution/);
    slider(2, '4');
    expect(container.textContent).toMatch(/it is a weak solution/);
    slider(3, '-30');
    expect(container.textContent).toMatch(/does not touch the jump/);
    unmount();
  });

  it('VanishingViscosity: the loss survives only after the shock', () => {
    exerciseComponent(VanishingViscosity);
    const { container, unmount } = render(<VanishingViscosity />);
    expect(container.textContent).toMatch(/not to zero/);
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '5' } });
    expect(container.textContent).toMatch(/has not yet broken/);
    unmount();
  });
});
