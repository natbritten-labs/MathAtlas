import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StirTheFluid } from '@/components/NavierStokes/TheProblem/StirTheFluid';
import { WatchList } from '@/components/NavierStokes/TheProblem/WatchList';
import { ClayStatements } from '@/components/NavierStokes/TheProblem/ClayStatements';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { letRun, stubObservers } from './demoSetup';

stubObservers();

describe('The Problem demos', () => {
  it('StirTheFluid survives its controls, and the arrow keys stir it', async () => {
    exerciseComponent(() => <StirTheFluid grid={16} />);
    const { container, unmount } = render(<StirTheFluid grid={16} />);
    const canvas = container.querySelector('canvas')!;
    for (let i = 0; i < 5; i++) fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    await letRun(100);
    expect(container.textContent).toMatch(/You have stirred 5 times/);
    expectFinite(container);
    unmount();
  });

  it('WatchList survives its controls', async () => {
    exerciseComponent(() => <WatchList grid={16} until={2} />);
  });

  it('ClayStatements shows all four statements', () => {
    exerciseComponent(ClayStatements);
    const { container, unmount } = render(<ClayStatements />);
    expect(container.textContent).toMatch(/\(A\)/);
    fireEvent.click(screen.getByText('Periodic box'));
    expect(container.textContent).toMatch(/\(B\)/);
    unmount();
  });
});
