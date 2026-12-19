import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ScalingSymmetry } from '@/components/NavierStokes/Scaling/ScalingSymmetry';
import { CriticalityCalculator } from '@/components/NavierStokes/Scaling/CriticalityCalculator';
import { ConcentrationGame } from '@/components/NavierStokes/Scaling/ConcentrationGame';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Scaling and Criticality demos', () => {
  it('ScalingSymmetry: the right speed and clock agree, a wrong one does not', async () => {
    exerciseComponent(() => <ScalingSymmetry grid={16} until={0.5} />);
    const { container, unmount } = render(<ScalingSymmetry grid={32} until={0.5} />);
    await letRun(400);
    expect(container.textContent).toMatch(/agree to rounding error|limit of this grid/);
    fireEvent.click(screen.getByText('4 × as fast'));
    await letRun(400);
    expect(container.textContent).toMatch(/twice the original/);
    expectFinite(container);
    unmount();
  });

  it('CriticalityCalculator: energy is critical in 2D and supercritical in 3D', () => {
    exerciseComponent(CriticalityCalculator);
    const { container, unmount } = render(<CriticalityCalculator />);
    expect(container.textContent).toMatch(/In 3D, the energy ½∫\|u\|² is supercritical/);
    fireEvent.click(screen.getByText('Two dimensions'));
    expect(container.textContent).toMatch(/In 2D, the energy ½∫\|u\|² is critical/);
    unmount();
  });

  it('ConcentrationGame: the Reynolds number is flat in 2D', () => {
    exerciseComponent(ConcentrationGame);
    const { container, unmount } = render(<ConcentrationGame />);
    fireEvent.click(screen.getByText('Two dimensions'));
    expect(container.textContent).toMatch(/stays at 5 at every size/);
    unmount();
  });
});
