import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PipelineDemo } from '@/components/HowComputersWork/PipelinesAndPrediction/PipelineDemo';
import { PredictorDemo } from '@/components/HowComputersWork/PipelinesAndPrediction/PredictorDemo';
import { SpectreDemo } from '@/components/HowComputersWork/PipelinesAndPrediction/SpectreDemo';
import { exerciseDemo, installResizeObserver } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Pipelines and Prediction demos', () => {
  it('PipelineDemo shows forwarding, the load-use stall and the CPI', () => {
    const { container, unmount } = render(<PipelineDemo />);
    expect(container.textContent).toMatch(/Press Step cycle/);
    // While the pipeline fills it must not claim five instructions are in flight.
    fireEvent.click(screen.getByText('Step cycle'));
    expect(container.textContent).toMatch(/Cycle 1: no hazards\. One instruction is in flight/);
    fireEvent.click(screen.getByText('Reset'));
    let sawForward = false;
    let sawStall = false;
    for (let i = 0; i < 12; i++) {
      fireEvent.click(screen.getByText('Step cycle'));
      if (/Forwarding in cycle/.test(container.textContent ?? '')) sawForward = true;
      if (/Stall in cycle \d+: .*\(a load/.test(container.textContent ?? '')) sawStall = true;
    }
    expect({ sawForward, sawStall }).toEqual({
      sawForward: true,
      sawStall: true,
    });
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Done: \d+ instructions in \d+ cycles, CPI \d\.\d\d\. With forwarding the whole program takes \d+ cycles/);
    exerciseDemo(container);
    unmount();
  });

  it('PredictorDemo measures accuracy on real branch traces', () => {
    const { container, unmount } = render(<PredictorDemo />);
    fireEvent.click(screen.getByText('Next branch'));
    expect(container.textContent).toMatch(
      /Branch at 0x[0-9a-f]+ \(beqz t0, done\): predicted not taken, actually not taken\. Entry \d+ went from weakly not taken to strongly not taken/,
    );
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Over all \d+ branches, 2-bit guessed right \d+\.\d% of the time/);
    exerciseDemo(container);
    unmount();
  });

  it('SpectreDemo leaks the secret only when speculation runs', () => {
    const { container, unmount } = render(<SpectreDemo />);
    expect(container.textContent).toMatch(/line 77, which is “M”/);
    expect(container.textContent).toMatch(/recovered: MathAtlas/);
    fireEvent.click(screen.getByText('Fence after the check'));
    expect(container.textContent).toMatch(/recovered: ·········/);
    exerciseDemo(container);
    unmount();
  });
});
