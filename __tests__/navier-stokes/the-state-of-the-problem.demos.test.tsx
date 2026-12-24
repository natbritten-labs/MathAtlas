import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusBoard } from '@/components/NavierStokes/StateOfTheProblem/StatusBoard';
import { ClaimMatrix } from '@/components/NavierStokes/StateOfTheProblem/ClaimMatrix';
import { ForcingLoophole } from '@/components/NavierStokes/StateOfTheProblem/ForcingLoophole';
import { exerciseComponent } from '../proofs/driveDemo';
import { stubObservers } from './demoSetup';

stubObservers();

describe('The State of the Problem demos', () => {
  it('StatusBoard filters the record', () => {
    exerciseComponent(StatusBoard);
    const { container, unmount } = render(<StatusBoard />);
    expect(container.textContent).toMatch(/2 of them, if they stand, each settle Clay statements/);
    fireEvent.click(screen.getByRole('radio', { name: 'Proved and refereed' }));
    expect(container.textContent).toMatch(/settle none of the four/);
    expect(container.textContent).not.toMatch(/OpenAI/);
    unmount();
  });

  it('ClaimMatrix tells forced from unforced breakdown', () => {
    exerciseComponent(ClaimMatrix);
    const { container, unmount } = render(<ClaimMatrix />);
    expect(container.textContent).toMatch(/would settle statement \(C\)\. A smooth force is allowed/);
    fireEvent.click(screen.getByRole('radio', { name: 'None' }));
    expect(container.textContent).toMatch(/show that \(A\) is false/);
    fireEvent.click(screen.getByRole('radio', { name: 'Rough' }));
    expect(container.textContent).toMatch(/would not settle any/);
    unmount();
  });

  it('ForcingLoophole: the force outgrows every bound unless the vortex keeps its size', () => {
    exerciseComponent(ForcingLoophole);
    const { container, unmount } = render(<ForcingLoophole />);
    expect(container.textContent).toMatch(/without limit/);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[1], { target: { value: '0' } });
    expect(container.textContent).toMatch(/never shrinks/);
    unmount();
  });
});
