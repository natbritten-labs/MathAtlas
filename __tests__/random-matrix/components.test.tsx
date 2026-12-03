import React from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, act, cleanup, fireEvent } from '@testing-library/react';
import { ThreeEnsembles } from '@/components/RandomMatrix/ThreefoldWay/ThreeEnsembles';
import { RepulsionExponent } from '@/components/RandomMatrix/ThreefoldWay/RepulsionExponent';
import { ExactTwoByTwo } from '@/components/RandomMatrix/ThreefoldWay/ExactTwoByTwo';
import { BetaDial } from '@/components/RandomMatrix/ThreefoldWay/BetaDial';
import { TooHardToSolve } from '@/components/RandomMatrix/WignersNuclei/TooHardToSolve';
import { ResonanceLadder } from '@/components/RandomMatrix/WignersNuclei/ResonanceLadder';
import { SpacingsMatchTheory } from '@/components/RandomMatrix/WignersNuclei/SpacingsMatchTheory';
import { WhyRandomWorks } from '@/components/RandomMatrix/WignersNuclei/WhyRandomWorks';

/**
 * Runtime smoke tests for the eight demos on the Threefold Way and Wigner's
 * Nuclei lessons.
 *
 * The mathematics is checked in `threefold-way.test.ts` and
 * `wigners-nuclei.test.ts`; this file checks the other half — that each
 * component mounts, runs its chunked sampling loop through several ticks, and
 * unmounts without leaving anything behind. Canvas is unavailable in jsdom, so
 * the drawing code takes its null-context path; the sampling, the statistics and
 * the React state machinery all run for real.
 */

beforeAll(() => {
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

const components = [
  ['ThreeEnsembles', ThreeEnsembles],
  ['RepulsionExponent', RepulsionExponent],
  ['ExactTwoByTwo', ExactTwoByTwo],
  ['BetaDial', BetaDial],
  ['TooHardToSolve', TooHardToSolve],
  ['ResonanceLadder', ResonanceLadder],
  ['SpacingsMatchTheory', SpacingsMatchTheory],
  ['WhyRandomWorks', WhyRandomWorks],
] as const;

describe('smoke', () => {
  for (const [name, Component] of components) {
    it(`${name} mounts, ticks and unmounts`, async () => {
      const view = render(<Component />);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 400));
      });
      expect(view.container.firstChild).toBeTruthy();
      view.unmount();
      cleanup();
    });
  }

  it('ResonanceLadder reveals without crashing', async () => {
    render(<ResonanceLadder />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 100));
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Ladder A'));
    });
    // Revealing must name which ladder was the beta = 1 one, and must keep
    // saying that both are simulated.
    expect(screen.getByText(/is the β = 1\s*sequence/)).toBeTruthy();
    expect(screen.getByText('Both ladders are simulated.')).toBeTruthy();
    expect(screen.getAllByText(/simulated/).length).toBeGreaterThan(1);
    cleanup();
  });

  it('ExactTwoByTwo steps through every stage', async () => {
    render(<ExactTwoByTwo />);
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        fireEvent.click(screen.getByText('Next'));
      });
    }
    expect(screen.getByText(/Step 4 of 4/)).toBeTruthy();
    cleanup();
  });
});
