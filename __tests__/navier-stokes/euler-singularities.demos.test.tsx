import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FlatEuler } from '@/components/NavierStokes/Euler/FlatEuler';
import { StretchVersusCarry } from '@/components/NavierStokes/Euler/StretchVersusCarry';
import { HouLuoRace } from '@/components/NavierStokes/Euler/HouLuoRace';
import { driveSliders, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Euler Singularities demos', () => {
  it('FlatEuler outruns a coarse grid with its vorticity unchanged', async () => {
    const { container, unmount } = render(<FlatEuler grid={32} />);
    await letRun(3200);
    expect(container.textContent).toMatch(/finer than a 32 × 32 grid can show/);
    expect(container.textContent).toMatch(/largest vorticity on the grid is still (2|1\.9)/);
    fireEvent.click(screen.getByText('Perfect eddies'));
    expect(container.textContent).toMatch(/nothing changes/);
    expectFinite(container);
    unmount();
  });

  it('StretchVersusCarry predicts the CLM blow-up and stands still at a = 1', async () => {
    const { container, unmount } = render(<StretchVersusCarry n={64} />);
    await letRun(3200);
    expect(container.textContent).toMatch(/becomes infinite at t = 2,/);
    driveSliders(container);
    const sliders = container.querySelectorAll('input[type="range"]');
    fireEvent.change(sliders[0], { target: { value: '10' } });
    fireEvent.change(sliders[1], { target: { value: '0' } });
    expect(container.textContent).toMatch(/exact standstill/);
    expectFinite(container);
    unmount();
  });

  it('HouLuoRace estimates a blow-up time when its grid gives out', async () => {
    const { container, unmount } = render(<HouLuoRace grid={128} />);
    await letRun(4500);
    expect(container.textContent).toMatch(/128 points gave out at t = 1/);
    expectFinite(container);
    unmount();
  });
});
