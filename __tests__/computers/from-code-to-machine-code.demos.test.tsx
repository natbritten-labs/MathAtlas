import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ParseTreeDemo } from '@/components/HowComputersWork/FromCodeToMachineCode/ParseTreeDemo';
import { CodegenDemo } from '@/components/HowComputersWork/FromCodeToMachineCode/CodegenDemo';
import { CompileRunDemo } from '@/components/HowComputersWork/FromCodeToMachineCode/CompileRunDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('From Code to Machine Code demos', () => {
  it('ParseTreeDemo draws the tree and folds constant subtrees', () => {
    const { container, unmount } = render(<ParseTreeDemo />);
    expect(container.textContent).toMatch(/nodes, \d+ levels deep/);
    fireEvent.click(screen.getAllByLabelText('operator *')[0]);
    expect(container.textContent).toMatch(/its value is known before the program runs: 6/);
    fireEvent.click(screen.getAllByLabelText('leaf x')[0]);
    expect(container.textContent).toMatch(/x lives in s1/);
    fireEvent.change(screen.getByLabelText(/^Program/), {
      target: { value: 'x = (1 + ;' },
    });
    expect(container.textContent).toMatch(/Line 1, column 10: expected a number/);
    exerciseDemo(container);
    unmount();
  });

  it('CodegenDemo maps a statement to its instructions', () => {
    const { container, unmount } = render(<CodegenDemo />);
    fireEvent.click(screen.getByText('Sum 1 to 10'));
    expect(container.textContent).toMatch(/total = total \+ i; became 4 instructions/);
    fireEvent.click(screen.getAllByText('while (i <= 10) {')[0]);
    expect(container.textContent).toMatch(/opposite test \(blt/);
    exerciseDemo(container);
    unmount();
  });

  it('CompileRunDemo agrees with the interpreter and measures the optimiser', () => {
    const { container, unmount } = render(<CompileRunDemo />);
    expect(container.textContent).toMatch(/printed 604800, 604680, the same as the interpreter/);
    expect(container.textContent).toMatch(/fewer instructions ran/);
    fireEvent.click(screen.getByText('Collatz steps'));
    expect(container.textContent).toMatch(/printed 111/);
    fireEvent.change(screen.getByLabelText('Program'), {
      target: { value: 'x = 0;\nwhile (1) { x = x + 1; }' },
    });
    fireEvent.click(screen.getByText('Compile and run'));
    expect(container.textContent).toMatch(/Still running after 100,000 instructions/);
    exerciseDemo(container);
    unmount();
  });
});
