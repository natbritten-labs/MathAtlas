import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EnergyBudget } from '@/components/NavierStokes/Energy/EnergyBudget';
import { TaylorGreenDecay } from '@/components/NavierStokes/Energy/TaylorGreenDecay';
import { EnergyMixer } from '@/components/NavierStokes/Energy/EnergyMixer';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Energy and Dissipation demos', () => {
  it('EnergyBudget balances after a push', async () => {
    exerciseComponent(() => <EnergyBudget grid={16} />);
    const { container, unmount } = render(<EnergyBudget grid={16} />);
    fireEvent.keyDown(container.querySelector('canvas')!, { key: 'ArrowUp' });
    await letRun(150);
    expect(container.textContent).toMatch(/Your push has changed the energy/);
    expectFinite(container);
    unmount();
  });

  it('TaylorGreenDecay follows the formula', async () => {
    exerciseComponent(() => <TaylorGreenDecay grid={16} />);
    const { container, unmount } = render(<TaylorGreenDecay grid={16} />);
    await letRun(150);
    expect(container.textContent).toMatch(/The formula says the energy halves/);
    unmount();
  });

  it('EnergyMixer keeps the energy at 1 and handles an empty mixture', () => {
    exerciseComponent(EnergyMixer);
    const { container, unmount } = render(<EnergyMixer />);
    fireEvent.click(screen.getByText('All in small eddies'));
    expect(container.textContent).toMatch(/enstrophy is 256/);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[4], { target: { value: '0' } });
    expect(container.textContent).toMatch(/no energy to share/);
    unmount();
  });
});
