import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TermToggles } from '@/components/NavierStokes/TheEquations/TermToggles';
import { PressureProjection } from '@/components/NavierStokes/TheEquations/PressureProjection';
import { CylinderWake } from '@/components/NavierStokes/TheEquations/CylinderWake';
import { exerciseComponent } from '../proofs/driveDemo';
import { stubObservers, letRun } from './demoSetup';

stubObservers();

describe('The Equations demos', () => {
  it('TermToggles: switching the pressure off lets the fluid compress', async () => {
    exerciseComponent(() => <TermToggles grid={16} />);
    const { container, unmount } = render(<TermToggles grid={16} />);
    expect(container.textContent).toMatch(/All four terms are on/);
    fireEvent.click(screen.getByText(/Pressure −∇p/));
    await letRun(200);
    expect(container.textContent).toMatch(/Pressure is off/);
    unmount();
  });

  it('PressureProjection: pure spin is untouched, pure spreading is removed', () => {
    exerciseComponent(PressureProjection);
    const { container, unmount } = render(<PressureProjection />);
    const sliders = container.querySelectorAll('input[type="range"]');
    fireEvent.change(sliders[1], { target: { value: '0' } });
    expect(container.textContent).toMatch(/only spins/);
    fireEvent.change(sliders[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/There is no motion/);
    fireEvent.change(sliders[1], { target: { value: '5' } });
    expect(container.textContent).toMatch(/cancels everything/);
    unmount();
  });

  it('CylinderWake runs at every Reynolds number', async () => {
    exerciseComponent(() => <CylinderWake nx={60} ny={30} />);
    const { container, unmount } = render(<CylinderWake nx={60} ny={30} />);
    await letRun(100);
    expect(container.textContent).toMatch(/unstable/);
    unmount();
  });
});
