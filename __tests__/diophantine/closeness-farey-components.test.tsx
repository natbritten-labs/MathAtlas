import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { FractionSweep } from '@/components/DiophantineApproximation/Closeness/FractionSweep';
import { OneDenominator } from '@/components/DiophantineApproximation/Closeness/OneDenominator';
import { Pigeonhole } from '@/components/DiophantineApproximation/Closeness/Pigeonhole';
import { CFExpansion } from '@/components/DiophantineApproximation/ContinuedFractions/CFExpansion';
import { ConvergentsClosingIn } from '@/components/DiophantineApproximation/ContinuedFractions/ConvergentsClosingIn';
import { BestApproximations } from '@/components/DiophantineApproximation/ContinuedFractions/BestApproximations';
import { FareyBuilder } from '@/components/DiophantineApproximation/Farey/FareyBuilder';
import { FordCircles } from '@/components/DiophantineApproximation/Farey/FordCircles';
import { SternBrocotPath } from '@/components/DiophantineApproximation/Farey/SternBrocotPath';

/**
 * Smoke tests for the demos of How Close Can a Fraction Get?, Continued Fractions and Farey
 * Sequences and Ford Circles: each mounts, every slider is pushed to both ends and every option
 * clicked, and no readout ever shows NaN or Infinity. (Canvas drawing is skipped in jsdom.)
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

afterEach(cleanup);

const demos: [string, React.FC][] = [
  ['FractionSweep', FractionSweep],
  ['OneDenominator', OneDenominator],
  ['Pigeonhole', Pigeonhole],
  ['CFExpansion', CFExpansion],
  ['ConvergentsClosingIn', ConvergentsClosingIn],
  ['BestApproximations', BestApproximations],
  ['FareyBuilder', FareyBuilder],
  ['FordCircles', FordCircles],
  ['SternBrocotPath', SternBrocotPath],
];

const bad = /NaN|Infinity|undefined/;

describe('lesson 1–3 demos stay finite at every extreme', () => {
  for (const [name, Demo] of demos) {
    it(name, () => {
      const { container } = render(<Demo />);
      expect(container.textContent).not.toMatch(bad);
      const sliders = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'));
      const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
      for (const b of buttons) {
        fireEvent.click(b);
        for (const s of sliders) {
          for (const v of [s.min, s.max]) {
            fireEvent.change(s, { target: { value: v } });
            expect(container.textContent, `${name} ${b.textContent} ${v}`).not.toMatch(bad);
          }
        }
      }
    });
  }
});
