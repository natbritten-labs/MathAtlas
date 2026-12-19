import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ManyWeakSolutions } from '@/components/NavierStokes/NonUniqueness/ManyWeakSolutions';
import { OscillationsMakeStress } from '@/components/NavierStokes/NonUniqueness/OscillationsMakeStress';
import { LeavingTheStart } from '@/components/NavierStokes/NonUniqueness/LeavingTheStart';
import { exerciseComponent } from '../proofs/driveDemo';
import { stubObservers } from './demoSetup';

stubObservers();

describe('Non-Uniqueness demos', () => {
  it('ManyWeakSolutions: every middle value passes, only the fan makes no energy', () => {
    exerciseComponent(ManyWeakSolutions);
    const { container, unmount } = render(<ManyWeakSolutions />);
    for (const v of ['-30', '-10', '0', '7', '30']) {
      fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: v } });
      expect(container.textContent).toMatch(/≈ 0/);
      expect(container.textContent).toMatch(/\+\d/);
    }
    fireEvent.click(screen.getByText('The fan'));
    expect(container.textContent).toMatch(/makes no energy/);
    unmount();
  });

  it('OscillationsMakeStress shrinks its error', () => {
    exerciseComponent(OscillationsMakeStress);
    const { container, unmount } = render(<OscillationsMakeStress />);
    expect(container.textContent).toMatch(/Four stages shrink the error/);
    expect(container.textContent).toMatch(/is the target stress/);
    unmount();
  });

  it('LeavingTheStart follows both equations', () => {
    exerciseComponent(LeavingTheStart);
    const { container, unmount } = render(<LeavingTheStart />);
    expect(container.textContent).toMatch(/never moves/);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[1], { target: { value: '1' } });
    expect(container.textContent).toMatch(/leaves at once and reaches 8.99/);
    fireEvent.click(screen.getByText(/y³/));
    expect(container.textContent).toMatch(/reaches a tenth/);
    unmount();
  });
});
