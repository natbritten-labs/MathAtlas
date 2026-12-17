import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EnumeratorDemo } from '@/components/TheoryOfComputation/BusyBeaver/EnumeratorDemo';
import { ChampionsDemo } from '@/components/TheoryOfComputation/BusyBeaver/ChampionsDemo';
import { DeciderDemo } from '@/components/TheoryOfComputation/BusyBeaver/DeciderDemo';
import { exerciseDemo, expectFinite, installResizeObserver, settleUntil, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('The Busy Beaver demos', () => {
  it('EnumeratorDemo classifies every three-state machine and finds S(3) = 21', async () => {
    const { container, unmount } = render(<EnumeratorDemo chunk={400} />);
    await settleUntil(container, /that these two simple tests cannot classify|All [\d,]+ machines classified/, 30_000);
    expect(container.textContent).toMatch(/[\d,]+ machines: [\d,]+ halt, the longest after 21 steps/);
    expectFinite(container);
    unmount();
    const two = render(<EnumeratorDemo autoStart={false} chunk={400} />);
    fireEvent.click(screen.getByText('2 states'));
    fireEvent.click(screen.getByText('Enumerate'));
    await settleUntil(two.container, /All [\d,]+ machines classified/, 10_000);
    expect(two.container.textContent).toMatch(/So S\(2\) = 6/);
    exerciseDemo(two.container);
    two.unmount();
  }, 60_000);

  it('ChampionsDemo shows the small champions and runs BB(5) to its halt', async () => {
    const { container, unmount } = render(<ChampionsDemo chunk={200_000} />);
    expect(container.textContent).toMatch(/107/);
    fireEvent.click(screen.getByText('BB(5)'));
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /Halted after/, 20_000);
    expect(container.textContent).toMatch(/Halted after 47,176,870 steps with 4,098 ones/);
    expectFinite(container);
    exerciseDemo(container);
    unmount();
  }, 30_000);

  it('DeciderDemo decides BB(4) and leaves Antihydra open', async () => {
    const { container, unmount } = render(<DeciderDemo chunk={100_000} />);
    fireEvent.click(screen.getByText('Decide'));
    await settleUntil(container, /Halts, after/);
    expect(container.textContent).toMatch(/Halts, after 107 steps: exactly S\(4\), so this is a champion/);
    fireEvent.click(screen.getByText('Antihydra'));
    expect(container.textContent).toMatch(/No bound is known for six states/);
    typeIntoInputs(container, ['', 'xyz', '1RB---_1LA1RZ', '1RB1LB_1LA1RZ']);
    exerciseDemo(container);
    unmount();
  });
});
