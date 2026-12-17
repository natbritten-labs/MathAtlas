import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RelaySwitchesDemo } from '@/components/HowComputersWork/SwitchesAndTransistors/RelaySwitchesDemo';
import { CmosGatesDemo } from '@/components/HowComputersWork/SwitchesAndTransistors/CmosGatesDemo';
import { CompoundGateDemo } from '@/components/HowComputersWork/SwitchesAndTransistors/CompoundGateDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Switches and Transistors demos', () => {
  it('RelaySwitchesDemo lights the lamp by tracing contacts', () => {
    const { container, unmount } = render(<RelaySwitchesDemo />);
    expect(container.textContent).toMatch(/path is broken.*AND/);
    fireEvent.click(screen.getByText('In parallel'));
    expect(container.textContent).toMatch(/through the A branch.*OR/);
    fireEvent.click(screen.getByText('Staircase'));
    expect(container.textContent).toMatch(/switches disagree/);
    exerciseDemo(container);
    unmount();
  });

  it('CmosGatesDemo pulls down a NAND and catches a broken pull-up', () => {
    const { container, unmount } = render(<CmosGatesDemo />);
    expect(container.textContent).toMatch(/pull-down conducts.*NAND uses four/);
    fireEvent.click(screen.getByText('B = 1'));
    fireEvent.click(screen.getByText('Break the pull-up'));
    expect(container.textContent).toMatch(/output is floating/);
    fireEvent.click(screen.getByText('AND'));
    expect(container.textContent).toMatch(/six/);
    exerciseDemo(container);
    unmount();
  });

  it('CompoundGateDemo counts transistors for an expression', () => {
    const { container, unmount } = render(<CompoundGateDemo />);
    expect(container.textContent).toMatch(/uses 6 transistors; separate gates .* would take 14/);
    fireEvent.change(container.querySelector('input[type="text"]')!, { target: { value: '¬(A+B)' } });
    expect(container.textContent).toMatch(/De Morgan/);
    fireEvent.change(container.querySelector('input[type="text"]')!, { target: { value: 'A+B+C+D+E+F+G' } });
    expect(container.textContent).toMatch(/7 transistors wide/);
    exerciseDemo(container);
    unmount();
  });
});
