import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DiagonalCheckerDemo } from '@/components/TheoryOfComputation/HaltingProblem/DiagonalCheckerDemo';
import { QuineDemo } from '@/components/TheoryOfComputation/HaltingProblem/QuineDemo';
import { RecursionTheoremDemo } from '@/components/TheoryOfComputation/HaltingProblem/RecursionTheoremDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

const CHECKERS = ['Run it for a while', 'Look for a repeat', 'Read the code', 'Always “halts”', 'Always “loops”'];

describe('Halting Problem demos', () => {
  it('DiagonalCheckerDemo: every checker is wrong about D on D', () => {
    const { container, unmount } = render(<DiagonalCheckerDemo />);
    for (const c of CHECKERS) {
      fireEvent.click(screen.getByText(c));
      fireEvent.click(screen.getByText('Run D on D'));
      expect(container.textContent).toMatch(/The checker is wrong here/);
    }
    exerciseDemo(container);
    unmount();
  }, 20000);

  it('QuineDemo verifies the quine and spots the near miss', () => {
    const { container, unmount } = render(<QuineDemo />);
    expect(container.textContent).toMatch(/yesPrints itself/);
    fireEvent.click(screen.getByText('A near miss'));
    expect(container.textContent).not.toMatch(/yesPrints itself/);
    fireEvent.click(screen.getByText('With a comment'));
    expect(container.textContent).toMatch(/yesPrints itself/);
    const field = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'print "unclosed' } });
    expect(container.textContent).toMatch(/line 1/i);
    exerciseDemo(container);
    unmount();
  });

  it('RecursionTheoremDemo gives a program its own text', () => {
    const { container, unmount } = render(<RecursionTheoremDemo />);
    expect(container.textContent).toMatch(/I am 164 characters long/);
    expect(container.textContent).toMatch(/yesme = its own text/);
    fireEvent.click(screen.getByText('Defy the checker'));
    expect(container.textContent).toMatch(/yesme = its own text/);
    // A body under the length limit whose wrapped program is over it used to throw while rendering.
    const field = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: `print "${'x'.repeat(2500)}"` } });
    expect(container.textContent).toMatch(/the whole program is too long/i);
    exerciseDemo(container);
    unmount();
  }, 20000);
});
