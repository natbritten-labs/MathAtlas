import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MachineEditorDemo } from '@/components/TheoryOfComputation/TuringMachines/MachineEditorDemo';
import { SpaceTimeDemo } from '@/components/TheoryOfComputation/TuringMachines/SpaceTimeDemo';
import { TwoTapesDemo } from '@/components/TheoryOfComputation/TuringMachines/TwoTapesDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Turing Machines demos', () => {
  it('MachineEditorDemo increments 1011 and reports parse errors', () => {
    const { container, unmount } = render(<MachineEditorDemo />);
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/1100/);
    expect(container.textContent).toMatch(/halted|accept/i);
    const rules = container.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(rules, { target: { value: 'start: a\na 0 ->' } });
    expect(container.textContent).toMatch(/line 2/i);
    fireEvent.click(screen.getByText('Palindromes'));
    fireEvent.click(screen.getByText('Run to the end'));
    exerciseDemo(container);
    unmount();
  });

  it('SpaceTimeDemo grows quadratically for palindromes', () => {
    const { container, unmount } = render(<SpaceTimeDemo />);
    expect(container.textContent).toMatch(/takes 28 steps.*n²/);
    exerciseDemo(container);
    unmount();
  });

  it('TwoTapesDemo compares linear and quadratic step counts', () => {
    const { container, unmount } = render(<TwoTapesDemo />);
    expect(container.textContent).toMatch(/one-tape machine needs 66 steps, 2\.0 times/);
    fireEvent.click(screen.getByText('Change the last letter'));
    expect(container.textContent).not.toMatch(/On this palindrome/);
    exerciseDemo(container);
    unmount();
  });
});
