import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TruthTableCircuitDemo } from '@/components/HowComputersWork/DesigningCircuits/TruthTableCircuitDemo';
import { KarnaughDemo } from '@/components/HowComputersWork/DesigningCircuits/KarnaughDemo';
import { SevenSegmentDemo } from '@/components/HowComputersWork/DesigningCircuits/SevenSegmentDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Designing Circuits demos', () => {
  it('TruthTableCircuitDemo lights the AND gate of the current row', () => {
    const { container, unmount } = render(<TruthTableCircuitDemo />);
    expect(container.textContent).toMatch(/Row 101 outputs 1.*A·B̄·C/);
    fireEvent.click(screen.getByText('C = 1'));
    expect(container.textContent).toMatch(/Row 100 outputs 0/);
    exerciseDemo(container);
    unmount();
  });

  it('KarnaughDemo groups the corners across the edges', () => {
    const { container, unmount } = render(<KarnaughDemo />);
    expect(container.textContent).toMatch(/wraps round the edge/);
    expect(container.textContent).toMatch(/Y = B·C̄·D \+ B̄·D̄/);
    fireEvent.click(screen.getByText('With don’t-cares'));
    expect(container.textContent).toMatch(/takes in a don’t-care/);
    exerciseDemo(container);
    unmount();
  });

  it('SevenSegmentDemo minimises a segment and notices a wrong digit', () => {
    const { container, unmount } = render(<SevenSegmentDemo />);
    expect(container.textContent).toMatch(/Segment e lights for 0, 2, 6, 8/);
    fireEvent.click(screen.getAllByLabelText('row 1: 0')[0]);
    expect(container.textContent).toMatch(/Digit 1 no longer looks right/);
    exerciseDemo(container);
    unmount();
  });
});
