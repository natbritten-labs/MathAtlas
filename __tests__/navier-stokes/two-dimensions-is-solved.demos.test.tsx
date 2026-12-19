import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EnstrophyFalls } from '@/components/NavierStokes/TwoDimensions/EnstrophyFalls';
import { BEST_CONSTANT, LadyzhenskayaRatio } from '@/components/NavierStokes/TwoDimensions/LadyzhenskayaRatio';
import { GuaranteeMap } from '@/components/NavierStokes/TwoDimensions/GuaranteeMap';
import { bumpIntegrals, ladyzhenskayaRatios } from '@/lib/navier-stokes/scaling';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('Two Dimensions Is Solved demos', () => {
  it('EnstrophyFalls only rises when pushed', async () => {
    exerciseComponent(() => <EnstrophyFalls grid={16} />);
    const { container, unmount } = render(<EnstrophyFalls grid={32} />);
    await letRun(200);
    expect(container.textContent).toMatch(/without a single rise/);
    fireEvent.keyDown(container.querySelector('canvas')!, { key: 'ArrowLeft' });
    await letRun(50);
    expect(container.textContent).toMatch(/Only your push/);
    expectFinite(container);
    unmount();
  });

  it('no test function beats the best constant in the plane, and the Gaussian gives 1/(2π)', () => {
    for (const shape of ['gaussian', 'ring', 'two-bumps'] as const) expect(ladyzhenskayaRatios(bumpIntegrals(shape, 0.5, 2)).form2).toBeLessThan(BEST_CONSTANT);
    expect(ladyzhenskayaRatios(bumpIntegrals('gaussian', 0.5, 2)).form2).toBeCloseTo(1 / (2 * Math.PI), 6);
    exerciseComponent(LadyzhenskayaRatio);
  });

  it('GuaranteeMap: everything is proved in 2D, a gap remains in 3D', () => {
    exerciseComponent(GuaranteeMap);
    const { container, unmount } = render(<GuaranteeMap />);
    expect(container.textContent).toMatch(/nothing is known/);
    fireEvent.click(screen.getByText('Two dimensions'));
    expect(container.textContent).toMatch(/whole map is green/);
    unmount();
  });
});
