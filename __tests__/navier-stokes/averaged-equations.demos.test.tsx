import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { DyadicCascade } from '@/components/NavierStokes/Averaged/DyadicCascade';
import { SameEnergyDifferentFate } from '@/components/NavierStokes/Averaged/SameEnergyDifferentFate';
import { FrictionThreshold } from '@/components/NavierStokes/Averaged/FrictionThreshold';
import { driveOptions, driveSliders, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Averaged Equations demos', () => {
  it('DyadicCascade sends energy through every scale', async () => {
    const { container, unmount } = render(<DyadicCascade shells={12} pace={3} />);
    await letRun(1500);
    expect(container.textContent).toMatch(/Energy ran down all 12 scales/);
    expectFinite(container);
    driveSliders(container);
    unmount();
  });

  it('SameEnergyDifferentFate: A collapses, pure B does not', async () => {
    const { container, unmount } = render(<SameEnergyDifferentFate pace={6} />);
    await letRun(1800);
    expect(container.textContent).toMatch(/Wiring B never did/);
    expect(container.textContent).toMatch(/< 0.01%/);
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '0' } });
    await letRun(1500);
    expect(container.textContent).toMatch(/your wiring B, which is 0% Obukhov, followed/);
    driveOptions(container);
    unmount();
  });

  it('FrictionThreshold finishes its sweep', async () => {
    const { container, unmount } = render(<FrictionThreshold lengths={[12]} />);
    await letRun(1200);
    expect(container.textContent).toMatch(/energy got through for α up to about 0\.\d\d/);
    expectFinite(container);
    driveSliders(container);
    unmount();
  });
});
