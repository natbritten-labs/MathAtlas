import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DescriptionNumberDemo } from '@/components/TheoryOfComputation/UniversalMachines/DescriptionNumberDemo';
import { SmallUniversalDemo } from '@/components/TheoryOfComputation/UniversalMachines/SmallUniversalDemo';
import { UniversalMachineDemo } from '@/components/TheoryOfComputation/UniversalMachines/UniversalMachineDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Universal Machines demos', () => {
  it('DescriptionNumberDemo gives Turing’s 1936 number and decodes it', () => {
    const { container, unmount } = render(<DescriptionNumberDemo />);
    expect(container.textContent).toMatch(/31332531173113353111731113322531111731111335317/);
    expect(container.textContent).toMatch(/“0 1 0 1 0 1 0 1/);
    const fields = container.querySelectorAll('textarea, input[type="text"]');
    fireEvent.change(fields[fields.length - 1], { target: { value: '3133x' } });
    expect(container.textContent).not.toMatch(/NaN/);
    exerciseDemo(container);
    unmount();
  });

  it('UniversalMachineDemo runs BB(2) to the end and matches the direct run', () => {
    const { container, unmount } = render(<UniversalMachineDemo />);
    fireEvent.click(screen.getByText('To the end'));
    expect(container.textContent).toMatch(/6Simulated steps/);
    expect(container.textContent).toMatch(/yesTapes agree/);
    fireEvent.click(screen.getByText('BB(3)'));
    fireEvent.click(screen.getByText('To the end'));
    expect(container.textContent).toMatch(/yesTapes agree/);
    exerciseDemo(container);
    unmount();
  }, 20000);

  it('SmallUniversalDemo plots the records and describes each machine', () => {
    const { container, unmount } = render(<SmallUniversalDemo />);
    expect(container.textContent).toMatch(/Minsky \(1962\)/);
    fireEvent.click(screen.getByText('(2,3)'));
    expect(container.textContent).toMatch(/Smith/);
    exerciseDemo(container);
    unmount();
  });
});
