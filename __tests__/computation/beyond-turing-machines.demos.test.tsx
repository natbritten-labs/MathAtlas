import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HierarchyDemo } from '@/components/TheoryOfComputation/BeyondTuring/HierarchyDemo';
import { PriorityDemo } from '@/components/TheoryOfComputation/BeyondTuring/PriorityDemo';
import { ZenoDemo } from '@/components/TheoryOfComputation/BeyondTuring/ZenoDemo';
import { exerciseDemo, expectFinite, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Beyond Turing Machines demos', () => {
  it('HierarchyDemo places Goldbach at Π₁ and its negation at Σ₁', async () => {
    const { container, unmount } = render(<HierarchyDemo />);
    expect(container.textContent).toMatch(/Π₁/);
    fireEvent.click(screen.getByText('Negate it'));
    expect(container.textContent).toMatch(/Σ₁/);
    fireEvent.click(screen.getByText('Negate it'));
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: slider.min } });
    fireEvent.click(screen.getByText('Run the bounded check'));
    await settleUntil(container, /Run the bounded check/);
    expectFinite(container);
    exerciseDemo(container);
    unmount();
  });

  it('PriorityDemo settles with injuries', () => {
    const { container, unmount } = render(<PriorityDemo />);
    fireEvent.click(screen.getByText('Next stage'));
    fireEvent.click(screen.getByText('Run until settled'));
    expect(container.textContent).toMatch(/Settled at stage \d+ with [1-9]\d* injur/);
    fireEvent.click(screen.getByText('Reset'));
    expect(container.textContent).toMatch(/requirements, R0 most important/);
    exerciseDemo(container);
    unmount();
  });

  it('ZenoDemo sees BB(4) halt before the Planck step', () => {
    const { container, unmount } = render(<ZenoDemo />);
    expect(container.textContent).toMatch(/BB\(4\) is still running/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '120' } });
    expect(container.textContent).toMatch(/BB\(4\) halted at step 107, before step 144/);
    fireEvent.click(screen.getByText('BB(5)'));
    fireEvent.change(slider, { target: { value: '150' } });
    expect(container.textContent).toMatch(/below the Planck time/);
    fireEvent.change(slider, { target: { value: '220' } });
    expect(container.textContent).toMatch(/more energy than the Sun radiates/);
    exerciseDemo(container);
    unmount();
  });
});
