import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CircuitBuilderDemo } from '@/components/HowComputersWork/LogicGates/CircuitBuilderDemo';
import { NandChallengeDemo } from '@/components/HowComputersWork/LogicGates/NandChallengeDemo';
import { MuxDecoderDemo } from '@/components/HowComputersWork/LogicGates/MuxDecoderDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Logic Gates demos', () => {
  it('CircuitBuilderDemo names the function its truth table computes', () => {
    const { container, unmount } = render(<CircuitBuilderDemo />);
    expect(container.textContent).toMatch(/computes exclusive or/);
    fireEvent.click(screen.getByText('Majority of three'));
    expect(container.textContent).toMatch(/majority/);
    fireEvent.click(screen.getByText('Start from scratch'));
    expect(container.textContent).toMatch(/nothing wired into it shows X/);
    exerciseDemo(container);
    unmount();
  });

  it('NandChallengeDemo checks rows live and loads a solution', () => {
    const { container, unmount } = render(<NandChallengeDemo />);
    expect(container.textContent).toMatch(/Place NAND gates/);
    fireEvent.click(screen.getByText('Show a way'));
    expect(container.textContent).toMatch(/Every row matches.*2 NANDs: as few as/);
    fireEvent.click(screen.getByText('XOR'));
    fireEvent.click(screen.getByText('Show a way'));
    expect(container.textContent).toMatch(/4 NANDs: as few as/);
    exerciseDemo(container);
    unmount();
  });

  it('MuxDecoderDemo routes the selected input', () => {
    const { container, unmount } = render(<MuxDecoderDemo />);
    expect(container.textContent).toMatch(/output copies I1 = 1/);
    fireEvent.click(screen.getByText('2-to-4 decoder'));
    expect(container.textContent).toMatch(/output D1 alone is lit/);
    exerciseDemo(container);
    unmount();
  });
});
