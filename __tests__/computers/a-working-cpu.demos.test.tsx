import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DatapathStepperDemo } from '@/components/HowComputersWork/AWorkingCpu/DatapathStepperDemo';
import { PhasesDemo } from '@/components/HowComputersWork/AWorkingCpu/PhasesDemo';
import { ControlTableDemo } from '@/components/HowComputersWork/AWorkingCpu/ControlTableDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('A Working CPU demos', () => {
  it('DatapathStepperDemo explains each instruction it steps', () => {
    const { container, unmount } = render(<DatapathStepperDemo />);
    expect(container.textContent).toMatch(/Nothing has run yet/);
    // la is two instructions, then li, li; the fifth is the first load.
    for (let k = 0; k < 5; k++) fireEvent.click(screen.getByText('Step one instruction'));
    expect(container.textContent).toMatch(/lw t2, 0\(t0\): the ALU added the base t0 = 8192 and the offset 0 to make the address 0x2000; data memory returned 3/);
    exerciseDemo(container);
    unmount();
  });

  it('PhasesDemo walks a load through its phases', () => {
    const { container, unmount } = render(<PhasesDemo />);
    expect(container.textContent).toMatch(/instruction ← Mem\[PC\]/);
    fireEvent.click(screen.getByText('Memory'));
    expect(container.textContent).toMatch(/Data memory reads address 0x2004 and returns 41/);
    fireEvent.click(screen.getByText('Next phase'));
    expect(container.textContent).toMatch(/a0 changes from 0 to 41/);
    fireEvent.click(screen.getByText('add a0, t1, t2'));
    fireEvent.click(screen.getByText('Memory'));
    expect(container.textContent).toMatch(/does not touch data memory/);
    exerciseDemo(container);
    unmount();
  });

  it('ControlTableDemo looks up the row for each opcode', () => {
    const { container, unmount } = render(<ControlTableDemo />);
    expect(container.textContent).toMatch(/has opcode 0000011, which selects the load row/);
    fireEvent.click(screen.getAllByText('sw t1, 8(t0)')[0]);
    expect(container.textContent).toMatch(/opcode 0100011, which selects the store row/);
    exerciseDemo(container);
    unmount();
  });
});
