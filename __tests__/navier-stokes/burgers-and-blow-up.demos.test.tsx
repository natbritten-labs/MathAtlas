import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { Characteristics } from '@/components/NavierStokes/Burgers/Characteristics';
import { ViscosityWins } from '@/components/NavierStokes/Burgers/ViscosityWins';
import { FractalBurgers } from '@/components/NavierStokes/Burgers/FractalBurgers';
import { driveSliders, exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Burgers and Blow-Up demos', () => {
  it('Characteristics: sin x breaks at t = 1, a flat wave never does', () => {
    exerciseComponent(Characteristics);
    const { container, unmount } = render(<Characteristics />);
    const sliders = container.querySelectorAll('input[type="range"]');
    expect(container.textContent).toMatch(/1 ÷ 1 = 1/);
    fireEvent.change(sliders[3], { target: { value: '100' } });
    expect(container.textContent).toMatch(/The lines have crossed/);
    fireEvent.change(sliders[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/The wave is flat/);
    unmount();
  });

  it('ViscosityWins agrees with Cole–Hopf', () => {
    const { container, unmount } = render(<ViscosityWins />);
    expect(container.textContent).toMatch(/< 0.0001/);
    driveSliders(container);
    unmount();
  });

  it('FractalBurgers stops when it outruns its grid', async () => {
    const { container, unmount } = render(<FractalBurgers n={64} />);
    await letRun(2600);
    expect(container.textContent).toMatch(/sharper than 64 points can show/);
    expectFinite(container);
    driveSliders(container);
    unmount();
  });
});
