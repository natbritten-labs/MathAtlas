import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ShellCascade } from '@/components/NavierStokes/Turbulence/ShellCascade';
import { FlatTurbulence } from '@/components/NavierStokes/Turbulence/FlatTurbulence';
import { SmallestEddies } from '@/components/NavierStokes/Turbulence/SmallestEddies';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Turbulence demos', () => {
  it('ShellCascade runs at every viscosity and reports a slope', async () => {
    exerciseComponent(() => <ShellCascade stepsPerTick={2} />);
    const { container, unmount } = render(<ShellCascade stepsPerTick={400} />);
    await letRun(1500);
    expectFinite(container);
    expect(container.textContent).toMatch(/Averages|spectrum falls/);
    unmount();
  });

  it('FlatTurbulence runs without NaN', async () => {
    exerciseComponent(() => <FlatTurbulence grid={32} />);
    const { container, unmount } = render(<FlatTurbulence grid={32} />);
    await letRun(200);
    expect(container.textContent).toMatch(/larger than the stripes/);
    unmount();
  });

  it('SmallestEddies: honey is not turbulent, an airliner’s air is', () => {
    exerciseComponent(SmallestEddies);
    const { container, unmount } = render(<SmallestEddies />);
    fireEvent.click(screen.getByText('Honey'));
    expect(container.textContent).toMatch(/too low for turbulence/);
    fireEvent.click(screen.getByText('Airliner'));
    expect(container.textContent).toMatch(/engineers model the small eddies/);
    unmount();
  });
});
