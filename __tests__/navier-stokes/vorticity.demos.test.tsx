import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { VorticityCarried } from '@/components/NavierStokes/Vorticity/VorticityCarried';
import { VortexStretching } from '@/components/NavierStokes/Vorticity/VortexStretching';
import { GradientModel } from '@/components/NavierStokes/Vorticity/GradientModel';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Vorticity demos', () => {
  it('VorticityCarried survives its controls and keeps running', async () => {
    exerciseComponent(() => <VorticityCarried grid={16} until={2} />);
    const { container, unmount } = render(<VorticityCarried grid={16} until={2} />);
    await letRun(150);
    expectFinite(container);
    fireEvent.click(screen.getByText(/Viscosity ν/));
    expect(container.textContent).toMatch(/never rise/);
    unmount();
  });

  it('VortexStretching: no strain means no growth', () => {
    exerciseComponent(VortexStretching);
    const { container, unmount } = render(<VortexStretching />);
    const sliders = container.querySelectorAll('input[type="range"]');
    fireEvent.change(sliders[2], { target: { value: '60' } });
    expect(container.textContent).toMatch(/Burgers’ vortex, where viscosity/);
    fireEvent.change(sliders[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/the peak only falls/);
    unmount();
  });

  it('GradientModel: frozen in 2D, blow-up in 3D', () => {
    exerciseComponent(GradientModel);
    const { container, unmount } = render(<GradientModel />);
    expect(container.textContent).toMatch(/feeds on itself/);
    fireEvent.click(screen.getByText('Two dimensions'));
    expect(container.textContent).toMatch(/never changes/);
    unmount();
  });
});
