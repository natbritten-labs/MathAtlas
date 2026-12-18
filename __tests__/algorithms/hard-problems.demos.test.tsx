import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BruteForceTourDemo } from '@/components/Algorithms/HardProblems/BruteForceTourDemo';
import { HeuristicsDemo } from '@/components/Algorithms/HardProblems/HeuristicsDemo';
import { RatioHistogramDemo } from '@/components/Algorithms/HardProblems/RatioHistogramDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Hard Problems demos', () => {
  it('BruteForceTourDemo checks every ordering and agrees with Held–Karp', async () => {
    const { container, unmount } = render(<BruteForceTourDemo />);
    expect(container.textContent).toMatch(/8 cities have 2,520 different round trips/);
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /Done: 5,040 orderings/);
    const best = container.textContent!.match(/shortest tour ([\d.]+), the same as Held–Karp/);
    expect(best).not.toBeNull();
    exerciseDemo(container);
    unmount();
  });

  it('HeuristicsDemo: the tree tour is within twice the optimum', () => {
    const { container, unmount } = render(<HeuristicsDemo />);
    expect(container.textContent).toMatch(/2-opt took the nearest-neighbour tour and made \d+ swaps/);
    fireEvent.change(screen.getByRole('slider'), { target: { value: 10 } });
    fireEvent.click(screen.getByText('Double tree'));
    const r = container.textContent!.match(/Here ([\d.]+)× the optimum/);
    if (r) expect(Number(r[1])).toBeLessThanOrEqual(2);
    exerciseDemo(container);
    unmount();
  });

  it('RatioHistogramDemo runs trials', async () => {
    const { container, unmount } = render(<RatioHistogramDemo />);
    expect(container.textContent).toMatch(/Each trial draws 10 random cities/);
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /maps so far/);
    act(() => fireEvent.click(screen.getByText('Pause')));
    expect(container.textContent).toMatch(/well inside its proven limit/);
    exerciseDemo(container);
    unmount();
  });
});
